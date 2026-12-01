# Modo Revisão

Ferramenta independente para **revisar páginas visualmente, marcar pontos e escrever comentários sem alterar o código do projeto**. Organize observações, preserve notas localmente e entregue a revisão em JSON.

## Situação atual

| Indicador | Situação |
| --- | --- |
| **Canal** | [Pré-release de desenvolvimento m0.7-dev.2](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2) — não é versão estável |
| **Backend opcional** | [Complemento publicado m0.7-dev.2-backend.1](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2-backend.1) — configuração privada explícita obrigatória |
| **Modalidades** | Web, WordPress e extensão Chrome |
| **Qualidade** | QA funcional e visual de laboratório, com aceite registrado; não é certificação universal |
| **Licença** | [MIT](LICENSE); [avisos de terceiros](THIRD-PARTY-NOTICES.txt) |

## Manuais de utilização

| Você quer… | Manual |
| --- | --- |
| Comentar em uma página, editar pins, navegar e exportar | **[Manual do usuário](docs/manuais/UTILIZACAO.md)** |
| Preparar seu próprio site ou preview | [Integração Web](docs/manuais/WEB.md) |
| Instalar em uma homologação WordPress | [Plugin WordPress](docs/manuais/WORDPRESS.md) |
| Revisar páginas autorizadas sem instalar código no site | [Extensão Chrome](docs/manuais/CHROME.md) |
| Configurar envio opcional em preview privado | [Manual do backend](docs/BACKEND.md) |
| Consultar todos os guias | [Central de manuais](docs/manuais/README.md) |

O manual do usuário é comum às três modalidades. Os guias de instalação explicam as diferenças de permissões, ambiente e armazenamento.

## Funcionalidades

- Captura visual de elementos, pins numerados, criação, edição, exclusão e consulta de comentários.
- Modos Anotar e Navegar, dock recolhível, painel de ajuda e menu de ações.
- Revisão de múltiplas páginas, recuperação condicionada de âncoras e exportação JSON 1.0.
- Armazenamento local, sem sincronização automática entre dispositivos.
- Envio por e-mail opcional na integração Web, mediante backend separado e autorização.

## Instalação e downloads

| Modalidade | Versão | Pacote |
| --- | --- | --- |
| Web | m0.7-dev.2 | [Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-web-m0.7-dev.2-preview.zip) |
| WordPress | 0.1.0-dev.2 | [Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-wordpress-0.1.0-dev.2-preview.zip) |
| Chrome | 0.1.0-dev.6 (manifesto 0.1.5) | [Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-chrome-0.1.0-dev.6-preview.zip) |
| Backend opcional | m0.7-dev.2-backend.1 | [Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/modo-revisao-backend-m0.7-dev.2-backend.1.zip) |
| Código-fonte histórico | m0.7-dev.2 | [Baixar ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-fontes-m0.7-dev.2-preview.zip) |

[Release das modalidades](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2) · [Hashes SHA-256 dos quatro ZIPs](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/SHA256SUMS.txt) · [Manifesto fixado na tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2/PREVIEW.json).

**Backend:** [release complementar](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2-backend.1) · [SHA-256](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/SHA256SUMS.txt) · [registro de distribuição](BACKEND-RELEASE.json). O ZIP de fontes da primeira release contém o backend histórico; para novas instalações autorizadas de envio, use o complemento corrigido. Não substitua a configuração privada nem o diretório de recibos automaticamente.

Confira o hash antes de extrair. Leia o manual da modalidade escolhida. O ZIP de código-fonte e os demais artefatos da release permanecem imutáveis; alterações documentais na branch principal não reempacotam a release.

## Instruções para agentes de IA

Comece em [AGENT-UPDATE.md](AGENT-UPDATE.md). Fixe a release e hashes, preserve a identidade, os comentários e o backend existente; faça o ensaio no ambiente autorizado. Não use HEAD como versão distribuída.

## Segurança e compatibilidade

- Uso somente local ou em preview privado autorizado; não instalar no bundle ou site público de produção.
- Não combine modalidades na mesma página. Os armazenamentos são separados.
- Preserve projeto, revisão, origem e perfil; exporte notas e faça backup antes de atualizar. O JSON é relatório, não backup transacional completo.
- WordPress 6.2+/PHP 8.2+ e Chrome 120+ são mínimos declarados, não uma matriz completa de compatibilidade.
- O [backend de envio](docs/BACKEND.md) é opcional, separado e exige configuração explícita privada exclusiva e autorização própria. O complemento publicado elimina a descoberta automática de configuração. Aceite SMTP não comprova recebimento.

## Histórico e roadmap

A primeira pré-release independente foi publicada em 30/11/2026 (horário de Brasília), com as três modalidades e código-fonte MIT. [Histórico de releases](https://github.com/jotaCorsino/modo-revisao/releases).

Em 01/12/2026, foi publicado o complemento de backend após QA PHP comparativo de laboratório (SMTP simulado), preservando as versões Web, WordPress e Chrome e a release anterior.

Compatibilidade ampliada, migração entre instalações, sincronização, publicação nas lojas e promoção a stable não são capacidades homologadas. Novas evoluções exigem escopo e validação próprios.
