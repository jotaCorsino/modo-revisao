# Modo Revisão — orientação para agentes

**Canal:** pré-release de desenvolvimento [m0.7-dev.2](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2). Não é stable nem autorização para alterar ambiente de terceiros.

## 1. Identificar o pedido e a instalação

Confirme modalidade (Web, WordPress ou Chrome), tecnologia, ambiente, versão instalada, identidade da revisão, armazenamento e autorização. Se houver notas em curso ou envio pendente, preserve a origem antes de qualquer troca. Não misture modalidades nem copie configurações, dados ou comentários de outros projetos.

## 2. Fixar a origem

Use os ZIPs da [release](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2), o [manifesto da tag](https://github.com/jotaCorsino/modo-revisao/blob/m0.7-dev.2/PREVIEW.json) e o [arquivo SHA256SUMS.txt](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2/SHA256SUMS.txt). Verifique os hashes dos pacotes e dos assets aplicáveis; não use HEAD, CDN alternativa ou cópia de outro site como distribuição. O manifesto contém os três pacotes executáveis e hashes do runtime Chrome; o checksum da release inclui também o ZIP de fontes. Identificadores históricos em locks não são commits desta origem pública.

Para o backend opcional, use exclusivamente a [release complementar m0.7-dev.2-backend.1](https://github.com/jotaCorsino/modo-revisao/releases/tag/m0.7-dev.2-backend.1), [ZIP](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/modo-revisao-backend-m0.7-dev.2-backend.1.zip), [checksums](https://github.com/jotaCorsino/modo-revisao/releases/download/m0.7-dev.2-backend.1/SHA256SUMS.txt) e [registro](BACKEND-RELEASE.json). A tag original contém a implementação histórica com descoberta implícita; não é a fonte recomendada de nova instalação SMTP. O complemento não substitui os ZIPs das modalidades.

Escolha o guia: [Web](docs/manuais/WEB.md), [WordPress](docs/manuais/WORDPRESS.md), [Chrome](docs/manuais/CHROME.md).

## 3. Atualizar com recuperação (gates A–E)

| Gate | Verificação |
| --- | --- |
| A — Proveniência | Inventário, origem/versão reais, autorização, exportação e backup recuperável |
| B — Preparação | ZIP/arquivos oficiais verificados, ensaio isolado, preservação de identidade e configuração |
| C — QA | Dock, ajuda, seleção, comentários fictícios, pins, navegação, persistência, JSON, teclado e viewport; permissões Chrome quando aplicável |
| D — Aceite | Somente ambiente local ou preview privado autorizado; conferir acesso anônimo, hashes e ausência da integração no site público |
| E — Recuperação | Restaurar integração anterior autorizada se falhar; preservar notas e recibos; limpar somente temporários identificados |

Para Web/WordPress, preserve data-project e data-revision, que identificam projeto e ciclo, não versão do módulo. Na extensão, preserve origem exata e perfil. O armazenamento não é compartilhado entre modalidades. Não mesclar JSON, apagar storage ou presumir migração. Transferência de legado, quando oferecida, é explícita e exige destino apropriado sem conflito; não altere origem para tentar recuperar notas. Sem gravação segura, preserve a recuperação.

Backend é separado e só pode ser alterado com autorização específica. Use REVIEW_SEND_CONFIG_PATH absoluto, privado e exclusivo da instalação; mantenha o backend desativado se não houver configuração autorizada. Não confiar em descoberta automática nem compartilhar recibos. O [contrato de envio](docs/BACKEND.md) não autoriza ativação. Não reenviar automaticamente quando houver resultado incerto.

## 4. Evidenciar e entregar

Registre modalidade, versão anterior/alvo, origem dos arquivos, hashes, integração/adaptação, testes, backup, recuperação e estado efetivamente instalado. Informe limitações; QA de laboratório ou release não prova implantação no ambiente do usuário.

Entregue o [manual do usuário](docs/manuais/UTILIZACAO.md). Não promova versão, publique em produção ou atualize consumidores automaticamente.

[Voltar ao README](README.md).
