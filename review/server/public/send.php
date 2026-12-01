<?php
/**
 * UX-003 — endpoint SMTP do Modo Revisão. Instalar SOMENTE no preview protegido.
 * Requer configuração privada fora do webroot e PHPMailer carregado via Composer.
 */
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store, private');
header('X-Content-Type-Options: nosniff');

function reply(int $status, array $result): never
{
    http_response_code($status);
    echo json_encode($result, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}
function invalid(string $code, int $status = 400): never
{
    reply($status, ['ok' => false, 'code' => $code]);
}
function safe_id(string $id): bool
{
    return (bool) preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/D', $id);
}
function receipt_path(array $config, string $id): string
{
    return $config['receipt_dir'] . '/' . $id . '.json';
}
function read_receipt(array $config, string $id): ?array
{
    $path = receipt_path($config, $id);
    // An existing but unreadable/invalid receipt is an uncertain delivery,
    // not proof of absence. Never authorize another SMTP send in that case.
    clearstatcache(true, $path);
    if (is_link($path)) throw new RuntimeException('invalid receipt');
    if (!file_exists($path)) return null;
    if (!is_file($path)) throw new RuntimeException('invalid receipt');
    $raw = @file_get_contents($path);
    if ($raw === false) throw new RuntimeException('unreadable receipt');
    $value = json_decode($raw, true);
    if (!is_array($value) ||
        !in_array($value['status'] ?? null, ['sending', 'accepted', 'failed'], true) ||
        !is_string($value['owner'] ?? null) ||
        !preg_match('/^[a-f0-9]{64}$/D', $value['owner']) ||
        !is_string($value['hash'] ?? null) ||
        !preg_match('/^[a-f0-9]{64}$/D', $value['hash']) ||
        !is_string($value['createdAt'] ?? null) || $value['createdAt'] === '') {
        throw new RuntimeException('invalid receipt');
    }
    return $value;
}
function save_receipt(array $config, string $id, array $record): void
{
    $path = receipt_path($config, $id);
    $temp = $path . '.' . bin2hex(random_bytes(6)) . '.tmp';
    $bytes = json_encode($record, JSON_THROW_ON_ERROR);
    if (file_put_contents($temp, $bytes, LOCK_EX) === false) throw new RuntimeException('receipt write failed');
    @chmod($temp, 0600);
    if (!rename($temp, $path)) {
        @unlink($temp);
        throw new RuntimeException('receipt rename failed');
    }
}
function is_private_path(string $path, string $webRoot): bool
{
    $normalized = str_replace('\\', '/', $path);
    return $path !== $webRoot
        && !str_starts_with($path, rtrim($webRoot, '/') . '/')
        && !str_contains($normalized, '/public_html/')
        && !str_ends_with($normalized, '/public_html');
}
/**
 * Preferir configuração privada absoluta indicada pelo operador.
 * Para hosts com layout histórico public_html, manter fallback delimitado por slug:
 * HOME/.config/modo-revisao-sites/<slug>/send-config.php
 * A variável explícita tem precedência e falha fechada quando inválida.
 */
function resolve_config_path(): string|false
{
    $configured = getenv('REVIEW_SEND_CONFIG_PATH');
    if (is_string($configured)) {
        return str_starts_with($configured, '/') ? realpath($configured) : false;
    }

    // Esperado: HOME/public_html/preview.DOMINIO/SLUG/_review/api/send.php
    $publicHtml = dirname(__DIR__, 4);
    $slug = basename(dirname(__DIR__, 2));
    if (basename($publicHtml) !== 'public_html' ||
        !preg_match('/^[a-z0-9][a-z0-9_-]*$/iD', $slug)) {
        return false;
    }
    $privatePath = dirname(__DIR__, 5) . '/.config/modo-revisao-sites/'
        . $slug . '/send-config.php';
    return realpath($privatePath);
}
// Only a single mailbox from trusted server configuration, never a display-name/list.
function valid_mailbox(mixed $value): bool
{
    return is_string($value) && $value !== '' && strlen($value) <= 254
        && !preg_match('/[\x00-\x20\x7F,;<>]/', $value)
        && filter_var($value, FILTER_VALIDATE_EMAIL) !== false;
}
function owner_key(string $identity): string
{
    return hash('sha256', session_id() . "\0" . $identity);
}
function check_rate_limit(array $config, string $identity): bool
{
    $key = hash('sha256', $identity);
    $file = $config['receipt_dir'] . '/.rate-' . $key;
    $lock = fopen($file, 'c+');
    if (!$lock) return false;
    @chmod($file, 0600);
    try {
        if (!flock($lock, LOCK_EX)) return false;
        rewind($lock);
        $old = stream_get_contents($lock);
        $all = json_decode($old ?: '[]', true);
        $now = time();
        $recent = array_values(array_filter(is_array($all) ? $all : [], fn ($t) => is_int($t) && $t > $now - 3600));
        if (count($recent) >= (int) $config['rate_limit_hourly']) return false;
        $recent[] = $now;
        rewind($lock);
        ftruncate($lock, 0);
        fwrite($lock, json_encode($recent, JSON_THROW_ON_ERROR));
        fflush($lock);
        return true;
    } finally {
        flock($lock, LOCK_UN);
        fclose($lock);
    }
}
function validate_payload(array $payload, array $config): void
{
    if (($payload['schemaVersion'] ?? null) !== '1.0' ||
        ($payload['project'] ?? null) !== $config['project'] ||
        ($payload['revision'] ?? null) !== $config['revision']) invalid('invalid_revision');
    $prefix = rtrim((string) $config['page_prefix'], '/') . '/';
    $page = $payload['exportedFrom'] ?? null;
    if (!is_string($page) || !str_starts_with($page, $prefix) || str_contains($page, '..')) invalid('invalid_page');
    $notes = $payload['comments'] ?? null;
    if (!is_array($notes) || !array_is_list($notes) || count($notes) < 1) invalid('invalid_comments');
    $ids = [];
    foreach ($notes as $item) {
        if (!is_array($item) || !is_int($item['id'] ?? null) || $item['id'] < 1 ||
            !is_string($item['note'] ?? null) || trim($item['note']) === '' ||
            !is_string($item['page'] ?? null) || !str_starts_with($item['page'], $prefix) ||
            str_contains($item['page'], '..') ||
            !is_string($item['selector'] ?? null) ||
            !is_numeric($item['rx'] ?? null) || !is_numeric($item['ry'] ?? null) ||
            $item['rx'] < 0 || $item['rx'] > 1 || $item['ry'] < 0 || $item['ry'] > 1 ||
            isset($ids[$item['id']])) invalid('invalid_comments');
        $ids[$item['id']] = true;
    }
}
/**
 * Identifica a empresa pelo preview confiável. Nunca confiar em nomes/links
 * sugeridos pelo payload do navegador para compor cabeçalhos de e-mail.
 */
function review_client_identity(array $config): array
{
    $prefix = rtrim((string) $config['page_prefix'], '/');
    if (!preg_match('~^/[a-z0-9][a-z0-9._-]*(?:/[a-z0-9][a-z0-9._-]*)*$~iD', $prefix)) {
        throw new RuntimeException('Invalid preview prefix');
    }
    $slug = basename($prefix);
    $fallback = ucwords(str_replace(['-', '_', '.'], ' ', $slug));
    $name = trim((string) ($config['client_name'] ?? $fallback));
    if ($name === '' || strlen($name) > 200 || preg_match('/[\x00-\x1F\x7F]/u', $name)) {
        throw new RuntimeException('Invalid client label');
    }
    return [
        'name' => $name,
        'slug' => $slug,
        'url' => $config['allowed_origin'] . $prefix . '/',
    ];
}
function send_smtp(array $config, array $payload, string $id): void
{
    $autoload = $config['autoload_path'];
    if (!is_file($autoload)) throw new RuntimeException('SMTP library missing');
    require_once $autoload;
    $mailer = new \PHPMailer\PHPMailer\PHPMailer(true);
    $mailer->isSMTP();
    $mailer->Host = $config['smtp_host'];
    $mailer->Port = (int) $config['smtp_port'];
    $mailer->SMTPAuth = true;
    $mailer->Username = $config['smtp_user'];
    $mailer->Password = $config['smtp_password'];
    $mailer->SMTPSecure = $config['smtp_secure'] === 'ssl'
        ? \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS
        : \PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    $mailer->CharSet = 'UTF-8';
    $mailer->Timeout = 15;
    $mailer->setFrom($config['from_email'], $config['from_name']);
    $mailer->addAddress($config['recipient']);
    $client = review_client_identity($config);
    $count = count($payload['comments']);
    $countLabel = $count === 1 ? '1 comentário' : $count . ' comentários';
    $mailer->Subject = '[Revisão de Site] ' . $client['name']
        . ' — ' . $countLabel . ' — ' . $config['revision'];
    $mailer->Body = "Uma nova revisão de site foi encaminhada para a equipe.\n\n"
        . "Cliente: " . $client['name'] . "\n"
        . "Site em revisão: " . $client['url'] . "\n"
        . "Projeto: " . $config['project'] . "\n"
        . "Revisão do site: " . $config['revision'] . "\n"
        . "Comentários: " . $count . "\n"
        . "Enviado em (UTC): " . gmdate(DATE_ATOM) . "\n"
        . "Identificador do envio: " . $id . "\n"
        . "Anexo: arquivo JSON com os comentários completos.\n";
    $json = json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT | JSON_THROW_ON_ERROR);
    $mailer->addStringAttachment($json, 'revisao-' . $id . '.json', 'base64', 'application/json');
    $mailer->send(); // Aceitação SMTP, NÃO confirmação de chegada à caixa postal.
}

