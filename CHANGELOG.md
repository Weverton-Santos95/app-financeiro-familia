# Histórico de versões

Cada versão abaixo foi publicada na branch `main` (deploy automático na
Vercel) e conferida no ar. A versão atual do app web é a **v82**; o APK
Android atual é a **1.0.1** (versionCode 2).

## 26/12/2026 — Contas fixas por mês, com IPVA/IPTU (v82)

- **v82** — Ele apontou que nas contas fixas não conseguia mudar
  as contas de janeiro: deveria conseguir ver e editar as contas
  do mês seguinte, ainda mais com IPVA e IPTU chegando. A tela
  Contas fixas ganhou navegação de mês (setas ‹ ›, no padrão dos
  Futuros; abre no mês atual, vai para meses passados e futuros):
  lista, total, selo pago/vence e filtros são do mês escolhido, e
  marcar pago vale só para aquele mês (pago de janeiro não marca
  dezembro). Editar uma conta num mês futuro grava o valor só
  daquele mês (`amounts[mk]`), sem quebrar os outros; o formulário
  tem a opção clara "Vale para todos os meses" (marcada por padrão
  no mês atual, desmarcada nos outros meses) e diz em uma linha o
  que acontece. Conta fixa com início e duração (`startMonth` +
  `months`, ex.: IPVA começa jan/27 e dura 5 meses, IPTU 10
  meses): campos opcionais "Começa em" e "Quantos meses" no
  cadastro e na edição; aparece só nos meses certos, com
  "parcela X de Y", na tela de fixas, nos Futuros, no
  Início/Vencendo, nos lembretes do aparelho e nos e-mails de
  vencimento do servidor. Sem duração, repete todo mês como
  sempre — famílias existentes não perdem nada. Pago por mês em
  `paidMonths[mk]` (com `paidMonth` mantido por compatibilidade)
  e a mesclagem offline une `amounts`/`paidMonths` dos dois
  aparelhos, para um celular não apagar o ajuste feito no outro.
  Futuros, Relatório, Simular e Gráficos passaram a somar as
  fixas do mês de cada um (valor e presença daquele mês).
  Comprovante que confirma conta fixa marca paga e grava o valor
  daquele mês, sem trocar o valor base.

## 25/12/2026 — Mais rápido, mais leve, menos redundante (v81)

- **v81** — Otimizações da auditoria pedida por ele (sistemas e
  códigos mais rápidos, leves e sem redundância), sem remover
  funcionalidade e sem mudar o visual premium. Ícones 3D de
  192px para 96px (exibidos a 24–60px, nítidos em retina):
  732 → 290 KB. Porquinho de 480px para 320px: −45 KB.
  Código morto removido (`showPiggyDone`, `addFuture`,
  `futureEditForm` — definidas e nunca chamadas; varredura
  confirmou que eram as únicas). `render()` sem trabalho
  repetido: limpezas e cache de cálculos só quando os dados
  mudam, barra inferior só reconstruída quando a aba muda.
  Service worker cache-first com atualização em segundo plano
  (abre instantâneo; `/api/` e o check de versão seguem sempre
  da rede, atualização obrigatória intacta) e precache enxuto
  (casca + barra inferior + essenciais do Início; os demais
  ícones entram no cache ao usar). Duplicatas legadas da raiz
  do repositório (`index.html`, `sw.js` e `version.json` da
  v55; a produção serve `public/`) removidas da fonte local.

## 25/12/2026 — Ícones 3D premium em tudo, zero emoji (v80)

