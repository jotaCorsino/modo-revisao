# Backend de envio opcional

Somente preview privado HTTPS autenticado. O endpoint PHP exige REMOTE_USER ou PHP_AUTH_USER, Origin exato, CSRF de sessão, identidade projeto/revisão autorizada e JSON válido. Configuração, vendor, credenciais e recibos fora do webroot. Use composer.lock e config.example.php como referência; nunca publicar configuração real. A implantação e o teste SMTP dependem de autorização separada. Aceite SMTP não prova entrega. Resultado incerto não autoriza limpeza nem reenvio automático; consulte recibo. Na falta de backend autorizado, preserve download manual.
