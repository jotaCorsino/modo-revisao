<?php
/**
 * Modelo de configuração privada, fora do webroot (0600; diretórios 0700).
 * Domínios .example/.invalid e caminhos abaixo são fictícios.
 * Defina REVIEW_SEND_CONFIG_PATH com caminho absoluto para arquivo privado exclusivo desta instalação; obrigatório nesta correção. Sem configuração explícita, o envio fica indisponível.
 * Nunca inclua senha real no repositório ou em logs. Ajuste ao ambiente autorizado.
 * Não habilitar envio antes de configurar, testar e homologar o backend.
 */
return [
    'allowed_origin' => 'https://preview.example.org',
    'project' => 'PROJETO-EXEMPLO',
    'client_name' => 'Projeto Exemplo',
    'revision' => 'REVISAO-001',
    'page_prefix' => '/projeto-exemplo',
    'recipient' => 'revisao@example.org', // único endereço; definido pelo operador
    'from_email' => 'envio@example.org',
    'from_name' => 'Modo Revisão',
    'smtp_host' => 'smtp.example.org',
    'smtp_port' => 587,
    'smtp_secure' => 'tls',
    'smtp_user' => 'envio@example.org',
    'smtp_password' => 'SUBSTITUIR-APENAS-NA-CONFIGURACAO-PRIVADA',
    'autoload_path' => '/srv/private/modo-revisao/vendor/autoload.php',
    'receipt_dir' => '/srv/private/modo-revisao/receipts',
    'rate_limit_hourly' => 10,
];
