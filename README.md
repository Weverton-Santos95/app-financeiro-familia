# Finanças da Família 💰

Aplicativo web de planejamento financeiro familiar, compartilhado entre os
celulares da família: gastos, contas fixas, cartões de crédito com parcelas,
pontos e metas (viagem/brinde), gastos futuros, imprevistos, investimentos
com juros compostos, gráficos mês a mês, relatório do mês e a tela
"Quando a dívida acaba".

App no ar: https://app-financeiro-familia-liart.vercel.app/

## O que o app faz

- **Cadastro por família** com e-mail e senha (hash seguro no servidor) e
  **perfis tipo Netflix** dentro da família; cada celular lembra seu perfil.
- **Lançamento por foto/PDF**: foto da nota, print de comprovante ou PDF da
  fatura, com leitura automática **no aparelho** (a foto não sobe ao
  servidor) e conferência antes de salvar. Foto tremida é recusada.
- **Compartilhar direto pro app**: pelo botão Compartilhar do Android, o
  comprovante cai na tela de lançamento já preenchido (banco, Pix/débito/
  crédito, categoria) para confirmar. Comprovante de conta fixa confirma a
  conta como paga e atualiza valor/vencimento, sem duplicar.
- **Cartões discriminados**: compra a compra, parcelas, fechamento e
  vencimento (compra após o fechamento cai na fatura seguinte), assinaturas
  recorrentes, Raio X mês a mês igual ao banco e detecção automática de
  pontos por nome do cartão.
- **Alertas** de renda comprometida (70%/85%/100%, editáveis) e
  **lembretes de vencimento** por notificação.
- **Simulador "Posso comprar?"**, projeção de meses futuros, investimentos
  com taxa própria e gráfico de projeção, pontos com meta de viagem.
- **Offline com sincronização**: cadastra sem internet e equaliza com o
  banco ao voltar online. Exclusões são registradas no servidor para um
  item apagado não "ressuscitar" em outro aparelho.
- **Trava por digital** (WebAuthn) por aparelho, modo escuro, idioma
  (PT/EN/ES) e moeda de exibição configuráveis.
- **Atualização obrigatória**: o app confere a versão ao abrir e a cada
  minuto; quem está desatualizado atualiza para continuar.
- Nasce **zerado**: qualquer família pode se cadastrar e usar.

## Estrutura do projeto

```
server.js                  Servidor Node (API + páginas estáticas)
api/index.js               Entrada serverless da Vercel (reusa o server.js)
vercel.json                Configuração da Vercel (função + rotas /api e /share)
package.json               Dependência única: pg (Postgres)
public/
  index.html               O app inteiro (HTML + CSS + JS em um arquivo)
  sw.js                    Service worker (cache da casca, offline, compartilhar)
  manifest.webmanifest     Manifesto PWA (instalável + share target)
  version.json             Versão atual (usada na atualização obrigatória)
  privacidade.html         Política de privacidade
  excluir-conta.html       Página de exclusão de conta
  .well-known/assetlinks.json  Verificação do app Android (TWA)
  icon-*.png               Ícones do app
```

## Como o código está organizado

O `public/index.html` é um arquivo só, de propósito: sem etapa de build,
fácil de publicar e de ler de ponta a ponta. Por dentro ele é dividido em
**seções comentadas**, nesta ordem:

1. **Dados e estado** — modelo `D` (família, perfis, rendas, gastos,
   fixas, cartões, futuros, investimentos, metas, ajustes) e
   sincronização com o servidor (mesclagem por `id`, exclusões em
   `deletedIds`/`deletedCats`).
2. **Atualização** — conferência de versão e a animação do cofrinho.
3. **Cálculos** — parcelas e fechamento de fatura (`invoiceStart`,
   `parcelInMonth`), totais do mês, projeções, pontos, sugestão de
   investimento (metade do saldo real do mês).
4. **Navegação e telas** — uma função por tela (`inicio`, `lancar`,
   `fixas`, `relatorio`, `divida`, `simular`, `invest`, `pontos`,
   `graficos`, `ajustes`...), todas desenhando em `#app` via `render()`.
5. **Edição** — formulários abrem **no próprio item** (nunca no fim da
   tela), com ajudantes compartilhados (`val`, `num`, `findItem`,
   `finishEdit`, `editActions`) para não duplicar código.
6. **Leitura de comprovante (OCR)** — Tesseract.js e pdf.js carregados sob
   demanda; extração de itens, parcelas, marca do cartão, datas
   (`extractMeta`) e cruzamento com conta fixa (`matchFixed`); nada salva
   sem o botão de confirmar.
7. **Compartilhamento** — recebimento do arquivo compartilhado
   (`handleShared`), com dois caminhos de entrega: direto no aparelho
   (service worker) ou pelo servidor (arquivo temporário, apagado após a
   entrega ou em 15 minutos).

Regras que o código segue:

- **Simples e direto**: pouca informação por tela; detalhe só quando a
  pessoa pede (Raio X, listas atrás de botões).
- **Sem duplicação**: comportamento repetido vira função ajudante.
- **Nada entra sem confirmação** quando vem de leitura automática.
- **Exclusão é definitiva** entre aparelhos (registro no servidor).

O `server.js` expõe a API: `/api/register`, `/api/login`, `/api/data`
(GET/PUT dos dados da família), `/api/logout`, `/api/delete-account`,
`POST /share` e `GET /api/share-file` (entrega temporária do arquivo
compartilhado). Senhas usam hash scrypt com salt; a sessão é por token.

## Banco de dados

- Produção: **Neon Postgres** (grátis), tabela `app_state` com o estado em
  JSONB. A conexão vem da variável de ambiente `DATABASE_URL`.
- Sem `DATABASE_URL`, o servidor usa um arquivo JSON local (`DATA_FILE`),
  útil para testes.

## Rodar no seu computador (teste local)

1. Instale o Node.js (>= 18).
2. Nesta pasta: `npm install` e depois `node server.js`.
3. Abra http://localhost:3000, cadastre uma família de teste e use.

## Publicar

- **Hospedagem**: Vercel (plano Hobby, grátis) conectada a este
  repositório: todo push na branch `main` publica automaticamente.
- **Banco**: Neon Postgres; a `DATABASE_URL` fica nas variáveis de
  ambiente da Vercel (nunca no código).
- **Nova versão do app**: ao mudar a casca (`index.html`/`sw.js`),
  incremente juntos: o cache em `public/sw.js` (`financas-vNN`), a
  constante `APP_VERSION` no `index.html` e `public/version.json`. É isso
  que faz a atualização obrigatória chegar a todos os aparelhos.

## App Android (APK)

O APK é uma TWA (o mesmo app web em tela cheia). O pacote Android é
gerado a partir do manifesto PWA; a **chave de assinatura não fica neste
repositório** (repositório público) — ela é guardada separadamente pelo
responsável. Atualizações do APK devem ser assinadas com a mesma chave e
com `versionCode` maior, para instalarem por cima sem desinstalar.

## Privacidade

- Foto/PDF escolhidos dentro do app são lidos no aparelho e não sobem ao
  servidor; só os itens confirmados são salvos.
- No compartilhamento pelo Android, o arquivo pode passar temporariamente
  pelo servidor (apagado após a entrega ou em até 15 minutos), como
  descrito em `public/privacidade.html`.
- Exclusão de conta disponível no app (Ajustes) e em
  `public/excluir-conta.html`.

## Histórico de versões

Veja [CHANGELOG.md](CHANGELOG.md).