// Falhar fechado se a requisição não vier de HTTPS e autenticação do preview.
if (($_SERVER['HTTPS'] ?? '') === '' || ($_SERVER['HTTPS'] ?? '') === 'off') invalid('https_required', 403);
$identity = (string) ($_SERVER['REMOTE_USER'] ?? $_SERVER['PHP_AUTH_USER'] ?? '');
if ($identity === '') invalid('authentication_required', 401);
$resolved = resolve_config_path();
$webRoot = realpath((string) ($_SERVER['DOCUMENT_ROOT'] ?? ''));
if (!$resolved || !$webRoot || !is_file($resolved) || !is_readable($resolved) || !is_private_path($resolved, $webRoot)) invalid('service_unavailable', 503);
try {
    $config = require $resolved;
} catch (Throwable $e) {
    invalid('service_unavailable', 503);
}
if (!is_array($config)) invalid('service_unavailable', 503);
$required = ['allowed_origin','project','revision','page_prefix','receipt_dir',
    'autoload_path','recipient','from_email','from_name','smtp_host','smtp_port',
    'smtp_user','smtp_password','smtp_secure','rate_limit_hourly'];
foreach ($required as $key) {
    if (!isset($config[$key]) || $config[$key] === '') invalid('service_unavailable', 503);
}
if (!in_array($config['smtp_secure'], ['ssl', 'tls'], true)) invalid('service_unavailable', 503);
if (!valid_mailbox($config['recipient']) || !valid_mailbox($config['from_email'])) invalid('service_unavailable', 503);
$origin = (string) $config['allowed_origin'];
if (!str_starts_with($origin, 'https://') || rtrim($origin, '/') !== $origin) invalid('service_unavailable', 503);
if (strtolower((string) ($_SERVER['HTTP_HOST'] ?? '')) !== strtolower((string) parse_url($origin, PHP_URL_HOST))) invalid('invalid_host', 403);
$dir = realpath((string) $config['receipt_dir']);
if (!$dir || !is_dir($dir) || !is_writable($dir) || !is_private_path($dir, $webRoot)) invalid('service_unavailable', 503);
$config['receipt_dir'] = $dir;
$autoload = realpath((string) $config['autoload_path']);
if (!$autoload || !is_private_path($autoload, $webRoot)) invalid('service_unavailable', 503);
$config['autoload_path'] = $autoload;

