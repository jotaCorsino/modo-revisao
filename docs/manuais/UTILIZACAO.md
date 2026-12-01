# Como utilizar o Modo Revisão

Guia comum a Web, WordPress e Chrome. A instalação é responsabilidade de quem prepara a revisão. Consulte o [manual da sua modalidade](README.md).

## 1. Iniciar uma revisão

Abra a página preparada pelo responsável. Na extensão Chrome, habilite primeiro o site pelo ícone da extensão, conforme o [manual Chrome](CHROME.md). A barra inferior reúne as ferramentas. Na pré-release publicada, o dock é preto em standby e azul sólido durante a revisão.

- **Começar revisão** inicia o modo de anotação; **Continuar revisão** retoma uma revisão com comentários existentes.
- **Anotar** habilita a seleção de elementos. A ferramenta destaca o alvo sob o ponteiro.
- **Navegar** desabilita a captura e permite utilizar links, menus e formulários normalmente. O botão mostra a ação disponível, não o nome do estado atual.
- **Sair** encerra a sessão de anotação, mantendo comentários; não desinstala o módulo. **Recolher** oculta a barra, e **Mostrar revisão** a restaura, sem excluir notas.

Na extensão, desativar o site pelo popup é diferente de Sair no dock: interrompe a utilização da ferramenta naquele site. Na Web e no WordPress, a disponibilidade do dock depende da integração.

## 2. Criar comentários

1. No modo Anotar, posicione o ponteiro sobre a área que deseja revisar.
2. Clique no elemento destacado. Esse clique é capturado para revisão em vez de acionar o controle do site.
3. Escreva a alteração solicitada. Seja específico: por exemplo, “Reduzir o espaçamento acima do título e alinhar à esquerda com o texto”.
4. Clique em **Comentar** ou pressione Enter. Shift+Enter insere nova linha. Aguarde a confirmação de gravação.
5. Um pin numerado identifica o comentário quando sua âncora é recuperável. Repita em outras áreas ou páginas.

Não cole senhas, dados de clientes, tokens ou informações pessoais desnecessárias. A ferramenta registra também informações contextuais do alvo.

## 3. Consultar, editar e organizar

- Clique em um pin ou em **Comentários** e **Abrir comentário** para consultar uma nota.
- Edite o texto e confirme a gravação. Se precisar reposicionar o pin, utilize **Reposicionar pin** quando disponível, selecione o novo alvo e salve; não confunda reposicionar com criar outra nota.
- Use a opção de exclusão individual somente quando desejar remover aquela observação.
- O menu **Mais ações** (três pontos) reúne **Copiar comentários** e **Limpar comentários**. Limpar remove as notas da revisão após confirmação; exporte um backup antes. Copiar é útil para leitura, mas não substitui o JSON completo.
- Use o botão **i** para instruções e estado do armazenamento. Esc fecha controles conforme o contexto; se houver rascunho ou operação pendente, resolva-o antes de sair.

## 4. Revisar várias páginas

Alterne para Navegar antes de seguir um link. Retome Anotar quando precisar registrar outra observação. Os comentários são reunidos no mesmo ciclo de revisão, mas os pins só são exibidos na página e no contexto em que a âncora puder ser identificada sem ambiguidade.

Ao voltar ou recarregar, confira o modo e os pins. Uma nota consultável sem pin não significa necessariamente perda de dados: a página ou o elemento pode ter mudado. Confira a lista e a exportação. Contexto desconhecido bloqueia captura em vez de associar comentários ao lugar errado.

## 5. Entregar a revisão

Clique em **Baixar Revisão** para salvar o JSON. Guarde o arquivo e encaminhe-o à pessoa responsável pelo projeto pelo canal combinado. O arquivo contém o conjunto de comentários da revisão, IDs, páginas, âncoras e metadados; não publica nem executa as alterações.

Somente a integração Web com backend separado, autorizado e testado pode oferecer **Enviar revisão**. Aguarde o resultado e conserve a contingência de download. Aceitação pelo servidor SMTP não equivale a recebimento na caixa postal. Se o resultado for incerto, verifique o envio existente; não repita envios às cegas.

## 6. Se algo não salvar

Não feche nem recarregue uma página com rascunho ou gravação incerta. Consulte o painel i. Se oferecida, use **Baixar recuperação**, preserve o arquivo e siga a orientação de tentar novamente somente quando a ferramenta permitir. Não limpe dados do site, não apague o perfil e não altere a identidade da revisão para tentar resolver.

O JSON normal é um relatório, não uma cópia integral do repositório transacional. A recuperação técnica de uma instalação existente exige backup e procedimento autorizado. Veja [atualização por agentes](../../AGENT-UPDATE.md).

## 7. Conferência antes de encerrar

Confira as notas na lista, exporte o JSON, abra-o localmente para verificar se contém seus comentários e envie ao responsável. A gravação local e o download não são sincronização entre dispositivos. Mantenha o arquivo até a revisão ser tratada.

[Voltar aos manuais](README.md).