- **v80** — Ele apontou que ainda havia ícones antigos no app e
  pediu os novos em todos, nada com aparência desatualizada.
  Auditoria completa da interface e mais 32 ícones 3D gerados no
  mesmo estilo (menu, lápis, lixeira, cadeado, digital, sino,
  olho, calendário, relógio, chave, e-mail, compartilhar,
  baixar, sair, globo, lua, sol, ajuda, foguete, troféu,
  estrela, check, xis, setas, repetir, festa, mão, família,
  etiqueta, lupa e offline), fatiados sem halo em WebP 192px
  (~345 KB) em `public/icones/`, no cache offline. Aplicados em
  todos os lugares onde ainda havia emoji: barra inferior
  (incl. o "Mais"), títulos das telas, botões (editar/excluir/
  salvar/novo), selos, chips de entradas/saídas, Vencendo,
  tutorial e balões do Cofrinho, login/cadastro/recuperação,
  comprovante e status da leitura, Futuros/Dívida/Simular/
  Relatório/Imprevistos/Pontos/Investir/Gráficos, Ajustes
  inteiro, bloqueio (botão da digital; o cadeado animado segue
  igual), atualização, admin e página de excluir conta.
  Alertas, notificações e e-mails (que não aceitam imagem)
  ficaram com texto limpo, sem emoji, e as notificações usam
  o ícone 3D do sino/cofrinho. Ícone do app (192/512/maskable/
  Apple) regenerado com o porquinho 3D sobre gradiente premium.
  Restam só símbolos tipográficos funcionais (setas de navegação,
  separadores e o "!" da plaquinha de exclusão). Só visual,
  nenhum dado ou regra mudou.

## 24/12/2026 — Ícones 3D premium gerados (v79)

- **v79** — Ele gostou das referências e pediu os ícones gerados
  para usar no app. Geradas 2 folhas de ícones 3D (32 ícones) no
  estilo fintech premium das referências — lâmpada, casa, wifi,
  gota, cápsula, carro, celular, hospital, formatura, escudo,
  carrinho, hambúrguer, pipoca, play, alerta, caixa, gráficos
  subindo/descendo, cartão, dinheiro, sacola, avião, barras,
  prancheta, engrenagem, boia, alvo, câmera, bola de cristal,
  alfinete, mais e coração — fatiados, com fundo branco removido
  (transparência limpa, sem halo) e otimizados em WebP 192px
  (~377 KB o conjunto) em `public/icones/`, no cache offline.
  Substituem os emojis nos círculos de contas fixas e categorias,
  nos chips de categoria do Lançar, no Mais, nos ícones hero
  (Dívida, Posso comprar, Imprevistos, Pontos), na câmera do
  comprovante e na navegação inferior, com proporção preservada
  e emoji como reserva se a imagem falhar. Só visual, nenhum
  dado ou regra mudou.

## 24/12/2026 — Porquinho sem achatar + premium nas telas restantes (v78)

- **v78** — Ele mandou print da tela Futuros com o porquinho 3D
  achatado (esticado na horizontal) e novas referências de visual.
  Causa do achatamento: a regra `.row>*{flex:1}` forçava a imagem a
  crescer na largura com altura fixa; corrigido com `flex:none` +
  `object-fit:contain` em todos os usos do porquinho (Futuros,
  Contas, faixa "Guardar", avatar do tutorial, abertura e
  atualização) — proporção sempre preservada. Visual premium levado
  às telas restantes no espírito das referências: "Posso comprar?"
  com cartão de simulação, resultado em destaque e botão grande;
  Renda com total do mês, mini gráfico de linha, avatar de inicial
  por pessoa, selo "Recorrente" e botão tracejado de nova renda;
  Imprevistos & reserva com ícone de boia, selo "Tudo tranquilo"
  quando o mês está zerado e botões no padrão; Pontos com pontos
  grandes dourados, "Metas de sonho" e botão tracejado de nova
  meta; Gráficos & insights com legenda curta, faixa de insight
  só com fato calculado (mês atual contra o anterior) e rosca com
  total no centro e lista por categoria com ícone, barrinha e %;
  Dívida, Investir e Relatório no mesmo padrão. Textos velhos
  "Fixas e cartões" corrigidos para "Cartões". Só visual, nenhum
  dado ou regra mudou.

## 24/12/2026 — Visual premium das referências (v77)

