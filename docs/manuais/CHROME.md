# Instalação da extensão Chrome

**Escopo:** prévia de desenvolvimento 0.1.0-dev.6 (manifesto 0.1.5), núcleo m0.7-dev.2. QA de laboratório e aceite visual registrados; apenas ambiente autorizado. [Manuais](README.md) · [Utilização](UTILIZACAO.md).

## 1. Preparar o pacote

Use Chrome desktop em perfil de laboratório separado, sem login/sincronização. O manifesto declara Chrome mínimo 120, não uma matriz completa de compatibilidade. [Baixe o ZIP da pré-release](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-chrome-0.1.0-dev.6-preview.zip), confira SHA-256 e extraia em diretório novo.

modo-revisao-chrome-0.1.0-dev.6-preview.zip

SHA-256: 1a2e41c92d6651ff2bf0a3307af3ea1df6755a9d524358cda2e9c6c41eaeb56c

## 2. Carregar no Chrome

Em chrome://extensions/, ative Modo do desenvolvedor, clique Carregar sem compactação e selecione a pasta extraída que contém manifest.json. Confira a versão 0.1.5 / 0.1.0-dev.6. O pacote contém os 13 arquivos da extensão e LICENSE; não inclui fixture ou QA. Os hashes individuais dos 13 arquivos estão no [manifesto da tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2/PREVIEW.json). Não modificar os arquivos. Preserve instalações e dados anteriores.

## 3. Ativar e utilizar

Abra uma página HTML autorizada, clique no ícone da extensão e confira a origem exibida. Ative o controle do Modo Revisão e aceite a permissão solicitada para aquele host. Se recusar, o site permanece desativado. Não conceda acesso global.

A identidade é automática, por origem exata (protocolo, host e porta), e a revisão inicial é r1. A ativação persiste nas páginas da origem autorizada, inclusive navegação e novas abas, sob as condições testadas. Se outra origem for necessária, autorize-a separadamente. O Chrome pode conceder permissão com granularidade mais ampla que uma porta; a extensão confere a origem exata internamente.

Em uma página nova, a revisão ativa retoma Navegar, não captura automática. Use Anotar para selecionar elementos, consulte Comentários, ajuda i e Mais ações. Baixe o JSON para entregar à pessoa responsável. Não é necessário instalar código no site.

## 4. Desativar e revogar

Salve comentários e resolva pendências em todas as abas. No popup, desative o site: a ferramenta deve deixar de operar naquela origem, sem apagar notas. Se houver rascunho, o desligamento pode ser recusado para proteger seu conteúdo. Não force encerramento.

A revogação da permissão pelo Chrome é uma ação distinta. Use o controle de acesso ao site nos detalhes da extensão ou no menu do navegador, conforme as opções da versão instalada. A revogação impede novas operações autorizadas; uma operação já iniciada pode concluir. Se houver rascunho residual, preserve-o com a recuperação disponível. Ao reautorizar, confira as notas existentes.

## 5. Limites e recuperação

- HTTPS e HTTP loopback localhost/127.0.0.1 são elegíveis no escopo da candidata. Páginas protegidas do Chrome, Chrome Web Store, file://, PDF, frames internos, incógnito e IPv6 não são suportados no escopo atual.
- A extensão bloqueia coexistência com integração Web/WordPress detectada na página. Não tente forçar duas instâncias.
- O armazenamento da extensão é separado do site, vinculado ao perfil e à instalação. Não remover a extensão nem limpar dados para resolver um problema. Não há sincronização automática entre perfis/dispositivos.
- Quando aparecer **Recuperar uma revisão existente**, selecione apenas identidade inequívoca da mesma origem; é uma associação explícita, não importação/mescla de arquivos JSON.
- Se a página mudar, feche e reabra o popup, confira a origem e a autorização. Se o contexto do elemento for incerto, consulte a nota na lista sem forçar um pin.
- Para atualização, preserve ZIP, perfil, exportação e dados anteriores, siga o [procedimento de atualização](../../AGENT-UPDATE.md). A migração entre instalações reais não foi homologada. Não substituir pasta carregada nem presumir preservação de identidade de extensão entre diretórios.

A extensão não inclui envio SMTP; o JSON é entregue manualmente. [Guia comum](UTILIZACAO.md).
