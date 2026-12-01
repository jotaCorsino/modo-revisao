# Instalação pelo WordPress

**Escopo:** plugin de laboratório 0.1.0-dev.2, núcleo m0.7-dev.2, QA focal de assets e contrato PHP aprovado; runtime WordPress ensaiado anteriormente na Dev.1. Aceite visual registrado. Prévia de desenvolvimento, uso em ambiente autorizado. [Manuais](README.md) · [Utilização](UTILIZACAO.md).

## 1. Pré-requisitos

- WordPress 6.2+ e PHP 8.2+ declarados pelo plugin. O runtime ensaiado foi WordPress 6.8.13 com PHP 8.3.33 WASM/SQLite no Playground; não implica validação de todas as versões, servidores PHP nativos, temas ou otimizadores.
- Ambiente descartável autorizado, acesso administrativo e backup da configuração/identidade. Não ativar em produção.
- Local: WP_ENVIRONMENT_TYPE local, host loopback e endereço correspondente. Homologação: WP_ENVIRONMENT_TYPE staging, HTTPS, sessão WordPress autenticada com capacidade read e barreira externa para HTML e arquivos estáticos. Não basta autenticação do WordPress sozinha.
- Desabilitar cache público e excluir os assets da revisão de concatenação, minificação ou alteração que invalide hashes. Não desabilitar segurança do site para permitir a revisão.

## 2. Conferir o pacote

[Baixe o ZIP da pré-release](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-wordpress-0.1.0-dev.2-preview.zip). Identidade do pacote:

```text
modo-revisao-wordpress-0.1.0-dev.2-preview.zip
SHA-256: f0f8204c12682b9ee37baa473ac440f84e3dcb1401a58ab8e7cac7f19bbf6f5d
```

Compare o hash com sha256sum ou Get-FileHash -Algorithm SHA256. Não reempacote o ZIP nem substitua arquivos do plugin individualmente.

## 3. Instalar e configurar

1. No painel, abra Plugins, Adicionar plugin, Enviar plugin. Selecione o ZIP, instale e ative.
2. Vá a Configurações, Modo Revisão. Informe o projeto, revisão e endereço da instalação (home exata, incluindo protocolo, porta e subdiretório quando aplicável). Selecione **Habilitar revisão** e salve.
3. Para um projeto novo, use identificadores explícitos definidos pelo responsável. Para revisão existente, mantenha os identificadores e proteja os dados primeiro. Não use o número da versão do plugin como revisão.
4. Abra o frontend do ambiente autorizado. Confira a barra, crie e exporte um comentário fictício; navegue para outra página e retorne. Verifique a proteção anônima do HTML e dos assets por sessão separada e a ausência da ferramenta na produção.
5. Consulte o [guia de utilização](UTILIZACAO.md).

O plugin usa o núcleo compartilhado e mantém a exportação manual. Não inclui backend de envio. O caminho api/send.php relativo aos assets deve permanecer sem endpoint de envio; não o habilite para contornar uma mensagem da interface.

## 4. Desabilitar, atualizar e recuperar

Em Configurações, Modo Revisão, desabilite a revisão e salve; ou desative o plugin. Isso não é exclusão de comentários. Preserve os dados locais, o perfil/origem e o JSON.

Para atualizar, aguarde versão oficialmente autorizada, faça backup e ensaio isolado seguindo os [gates A–E](../../AGENT-UPDATE.md). Não sobrescreva a origem nem mantenha duas integrações. Ao alterar o ciclo de feedback, confirme a troca somente após proteger as notas anteriores.

Se a barra não aparecer, confira tipo de ambiente, endereço exato, sessão e opt-in; compare hashes e verifique cache/enqueue. Não mude staging para local ou afrouxe controles para obter um resultado positivo. Se houver contexto incerto, consulte as notas sem forçar a captura. Em falha, desabilite a candidata, restaure a integração anterior autorizada e faça smoke de recuperação. Preserve a origem das notas.

[Guia de utilização](UTILIZACAO.md).