- **v77** — Ele enviou mockups de referência e pediu o app nesse
  espírito. Passe visual consistente: cabeçalho em gradiente
  roxo→azul com avatar circular (inicial do perfil), "Olá, nome! 👋"
  e botão "⇄ Trocar Conta" em pílula de vidro; cartão de saldo
  translúcido com "Saldo disponível · mês", Ocultar, valor grande
  verde com brilho e confetes discretos, chips Entradas/Saídas;
  botões grandes em gradiente; faixa dourada "Guardar R$ X/mês" com
  o porquinho 3D; contas com ícone circular colorido por tipo
  (energia, casa, internet, água, remédios, carro, celular) e selo
  "✓ Pago mês" / "⚠ Vence dia"; Contas fixas com total e porquinho
  no topo e filtros Todas/Pagas/Vencendo em pílulas; Lançar com
  área tracejada de comprovante e chips de categoria sincronizados;
  Futuros com meses/período em pílulas e "Previsão do mês" com
  porquinho; barra inferior flutuante arredondada com aba ativa em
  pílula roxa; cartões, itens de lista, Mais e formulários no mesmo
  padrão. Tema escuro no visual das referências; claro adaptado sem
  quebrar contraste. Regras dele mantidas: Início essencial sem
  listas de contas/cartões nem atalhos duplicados, navegação 5 +
  Mais, Futuros mês a mês, gráficos 3D e moedas caindo intactos.
  Só visual (filtro de Contas é só de exibição), nenhum dado ou
  regra mudou.

## 24/12/2026 — Moedas caindo animadas no cofrinho (v76)

- **v76** — Logo após a v75 ele pediu: "Mas as moedas tem que cair no
  cofrinho de forma animada". Técnica: uma moeda foi recortada da
  própria imagem dele (`public/moeda.webp`, ~3 KB, com o brilho
  recomposto) e cai em loop sobre uma versão do porquinho sem as
  moedas de cima (`public/cofrinho-base.webp`, ~32 KB; moeda da fenda
  mantida, sem remendo visível sobre o roxo). Três moedas descem com
  balanço, giro e brilho de estrelinha ao entrar na fenda, atrás do
  porquinho (somem na fenda), só com transform/opacity em CSS.
  Animado na tela de abertura (teto de 1,2s e toque dispensa
  intactos) e no modal de atualização; avatar do tutorial/balões
  segue estático no tamanho pequeno. `prefers-reduced-motion`: sem
  queda, moedas paradas nas posições originais. Só visual, nenhum
  comportamento mudou.

## 24/12/2026 — Porquinho 3D de verdade, sem fundo branco (v75)

- **v75** — Ele enviou uma imagem 3D do porquinho (rosa, moedas
  douradas caindo) e pediu: "colocar o porquinho sem estar com o
  fundo branco por trás de um jeito que ele fique 3D mesmo". Fundo
  branco removido com transparência de verdade (flood-fill a partir
  das bordas protegendo o rosa claro do corpo e o dourado das
  moedas/estrelinhas, alpha suave, descontaminação de borda e erosão
  de 1px contra halo; conferido sobre roxo e fundo escuro).
  Otimizada para 480×715 em `public/cofrinho.webp` (~57 KB, no cache
  offline do service worker). Entrou no lugar do Cofrinho desenhado
  (`piggySVG` removido): tela de abertura em destaque sobre o
  gradiente roxo, avatar do tutorial/balões e modal de atualização
  (progresso agora em barra dourada + %, fluxo de atualização
  obrigatória intacto). Só visual, nenhum comportamento mudou.

## 24/12/2026 — Cofrinho 3D e gráficos 3D (v74)