ini_set('session.use_strict_mode', '1');
session_name('review_send');
session_set_cookie_params(['lifetime' => 0, 'path' => dirname((string) ($_SERVER['SCRIPT_NAME'] ?? '/')),
    'secure' => true, 'httponly' => true, 'samesite' => 'Strict']);
if (!session_start()) invalid('service_unavailable', 503);
if (!isset($_SESSION['review_csrf'])) $_SESSION['review_csrf'] = bin2hex(random_bytes(24));
$owner = owner_key($identity);
$method = strtoupper((string) ($_SERVER['REQUEST_METHOD'] ?? ''));

if ($method === 'GET') {
    if (isset($_GET['receipt'])) {
        $id = (string) $_GET['receipt'];
        if (!safe_id($id)) invalid('invalid_id');
        try {
            $record = read_receipt($config, $id);
        } catch (Throwable $e) {
            invalid('service_unavailable', 503);
        }
        if (!$record || !hash_equals((string) ($record['owner'] ?? ''), $owner)) invalid('not_found', 404);
        reply(200, ['ok' => true, 'status' => $record['status'], 'submissionId' => $id]);
    }
    reply(200, ['enabled' => true, 'csrf' => $_SESSION['review_csrf']]);
}
if ($method !== 'POST') invalid('method_not_allowed', 405);
if (($_SERVER['HTTP_ORIGIN'] ?? '') !== $origin) invalid('origin_rejected', 403);
if (!hash_equals($_SESSION['review_csrf'], (string) ($_SERVER['HTTP_X_REVIEW_CSRF'] ?? ''))) invalid('csrf_rejected', 403);
if (!str_starts_with(strtolower((string) ($_SERVER['CONTENT_TYPE'] ?? '')), 'application/json')) invalid('invalid_type', 415);
$max = 1024 * 1024;
$raw = file_get_contents('php://input', false, null, 0, $max + 1);
if (!is_string($raw) || strlen($raw) > $max) invalid('too_large', 413);
$req = json_decode($raw, true);
if (!is_array($req) || !is_string($req['submissionId'] ?? null) || !safe_id($req['submissionId']) ||
    !is_array($req['payload'] ?? null)) invalid('invalid_request');
