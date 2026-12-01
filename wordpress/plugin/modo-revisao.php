<?php
/**
 * Plugin Name: Modo Revisão
 * Description: Revisão visual local e em homologação privada, com comentários e exportação JSON.
 * Version: 0.1.0-dev.2
 * Requires at least: 6.2
 * Requires PHP: 8.2
 * Author: João Corsino
 * Text Domain: modo-revisao
 */
declare(strict_types=1);

namespace ModoRevisao\WordPress;

if (!defined('ABSPATH')) { exit; }

const VERSION = '0.1.0-dev.2';
const MODULE_VERSION = 'm0.7-dev.2';
const HANDLE = 'modo-revisao';
const OPTION = 'modo_revisao_settings';
const ASSETS = [
    'modo-revisao.js' => '9272c82eb01e3835d4b279385cf3a5db64854ef4061c2c126918199b6e87e382',
    'modo-revisao.css' => '8458319a24c92d631b5d87b5f5535cac8894ae89d5b2c38c262725fc3f76f2cf',
    'licenses/TABLER-ICONS-MIT.txt' => 'b740a1d46122672da62833e97f7e7c8a13fa85cbc7445b584b297cc00dde93db',
];

function defaults(): array
{
    return ['enabled' => false, 'project' => '', 'revision' => '', 'expected_home' => ''];
}

function identity(mixed $value): bool
{
    return is_string($value) && preg_match('/\A[A-Za-z0-9_-]{1,64}\z/D', $value) === 1;
}

function safe_path(string $path): bool
{
    if ($path === '' || $path[0] !== '/' || str_contains($path, '//')
        || preg_match('~[\x00-\x20\x7f\\\\]|%(?:00|0[0-9a-f]|1[0-9a-f]|2e|2f|5c|7f|25)~i', $path)
        || preg_match('~(?:^|/)\.{1,2}(?:/|$)~', $path)
        || preg_match('/%(?![a-f0-9]{2})/i', $path)) {
        return false;
    }
    return true;
}

/** Strict URL identity; no credentials, query, fragment or implicit path guessing. */
function home_identity(mixed $value): ?array
{
    if (!is_string($value) || $value === '' || strlen($value) > 2048
        || preg_match('~[\x00-\x20\x7f\\\\]~', $value)) {
        return null;
    }
    $url = parse_url($value);
    if (!is_array($url) || isset($url['user']) || isset($url['pass'])
        || isset($url['query']) || isset($url['fragment'])) {
        return null;
    }
    $scheme = strtolower($url['scheme'] ?? '');
    $host = strtolower($url['host'] ?? '');
    if (!in_array($scheme, ['http', 'https'], true)
        || !preg_match('/\A(?:[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?|\[::1\])\z/D', $host)) {
        return null;
    }
    $port = $url['port'] ?? ($scheme === 'https' ? 443 : 80);
    $path = $url['path'] ?? '/';
    if (!is_int($port) || $port < 1 || $port > 65535 || !safe_path($path)) {
        return null;
    }
    return ['scheme' => $scheme, 'host' => $host, 'port' => $port,
        'path' => rtrim($path, '/') ?: '/'];
}

function local_host(string $host): bool
{
    return in_array($host, ['localhost', '127.0.0.1', '[::1]'], true);
}

function config(): array
{
    $saved = get_option(OPTION, defaults());
    if (!is_array($saved) || !isset($saved['enabled'], $saved['project'], $saved['revision'], $saved['expected_home'])
        || !is_bool($saved['enabled']) || !is_string($saved['project'])
        || !is_string($saved['revision']) || !is_string($saved['expected_home'])) {
        return defaults();
    }
    return array_intersect_key($saved, defaults());
}

/** Validate a complete submission atomically; never replace identifiers with guesses. */
function sanitize_settings(mixed $raw): array
{
    $old = config();
    if (!current_user_can('manage_options') || !is_array($raw)) {
        return $old;
    }
    // Disabling must remain possible even if the site has moved or its environment changed.
    if (in_array($raw['enabled'] ?? null, ['0', false], true)) {
        $old['enabled'] = false;
        return $old;
    }
    $enabled = in_array($raw['enabled'] ?? null, ['1', true], true);
    $project = $raw['project'] ?? null;
    $revision = $raw['revision'] ?? null;
    $expected = $raw['expected_home'] ?? null;
    $actual = home_identity(home_url('/'));
    $home = home_identity($expected);
    $env = wp_get_environment_type();
    if (!$enabled || !identity($project) || !identity($revision) || !$home
        || $home !== $actual || !in_array($env, ['local', 'staging'], true)
        || ($env === 'local' && !local_host($home['host']))
        || ($env === 'staging' && $home['scheme'] !== 'https')) {
        add_settings_error(OPTION, 'invalid_config',
            'Configuração recusada. Confira ambiente, endereço, projeto e revisão. Os valores anteriores foram mantidos.');
        return $old;
    }
    if (identity($old['project']) && identity($old['revision'])
        && ($project !== $old['project'] || $revision !== $old['revision'])
        && ($raw['confirm_identity'] ?? null) !== '1') {
        add_settings_error(OPTION, 'confirm_identity',
            'A alteração de projeto ou revisão exige confirmação. Exporte e proteja as notas anteriores.');
        return $old;
    }
    return ['enabled' => true, 'project' => $project, 'revision' => $revision,
        'expected_home' => $expected];
}

