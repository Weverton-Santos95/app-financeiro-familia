# Finanças da Família 💰

Aplicativo web de planejamento financeiro familiar, compartilhado entre os
aparelhos da família: gastos, contas fixas, cartões de crédito, pontos e
metas (viagem/brinde), gastos futuros, imprevistos, investimentos com juros
compostos, gráficos mês a mês e projeção dos meses futuros.

- **Cadastro por família** com e-mail e senha (senha guardada com hash seguro).
- **Perfis tipo Netflix** dentro da família; cada celular lembra o perfil.
- **Lançamento por foto/PDF**: foto da nota ou PDF da nota/fatura do cartão,
  com leitura automática no navegador e conferência antes de salvar.
- **Indicadores coloridos**: semáforo verde/amarelo/vermelho da renda
  comprometida, alertas em 70%/85%/100% (editáveis).
- Nasce **zerado**: qualquer família pode se cadastrar e usar.
- Sem etapa de build e **sem dependências**: só Node.js (>= 18).

## Rodar no seu computador (teste local)

1. Instale o Node.js (https://nodejs.org), se ainda não tiver.
2. Abra o terminal nesta pasta e rode:

   ```
   node server.js
   ```

3. Abra http://localhost:3000 no navegador, cadastre a família e use.
   Para testar em outro aparelho na mesma rede Wi-Fi, use o IP do computador,
   ex.: `http://192.168.0.10:3000`.

## Publicar na internet (link público) — Render (grátis)

1. Crie uma conta em https://render.com (pode entrar com o GitHub).
2. Coloque este código num repositório do GitHub (ou use "Public Git
   repository" no Render apontando para o repositório).
3. No Render, clique em **New + → Web Service** e selecione o repositório.
4. Configure:
   - **Environment / Runtime:** Node
   - **Build Command:** deixe vazio (ou `npm install`, não há dependências)
   - **Start Command:** `node server.js`
   - **Instance Type:** Free
5. Em **Environment Variables**, opcionalmente defina:
   - `DATA_FILE` = caminho do arquivo de dados (veja a limitação abaixo).
   A porta (`PORT`) o Render define sozinho — o app já lê `process.env.PORT`.
6. Clique em **Create Web Service**. Em alguns minutos o Render mostra o
   link público, algo como `https://financas-da-familia.onrender.com`.
   É esse link que vocês abrem nos celulares (dá para "Adicionar à tela
   inicial" e usar como app).

> No plano gratuito o serviço "dorme" após um tempo sem uso: a primeira
> abertura pode levar ~1 minuto. Depois fica rápido.

### Alternativa: Railway

1. Conta em https://railway.app → **New Project → Deploy from GitHub repo**.
2. Start Command: `node server.js`. O Railway gera o domínio público em
   **Settings → Networking → Generate Domain**.

## ⚠️ Limitação importante: onde os dados ficam

Os dados de todas as famílias ficam num arquivo `data.json` no servidor.

- **Render Free / Railway sem volume:** o disco é *efêmero* — ao reiniciar ou
  republicar o serviço, o arquivo pode ser apagado e as famílias perdem os
  dados. Serve para testar, **não** para uso definitivo.
- **Soluções, da mais simples à mais robusta:**
  1. **Render com disco persistente** (plano pago, ~US$ 7/mês): em
     *Disks*, crie um disco montado em `/data` e defina
     `DATA_FILE=/data/data.json`.
  2. **Railway com Volume:** crie um volume montado em `/data` e defina
     `DATA_FILE=/data/data.json`.
  3. Migrar para um banco externo (ex.: Postgres gratuito no Neon/Supabase)
     — exige adaptar o `server.js`; peça ajuda se quiser esse passo.

Faça backup de vez em quando baixando o `data.json` do servidor, se o plano
permitir.

## Limitações da leitura de nota/fatura (OCR)

- A leitura roda **no navegador** (Tesseract.js para foto, pdf.js para PDF),
  então a imagem não sai do aparelho — bom para privacidade.
- Foto tremida, escura ou nota apagada pode gerar valor/descrição errados.
  Por isso o app **sempre mostra os itens para conferência** antes de salvar:
  corrija o que estiver errado e só então confirme.
- Faturas em PDF com texto selecionável costumam ler bem; PDF que é só
  imagem escaneada pode não extrair nada — nesse caso, lance manualmente.

## Estrutura

```
server.js          servidor (API + arquivos estáticos), sem dependências
public/index.html  aplicativo completo (telas, gráficos, OCR)
package.json       script "start" para a hospedagem
.env.example       variáveis de ambiente (PORT, DATA_FILE)
data.json          criado automaticamente com os dados das famílias
```

## Segurança (resumo)

Senhas com hash scrypt + salt, sessão por token aleatório, dados isolados
por família (cada família só acessa os próprios dados). Para uso público de
verdade, publique atrás de HTTPS (Render/Railway já fornecem) e use uma
senha forte na conta da família.