$id = $req['submissionId'];
$payload = $req['payload'];
// Explicit routing attempts are rejected; note contents and unrelated extension fields stay intact.
foreach ([$req, $payload] as $input) {
    foreach (array_keys($input) as $field) {
        if (is_string($field) && in_array(strtolower($field),
            ['recipient','recipients','to','cc','bcc','from','from_email','fromemail','reply_to','replyto','smtp_host','smtp_user','smtp_password'], true)) {
            invalid('routing_fields_forbidden');
        }
    }
}
validate_payload($payload, $config);
$payloadHash = hash('sha256', json_encode($payload, JSON_THROW_ON_ERROR));

$lockFile = $config['receipt_dir'] . '/' . $id . '.lock';
$lock = fopen($lockFile, 'c+');
if (!$lock) invalid('service_unavailable', 503);
@chmod($lockFile, 0600);
try {
    if (!flock($lock, LOCK_EX)) invalid('service_unavailable', 503);
    $previous = read_receipt($config, $id);
    if ($previous) {
        if (!hash_equals((string) ($previous['owner'] ?? ''), $owner) ||
            !hash_equals((string) ($previous['hash'] ?? ''), $payloadHash)) invalid('receipt_conflict', 409);
        $state = $previous['status'];
        if ($state === 'accepted') reply(200, ['ok' => true, 'status' => 'accepted', 'submissionId' => $id]);
        if ($state === 'sending') reply(202, ['ok' => false, 'status' => 'pending', 'submissionId' => $id]);
        invalid('previously_failed', 409);
    }
    if (!check_rate_limit($config, $identity)) invalid('rate_limit', 429);
    // Escrita anterior ao SMTP para impedir que um retry após crash duplique o e-mail.
    save_receipt($config, $id, ['status' => 'sending', 'owner' => $owner,
        'hash' => $payloadHash, 'createdAt' => gmdate(DATE_ATOM)]);
    try {
        send_smtp($config, $payload, $id);
    } catch (Throwable $e) {
        // Não registrar corpo, credencial ou erro SMTP em logs expostos.
        save_receipt($config, $id, ['status' => 'failed', 'owner' => $owner,
            'hash' => $payloadHash, 'createdAt' => gmdate(DATE_ATOM)]);
        invalid('smtp_failed', 502);
    }
    save_receipt($config, $id, ['status' => 'accepted', 'owner' => $owner,
        'hash' => $payloadHash, 'createdAt' => gmdate(DATE_ATOM)]);
    reply(200, ['ok' => true, 'status' => 'accepted', 'submissionId' => $id]);
} catch (Throwable $e) {
    invalid('service_unavailable', 503);
} finally {
    flock($lock, LOCK_UN);
    fclose($lock);
}