function initialize_option(): void
{
    // Never overwrite a previous setup on activation.
    add_option(OPTION, defaults(), '', false);
}
register_activation_hook(__FILE__, __NAMESPACE__ . '\initialize_option');

function assets_available(): bool
{
    static $valid = null;
    if ($valid !== null) { return $valid; }
    $root = plugin_dir_path(__FILE__) . 'assets/';
    if (file_exists($root . 'api/send.php') || is_link($root . 'api/send.php')) {
        return $valid = false;
    }
    foreach (ASSETS as $name => $expected) {
        $path = $root . $name;
        if (!is_file($path) || is_link($path) || !is_readable($path)) {
            return $valid = false;
        }
        $actual = hash_file('sha256', $path);
        if (!is_string($actual) || !hash_equals($expected, $actual)) {
            return $valid = false;
        }
    }
    return $valid = true;
}

/** Request authority must match the explicitly configured installation. */
function request_matches(array $home): bool
{
    $scheme = is_ssl() ? 'https' : 'http';
    $authority = $_SERVER['HTTP_HOST'] ?? null;
    if (!is_string($authority) || !preg_match('/\A(?:[a-z0-9][a-z0-9.-]*|\[::1\])(?::[0-9]{1,5})?\z/iD', $authority)) {
        return false;
    }
    $requestHome = home_identity($scheme . '://' . $authority . '/');
    if (!$requestHome || $requestHome['scheme'] !== $home['scheme']
        || $requestHome['host'] !== $home['host'] || $requestHome['port'] !== $home['port']) {
        return false;
    }
    $uri = $_SERVER['REQUEST_URI'] ?? null;
    if (!is_string($uri) || preg_match('~[\x00-\x20\x7f\\\\#]~', $uri)) { return false; }
    $path = explode('?', $uri, 2)[0];
    return safe_path($path) && ($home['path'] === '/' || $path === $home['path']
        || str_starts_with($path, $home['path'] . '/'));
}

function allowed_request(): bool
{
    if ((defined('WP_CLI') && WP_CLI) || (defined('REST_REQUEST') && REST_REQUEST)
        || (defined('XMLRPC_REQUEST') && XMLRPC_REQUEST)
        || is_admin() || wp_doing_ajax() || wp_doing_cron()
        || is_feed() || is_trackback() || is_embed() || is_robots() || is_favicon()
        || !in_array($_SERVER['REQUEST_METHOD'] ?? '', ['GET', 'HEAD'], true)
        || !class_exists('\WP_HTML_Tag_Processor')) {
        return false;
    }
    $saved = config();
    $env = wp_get_environment_type();
    $home = home_identity($saved['expected_home']);
    if (!$saved['enabled'] || !identity($saved['project']) || !identity($saved['revision'])
        || !$home || $home !== home_identity(home_url('/')) || !request_matches($home)) {
        return false;
    }
    if ($env === 'local') {
        return local_host($home['host'])
            && in_array($_SERVER['REMOTE_ADDR'] ?? '', ['127.0.0.1', '::1'], true);
    }
    return $env === 'staging' && $home['scheme'] === 'https' && is_ssl()
        && is_user_logged_in() && current_user_can('read');
}

/** Header/cache hints are not substitutes for an external private-preview barrier. */
function review_headers(): void
{
    if (allowed_request() && assets_available()) {
        if (!defined('DONOTCACHEPAGE')) { define('DONOTCACHEPAGE', true); }
        nocache_headers();
        header('X-Robots-Tag: noindex, nofollow', true);
    }
}
add_action('template_redirect', __NAMESPACE__ . '\review_headers', 0);

function enqueue(): void
{
    if (!allowed_request() || !assets_available() || wp_script_is(HANDLE, 'registered')
        || wp_style_is(HANDLE, 'registered')) { return; }
    $base = plugin_dir_url(__FILE__) . 'assets/';
    $version = MODULE_VERSION . '-' . VERSION;
    wp_enqueue_style(HANDLE, $base . 'modo-revisao.css', [], $version);
    wp_enqueue_script(HANDLE, $base . 'modo-revisao.js', [], $version, true);
}
add_action('wp_enqueue_scripts', __NAMESPACE__ . '\enqueue', 20);

