# Instalação Web — HTML, CSS e JavaScript

**Escopo:** pré-release Web m0.7-dev.2, com QA de laboratório e aceite visual. Para atualizar instalação existente, siga o [procedimento por agentes](../../AGENT-UPDATE.md). [Manuais](README.md) · [Utilização](UTILIZACAO.md).

## 1. Obter e conferir o pacote

[Baixar Web m0.7-dev.2](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/modo-revisao-web-m0.7-dev.2-preview.zip). SHA-256 do ZIP: `38f66a9ef439d5299ac0fcac7302f72d4bac0df94e507ded978bc230688a8788`. Confira o hash com sha256sum ou Get-FileHash -Algorithm SHA256; extraia em diretório novo. Preserve a licença MIT própria e a licença Tabler inclusa. O pacote contém os arquivos do módulo e o servidor HTTP local.

## 2. Escolha o modo de execução

Use um servidor HTTP local para um site estático em desenvolvimento; use um preview privado HTTPS para revisão remota ou aplicação dinâmica. A abertura de HTML por file:// é experimental: a persistência pode variar e não é recomendada como única cópia dos comentários.

### Opção A — servidor local para site estático

Pré-requisitos do operador: Node.js, pasta extraída do ZIP verificado e pasta de saída do site. A pessoa que revisa não precisa instalar Node se já recebeu o preview.

Na raiz da pasta extraída, execute, substituindo pasta e identificador pelos valores reais de um projeto novo:

```bash
node review/local/serve-review.mjs ../site-exemplo/dist SITE-EXEMPLO
```

Abra `http://127.0.0.1:4174/`. A revisão usada pelo servidor é `local-dev`. O servidor só escuta loopback, injeta o módulo nas respostas HTML sem alterar os arquivos publicáveis e não executa PHP nem substitui um backend da aplicação. Se a porta estiver ocupada, configure PORT para outra porta livre. Não encerre processos alheios nem mude a origem de uma revisão existente sem proteger as notas.

Não expor o servidor na rede.

### Opção B — integração em preview privado

1. Identifique a tecnologia, rota/base do preview, autenticação e versão do módulo existente. Exporte notas e proteja o armazenamento/recibos. Interrompa a integração antiga antes de qualquer troca autorizada.
2. Prepare a pasta de assets exclusiva do preview, por exemplo `/slug/_review/`. Utilize JS, CSS e ambas as licenças oficiais da versão autorizada, não de outro preview.
3. Na cópia HTML ou template exclusivo do preview, inclua:

```html
<link rel="stylesheet" href="/slug/_review/modo-revisao.css">
<script defer src="/slug/_review/modo-revisao.js"
  data-project="PROJETO-EXEMPLO"
  data-revision="REVISAO-001"></script>
```

Adapte o caminho ao ambiente real. Os IDs são exemplos para projeto novo: em revisão existente preserve os dois valores. A revisão indica ciclo de feedback, não a versão do módulo.

4. Mantenha HTTPS e autenticação também nos assets e backend, quando existente. Noindex é complementar, não uma barreira de acesso. Não incluir módulo no bundle ou HTML de produção.
5. Verifique a barra, ajuda, captura, pins, CRUD sintético, navegação, exportação, teclado, viewport e ausência de conflitos. Confira os hashes carregados por HTTP, não apenas no disco. Teste acesso anônimo e ausência da ferramenta na produção pública. Não envie e-mail de teste sem autorização de backend.

### Integridade dos assets publicados

Fonte publicada: [tag m0.7-dev.2](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2/PREVIEW.json). QA focal aprovado; aceite visual humano registrado.

| Arquivo | SHA-256 |
| --- | --- |
| modo-revisao.js | `9272c82eb01e3835d4b279385cf3a5db64854ef4061c2c126918199b6e87e382` |
| modo-revisao.css | `8458319a24c92d631b5d87b5f5535cac8894ae89d5b2c38c262725fc3f76f2cf` |
| licenses/TABLER-ICONS-MIT.txt | `b740a1d46122672da62833e97f7e7c8a13fa85cbc7445b584b297cc00dde93db` |

No Linux use sha256sum e no Windows Get-FileHash -Algorithm SHA256. Compare com os valores acima antes e depois de preparar o preview. Para o ZIP completo, use o [manifesto da tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2/PREVIEW.json) e os [checksums da release](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/SHA256SUMS.txt).

## Envio e recuperação

A exportação manual não exige backend. O servidor de envio PHP é opcional e separado: configuração privada, autenticação, CSRF, dependências fixadas, recibos e destinatários autorizados. Utilize, quando autorizado, o [complemento m0.7-dev.2-backend.1](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2-backend.1), que exige configuração explícita e elimina descoberta implícita. O [manual técnico do backend](../BACKEND.md) não autoriza ativá-lo automaticamente.

Se precisar retirar a ferramenta, remova a integração somente da cópia de preview ou encerre o servidor local. Preserve o armazenamento original e o JSON. Para atualizar, seguir os gates A–E do [procedimento oficial](../../AGENT-UPDATE.md); a migração entre namespaces exige autorização, origem intacta e destino vazio. Sem mescla ou retorno automático. Não usar limpeza do navegador como rollback.

[Guia de utilização](UTILIZACAO.md).