- **v74** — Pedido dele na noite de 24/12 ("Cofrezinho bonito também em
  3D, nada tão pobrinho não; os gráficos dentro dele também em aspectos
  3D, um visual bem moderno"), só visual, nenhum comportamento mudou:
  (1) Cofrinho redesenhado com volume — corpo com gradiente radial,
  brilho, sombra no chão, focinho/olho/bochecha com profundidade,
  enchimento dourado com moedas e moeda R$ com brilho e estrelinhas —
  numa definição só (`piggySVG`), valendo para tela de abertura,
  animação de atualização e avatar do tutorial/balões (que trocou o
  emoji 🐷 pelo Cofrinho desenhado). (2) Gráficos com aspecto 3D
  moderno via funções compartilhadas (`bar3d`/`shade`): barras com
  face lateral e topo em tons derivados, gradiente, brilho e sombra
  (Futuros, Dívida, Gráficos), pizza por categoria com profundidade e
  brilho, projeção de investimento com área em gradiente e sombra, e
  barras de progresso (Relatório, reserva, metas) com volume. Mesmos
  dados e leituras de sempre — gráficos só com fatos. Entrada suave
  das barras, respeitando `prefers-reduced-motion`.

## 13/12/2026 — pacote de ajustes prioritários (v55)

- **v55** — Recuperação de senha: código de recuperação mostrado uma
  única vez no cadastro (contas antigas geram em Ajustes) e link por
  e-mail opcional via Resend (`RESEND_API_KEY`); trocar a senha invalida
  as sessões antigas. Backup: exportar e importar os dados da família
  (JSON, com CSV de lançamentos). Lembretes de vencimento 3 dias antes e
  no dia, para contas fixas e faturas. Painel de estatísticas do
  administrador (`/api/admin-stats`, só a conta de `ADMIN_EMAIL`) com
  `lastSeenAt` por família. Testes automatizados do pacote em `tests/`.

## 24/12/2026 — tela de abertura e bloqueio bonito (v73)

- **v73** — Pedido dele na noite de 24/12 ("abrindo meio pobre" e tela
  bloqueada "não tá bonita"): (1) Tela de abertura em tela cheia no
  roxo da identidade, Cofrinho em destaque, nome do app, frase curta e
  pontinhos de carregamento; some sozinha assim que o app está pronto
  (teto de 1,2s, toque dispensa), só na abertura — não volta em troca
  de aba nem briga com a animação de atualização do cofrinho.
  (2) Tela de bloqueio centralizada, com cadeado desenhado em SVG
  dentro de um círculo roxo com pulso; tocar no cadeado ou no botão
  pede a digital; ao desbloquear, o arco do cadeado abre e o círculo
  fica verde antes de revelar o app; ao falhar, o cadeado treme, a
  mensagem aparece na própria tela (sem alerta do navegador) e só
  então surge "Esqueci minha senha" (regra mantida). Trava continua
  igual: só após 5 min fora, valendo entre janelas. As duas telas
  funcionam no tema claro e no escuro e respeitam
  `prefers-reduced-motion`.

## 24/12/2026 — leitura de comprovante mais robusta (v72)

- **v72** — Correções do diagnóstico de 24/12 (lançamento por nota não
  funcionou no aparelho): o carregamento do leitor OCR não cacheia mais
  uma falha (antes, uma falha de rede condenava todas as tentativas
  seguintes até recarregar o app); progresso da leitura na tela
  ("Lendo a foto... %"); PDF escaneado/sem texto agora é lido como foto
  (OCR das páginas) em vez de voltar vazio; confiança baixa do OCR não
  recusa mais a foto — preenche e avisa para conferir; foto HEIC ganha
  mensagem clara; botão "Tirar outra foto" funciona também vindo do
  compartilhamento; cada tentativa de leitura registra o resultado em
  Ajustes → Compartilhamento de comprovantes, para diagnóstico.

## 24/12/2026 — Início essencial, navegação 5 + Mais e Futuros limpo (v71)

- **v71** — Três melhorias aprovadas da revisão de 24/12: (1) Início
  essencial — contraste corrigido no roxo (texto claro no cabeçalho e
  nos botões), um saldo só com Entradas e Saídas em uma linha, sem o
  alerta de "% da renda comprometida", sem atalhos que duplicavam o
  menu, Vencendo em destaque, botão grande "Lançar gasto", sugestão
  "Guardar R$ X/mês" em uma linha tocável e lembrete de digital que
  não volta depois de dispensado (fica em Ajustes). (2) Navegação com
  5 abas fixas — Início, Lançar, Contas, Futuros e Mais; Cartões,
  Renda, Dívida, Posso comprar?, Imprevistos, Pontos, Investir,
  Gráficos, Relatório e Ajustes ficam no Mais. (3) Futuros limpo —
  chips de período (6 meses, 1 ano, 2 anos, 3 anos) no lugar do
  slider, sem o parágrafo que explicava o gráfico e a queda das
  contas em uma linha; navegação mês a mês e linha do tempo mantidas.

## 16/12/2026 — Futuros ajustável, tutorial e e-mails (v66–v70)

- **v70** — Futuros refeito para navegar mês a mês: setas e meses
  clicáveis, com o detalhe completo do mês (fixas com vencimento,
  faturas com cada parcela, planejados, média do dia a dia, total,
  renda e sobra). A linha do tempo vira apoio, com o mês aberto
  destacado.

- **v69** — Tutorial em balões de fala estilo manhwa, com o Cofrinho
  conversando com a pessoa. Aviso de 2 dias sem lançar nada: balão
  no Início, notificação no aparelho e e-mail (no máximo 1 por dia).

- **v68** — A opção "Esqueci minha senha" só aparece depois de errar
  a senha na entrada ou de a digital não ser reconhecida na tela de
  trava.

- **v67** — Correção: o botão Fechar do detalhe do mês nos Futuros
  agora fecha o painel.

- **v66** — Futuros com linha do tempo ajustável (botões de 3 meses a
  3 anos e controle deslizante) e detalhe de cada mês (fixas, faturas,
  planejados, total, renda e sobra). Tutorial de primeira vez em
  passos curtos, com botão para rever em Ajustes. Lembretes de
  vencimento por e-mail (3 dias antes e no dia, desligável em
  Ajustes) e recuperação de senha por e-mail ativados via Brevo;
  e-mail de boas-vindas na criação da conta.

## 14/12/2026 — iPhone redondo (v65)

- **v65** — No iPhone (Safari, antes de instalar), aparece um cartão
  curto "📱 Instalar no iPhone" na entrada e no Início ensinando
  Compartilhar → Adicionar à Tela de Início; some depois de instalar
  ou de tocar em Entendi, e nunca aparece no Android. Onde o aparelho
  não aceita notificações, o botão some e entra a orientação de
  instalar primeiro, em vez de erro técnico.

## 13/12/2026 — fatura paga conta no mês seguinte (v64)

- **v64** — "Fatura paga no mês seguinte" vira o padrão de todo cartão
  (dá pra desmarcar no cadastro do cartão). Nas Contas variáveis, a
  fatura já paga sai do total do mês e o cartão passa a mostrar a
  próxima fatura, com o mês do pagamento — cartão pago só conta no
  mês seguinte.

## 13/12/2026 — mês do pagamento e dólar automático (v63)

- **v63** — Cartão ganha a opção "A fatura é paga no mês seguinte":
  "termina em" e "última em" passam a mostrar o mês em que a fatura é
  paga (fatura de janeiro paga em fevereiro aparece como fevereiro).
  Nos pontos, o app não sobrescreve mais a regra digitada (a referência
  do cartão só preenche campo vazio, uma vez) e a cotação do dólar é
  buscada atualizada automaticamente ao cadastrar cartão que pontua
  por dólar.

## 13/12/2026 — Lançar limpo e dívida agrupada (v62)

- **v62** — A tela Lançar não repete mais a lista de contas fixas (fica
  o botão "Ir para as contas fixas") nem o bloco de cartões duplicado:
  dos cartões aparece só o total da fatura como conta variável, com
  check. Na Dívida, "Quando cada parcela termina" agrupa por cartão:
  um ícone do cartão e as contas embaixo dele, sem repetir o ícone.

## 13/12/2026 — aporte manual (v61)

- **v61** — Botão "💰 Fazer aporte" em cada investimento: digita o valor,
  soma no investimento na hora e já entra na projeção (que parte do
  valor atual). Fica o histórico dos últimos aportes no cartão, e a
  pergunta "saiu do saldo do mês?" continua valendo.

## 13/12/2026 — investimento sai do saldo? (v60)

- **v60** — Ao cadastrar um investimento (e ao confirmar um aporte), o
  app pergunta se o dinheiro saiu do saldo líquido do mês. Se sim,
  lança nas saídas do mês (categoria Investimentos); se já estava
  guardado de antes, não lança — o saldo continua certo nos dois casos.

## 13/12/2026 — telas separadas e contas variáveis (v59)

- **v59** — "Fixas e cartões" virou três telas: Contas fixas, Cartões e
  Renda (a renda variável entra sem repetir todo mês). Início mostra
  Entradas, Saídas e o saldo. No Lançar, abaixo das contas fixas,
  entram as contas variáveis: faturas dos cartões do mês com check de
  paga, no mesmo estilo das fixas, tocando para abrir o Raio X. O Raio X
  ganhou "Parcelas em aberto" (ex.: Ar 10/18 · última em 08/2027), sem
  repetir a imagem do cartão em cada item.

## 13/12/2026 — formulários fechados e compromisso de aporte (v58)

- **v58** — Todos os cadastros atrás de botão (renda, conta fixa, cartão,
  meta, investimento): a tela mostra só o que já existe. Futuros sem o
  formulário de planejar (o "Posso comprar?" já faz esse papel); fica só
  o gráfico das contas. Dívida quase sem texto: valores nas barras onde
  a soma cai e detalhes atrás de botão. Novo compromisso de aporte:
  investimento e reserva de emergência ganham dia do aporte, lembrete
  por notificação e check "Já fiz" no Início — confirmando, o valor
  entra no investimento/reserva.

## 13/12/2026 — gráficos só com fatos (v57)

- **v57** — Dívida sem suposições: saiu a coluna "Fica livre" e a linha
  "Guardando a folga"; mostra a soma das parcelas por mês e em que meses
  ela diminui, com linha do tempo (6 meses / 1 ano / até acabar).
  Futuros: gráfico contido no cartão, barras com a soma das contas do
  mês e linha tracejada da renda, com linha do tempo
  (6 meses / 1 ano / 2 anos / 3 anos).

## 13/12/2026 — alcance global e telas simples (v55–v56)

- **v56** — Telas simplificadas: projeção dos próximos 12 meses vira
  barras da sobra por mês (verde sobra, vermelho falta) com detalhes
  atrás de botão; "Quando a dívida acaba" explica em uma frase e mostra
  só Mês | Parcelas | Fica livre; Gráficos sem tabela repetida (números
  atrás de botão) e legenda da pizza alinhada; botão "Lançar imprevisto"
  direto na tela de Imprevistos; cadastro de cartão sem campo de limite.
- **v55** — Pacote prioritário para famílias de qualquer lugar:
  recuperação de senha (código de recuperação guardado só como hash;
  link por e-mail pronto para quando houver chave de envio), exportar
  backup (JSON/CSV) e importar, lembretes de vencimento 3 dias antes e
  no dia. Estatísticas de uso do app para o dono (só números agregados:
  cadastros e famílias ativas), em /admin.html.

## 13/12/2026 — limpeza visual e comprovantes (v45–v54)

- **v54** — Botão "📸 Enviar foto ou PDF" no lugar do campo de arquivo;
  cartão de comprovante sem textão.
- **v53** — Relatório sai da barra inferior; fica só o botão da tela
  inicial (sem redundância).
- **v52** — Início sem a grade de indicadores e sem a linha de
  comprometidos (informação fica no Relatório); listas do Relatório atrás
  de botões; subcategoria "Outros" não repete o total.
- **v51** — Sugestão de investimento direta ("Guardar R$ X/mês", sem
  explicação); formulário "Novo gasto" fechado atrás de botão; blocos
  separados (comprovante, novo gasto, contas fixas, cartões, últimos
  gastos em janela).
- **v50** — Cofrinho da atualização restaurado (a função do desenho
  chamava ela mesma); compartilhamento em uma janela só.
- **v49** — Sugestão de investimento pelo saldo real do mês (metade do
  saldo, nunca acima dele); comprovante que bate com conta fixa confirma
  a conta como paga e atualiza valor/vencimento, sem duplicar.
- **v48** — Saldo positivo em verde / negativo em vermelho; tela Lançar
  mais limpa ("Mais opções"); diagnóstico de compartilhamento em Ajustes.
- **v47** — Botão de confirmação antes de salvar comprovante; linguagem
  "Saldo positivo/negativo".
- **v46** — Cofrinho enchendo na primeira abertura após atualizar.
- **v45** — Leitura de comprovante detecta banco e Pix/débito/crédito e
  preenche o lançamento.

APK **1.0.1** (13/12/2026): mesma assinatura do APK anterior, versionCode
2. Instala por cima (atualização) e dispara nova verificação do Android,
corrigindo aparelhos em que o Compartilhar abria o app sem entregar o
arquivo.

## 12/12/2026 — redesign, leitura inteligente e compartilhamento (v13–v44)

- **v42–v44** — Código revisado e organizado em seções, sem duplicação;
  OCR carregado sob demanda; sincronização sem gravações desnecessárias;
  botão Cancelar neutro e afastado do Salvar.
- **v36–v41** — Atualização obrigatória para todos (conferência de versão
  ao abrir e a cada minuto) com animação de cofrinho enchendo.
- **v35** — Compartilhamento com entrega garantida pelo servidor (arquivo
  temporário, apagado após a entrega ou em 15 minutos).
- **v29–v34** — Correções do recebimento de compartilhamento e da trava
  por digital (só religa após 5 minutos fora); Pix não é tratado como
  fatura de cartão; Pontos mostra só cartão que pontua.
- **v25–v28** — Edição no próprio item; boas-vindas perguntando digital e
  notificações; bloqueio de lançamento repetido; comprovante arruma o
  cadastro (datas de fechamento/vencimento e conta fixa).
- **v23–v24** — Lembretes de vencimento; compartilhar comprovante direto
  pro app com legenda; modo escuro; textos simplificados.
- **v21–v22** — Raio X do cartão mês a mês; lançamentos compactos;
  crédito negativo aceito.
- **v20** — Detecção automática de pontos por nome do cartão.
- **v19** — Tela Lançar enxuta; novo cartão sem sair do lançamento.
- **v18** — Tela "Quando a dívida acaba" (parcelas mês a mês até zerar).
- **v17** — Política de privacidade e exclusão de conta (Play Store).
- **v16** — Exclusão definitiva sincronizada entre aparelhos.
- **v14–v15** — Foto tremida recusada; idioma (PT/EN/ES) e moeda, também
  no cadastro.
- **v13** — Leitura inteligente de nota/fatura: itens, parcelas,
  categoria/subcategoria e marca do cartão detectados.

## 11–12/12/2026 — base do app

- Redesign estilo banco (cabeçalho, saldo com ocultar, cartões visuais,
  quadradinho de pago verde), trava por digital, subcategorias com
  gráfico, relatório do mês, projeção de investimento com gráfico.
- Simulador "Posso comprar?", assinaturas recorrentes no cartão, regra de
  fechamento (compra após o fechamento cai na fatura seguinte), contas
  editáveis com parcelas discriminadas, marcar como pago.
- Modo offline com sincronização; PWA instalável; publicação gratuita na
  Vercel com banco Neon Postgres; cadastro por família com perfis.
