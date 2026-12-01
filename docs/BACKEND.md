# Backend de envio opcional

**Distribuição vigente:** [m0.7-dev.2-backend.1](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2-backend.1), complemento da pré-release Web m0.7-dev.2; não é stable, não altera as três modalidades.

## Download e integridade

[Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/modo-revisao-backend-m0.7-dev.2-backend.1.zip) · [SHA-256](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/SHA256SUMS.txt) · [Registro de distribuição](../BACKEND-RELEASE.json).

SHA-256 do ZIP: `d971e2c3f2f717b335a7e1a600de1b4582eb262eb2e4daeae14ac05d85395036`.

O pacote inclui endpoint, configuração de exemplo, composer.json/lock, licenças, README e manifesto BACKEND.json. Compare os hashes antes de instalar; não use HEAD como distribuição. A [tag do complemento](https://github.com/jotaCorsino/modo-revisao/tree/m0.7-dev.2-backend.1/review/server) identifica a fonte testada e integrada. O ZIP de fontes da primeira release é histórico e contém a implementação anterior; os ZIPs Web, WordPress e Chrome não incluem este backend.

## Configuração e isolamento

Somente preview privado HTTPS autenticado, com implantação autorizada. O endpoint exige REMOTE_USER ou PHP_AUTH_USER, Origin exato, CSRF de sessão, identidade projeto/revisão autorizada e JSON válido.

`REVIEW_SEND_CONFIG_PATH` é obrigatório: deve indicar arquivo absoluto existente, legível, fora do webroot e exclusivo da instalação. Ausência, valor vazio, relativo, inexistente, diretório ou arquivo público resultam em indisponibilidade (503 em requisição autenticada HTTPS). Não há descoberta automática por layout do host. O operador é responsável por indicar a configuração correta: não existe verificação universal da titularidade do caminho explícito.

Configuração, vendor, credenciais e recibos devem ficar fora do webroot, privados e exclusivos. Use o [composer.lock da tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2-backend.1/review/server/composer.lock) e [config.example.php da tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2-backend.1/review/server/config.example.php) como referência. Nunca publicar configuração real. Não compartilhar configuração, credenciais ou recibos entre instalações.

## QA e atualização

QA comparativo PHP: 35/35 asserções, dois lints, baseline reproduzida, ausência de carga implícita, HTTPS/autenticação simulados na fixture, Origin, CSRF, identidade, SMTP via stub, retry e recibos. Não certifica TLS real, SMTP real ou ambiente consumidor. PR #2 integrada. A implantação e os testes do destino exigem autorização e recuperação próprias.

Preserve notas, configuração e recibos antes de qualquer atualização. Até a adoção autorizada do complemento, mantenha o backend histórico desativado ou configure caminho explícito exclusivo. Aceite SMTP não comprova recebimento. Resultado incerto não autoriza limpeza nem reenvio automático; consulte recibo. Na falta de backend autorizado, preserve download manual.

[Guia Web](manuais/WEB.md) · [Orientação a agentes](../AGENT-UPDATE.md).