function script_tag(string $tag, string $handle, string $src): string
{
    if ($handle !== HANDLE) { return $tag; }
    if (!allowed_request() || !assets_available()) { return ''; }
    $expected = plugin_dir_url(__FILE__) . 'assets/modo-revisao.js';
    $processor = new \WP_HTML_Tag_Processor($tag);
    if (!$processor->next_tag('script')) { return ''; }
    $actual = $processor->get_attribute('src');
    if (!is_string($actual) || explode('?', $actual, 2)[0] !== $expected
        || explode('?', $src, 2)[0] !== $expected
        || $processor->get_attribute('async') !== null
        || !in_array($processor->get_attribute('type'), [null, '', 'text/javascript', 'application/javascript'], true)) {
        return '';
    }
    $saved = config();
    $processor->set_attribute('data-project', $saved['project']);
    $processor->set_attribute('data-revision', $saved['revision']);
    return $processor->get_updated_html();
}
add_filter('script_loader_tag', __NAMESPACE__ . '\script_tag', 100, 3);

function register_settings(): void
{
    register_setting(OPTION, OPTION, ['type' => 'array', 'default' => defaults(),
        'sanitize_callback' => __NAMESPACE__ . '\sanitize_settings', 'show_in_rest' => false]);
}
add_action('admin_init', __NAMESPACE__ . '\register_settings');

function admin_menu(): void
{
    add_options_page('Modo Revisão', 'Modo Revisão', 'manage_options', HANDLE,
        __NAMESPACE__ . '\settings_page');
}
add_action('admin_menu', __NAMESPACE__ . '\admin_menu');

function settings_page(): void
{
    if (!current_user_can('manage_options')) { wp_die('Acesso não autorizado.'); }
    $saved = config();
    $expected = $saved['expected_home'] !== '' ? $saved['expected_home'] : home_url('/');
    ?>
    <div class="wrap">
        <h1>Modo Revisão</h1>
        <p>Plugin <?php echo esc_html(VERSION); ?> · Núcleo <?php echo esc_html(MODULE_VERSION); ?> · laboratório.</p>
        <p>Use somente em ambiente local ou homologação privada. Em homologação, proteja também HTML e arquivos estáticos no servidor, use HTTPS e desabilite cache público e otimizadores para os assets da revisão.</p>
        <p>Ambiente atual: <strong><?php echo esc_html(wp_get_environment_type()); ?></strong>.
        Assets: <strong><?php echo assets_available() ? 'Íntegros' : 'Ausentes, alterados ou endpoint inesperado'; ?></strong>.</p>
        <?php settings_errors(OPTION); ?>
        <form method="post" action="options.php">
            <?php settings_fields(OPTION); ?>
            <table class="form-table" role="presentation">
                <tr><th scope="row">Habilitação</th><td>
                    <label><input type="radio" name="<?php echo esc_attr(OPTION); ?>[enabled]" value="0" <?php checked(!$saved['enabled']); ?>> Desabilitado (preserva configuração e notas)</label><br>
                    <label><input type="radio" name="<?php echo esc_attr(OPTION); ?>[enabled]" value="1" <?php checked($saved['enabled']); ?>> Habilitar revisão</label>
                </td></tr>
                <?php foreach (['project' => 'Identificador do projeto', 'revision' => 'Identificador da revisão'] as $key => $label): ?>
                <tr><th scope="row"><label for="mr-<?php echo esc_attr($key); ?>"><?php echo esc_html($label); ?></label></th><td>
                    <input type="text" class="regular-text" id="mr-<?php echo esc_attr($key); ?>" name="<?php echo esc_attr(OPTION); ?>[<?php echo esc_attr($key); ?>]" maxlength="64" value="<?php echo esc_attr($saved[$key]); ?>">
                    <p class="description">1–64 caracteres: letras, números, hífen ou sublinhado. Preserve o identificador em uso.</p>
                </td></tr>
                <?php endforeach; ?>
                <tr><th scope="row"><label for="mr-home">Endereço da instalação</label></th><td>
                    <input type="url" class="regular-text" id="mr-home" name="<?php echo esc_attr(OPTION); ?>[expected_home]" value="<?php echo esc_attr($expected); ?>">
                    <p class="description">Deve corresponder ao endereço atual: <?php echo esc_html(home_url('/')); ?></p>
                </td></tr>
                <tr><th scope="row">Mudança de identidade</th><td>
                    <label><input type="checkbox" name="<?php echo esc_attr(OPTION); ?>[confirm_identity]" value="1"> Confirmo a troca deliberada de projeto/revisão e a proteção das notas anteriores.</label>
                </td></tr>
            </table>
            <p>Antes de habilitar, desative qualquer outra integração de revisão. Alterar a identidade abre outro conjunto de comentários; desabilitar o plugin não apaga o armazenamento do navegador. Envio SMTP não integra este pacote.</p>
            <?php submit_button('Salvar configuração'); ?>
        </form>
    </div>
    <?php
}
