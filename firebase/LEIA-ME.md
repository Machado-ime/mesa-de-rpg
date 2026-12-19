# Login com Google (Firebase) para a Mesa no GitHub Pages

Dentro do Claude a Mesa usa a conta e o banco do artifact. Como site próprio
(`https://machado-ime.github.io/mesa-de-rpg/site/`) ela usa o **Firebase**, que é grátis no plano Spark:
login com conta Google (Gmail) e banco Firestore em tempo real.

O código é o mesmo nos dois lugares: `site/js/00-backend.js` cria, fora do Claude, um `window.claude`
equivalente com Firebase. Enquanto `site/js/firebase-config.js` estiver com `null`, o site abre no modo
"Entrar neste aparelho" (ficha só no navegador), como já acontecia.

## Passo a passo (uma vez só, com a sua conta Google)

1. Abra <https://console.firebase.google.com>, clique em **Criar projeto** (ou "Adicionar projeto"),
   dê o nome `mesa-de-rpg`. O Google Analytics pode ficar desligado.
2. **Login com Google:** menu **Build > Authentication > Começar**. Na aba **Método de login**
   (Sign-in method), escolha **Google**, ative, escolha o e-mail de suporte e salve.
3. **Autorizar o site:** ainda em Authentication, aba **Configurações > Domínios autorizados**
   (Settings > Authorized domains), clique em **Adicionar domínio** e ponha `machado-ime.github.io`.
4. **Banco:** menu **Build > Firestore Database > Criar banco de dados**. Local: `southamerica-east1`
   (São Paulo). Pode começar em "modo de produção" (tudo fechado): o passo 5 abre só o necessário.
5. **Regras de segurança:** no Firestore, aba **Regras**, apague o que estiver lá, cole todo o conteúdo
   de [`firestore.rules`](firestore.rules) e clique em **Publicar**.
6. **Ligar o site ao projeto:** ícone de engrenagem > **Configurações do projeto** > em "Seus apps",
   clique no ícone **`</>`** (Web), apelido `mesa`, **sem** marcar Firebase Hosting, e registre.
   O console mostra um bloco `const firebaseConfig = { apiKey: ..., ... }`.
   Copie esses valores para `site/js/firebase-config.js`, no lugar do `null`
   (o formato está no exemplo dentro do arquivo). Me mande os valores ou faça o commit você mesmo.

   Esses valores não são senha: o Firebase foi feito para eles ficarem na página.
   Quem protege os dados são as regras do passo 5.

Pronto: em até 1 ou 2 minutos depois do commit na `main`, o botão **Entrar com Google** aparece no site.

## O que as regras garantem no servidor

- Cada pessoa só lê e grava as próprias fichas (`data/users/<uid>/...`).
- Só o mestre renomeia, apaga ou troca o mapa, a névoa, os documentos e o XP da campanha.
- Ninguém cria uma campanha por cima de outra que já existe, nem passa a campanha para outro mestre.
- Ficha ligada à campanha: só o dono e o mestre gravam, e o dono nunca muda.
- Token: o jogador põe, move e tira só o do próprio personagem. Rolagens: cada um só grava as suas.
  Iniciativa: o jogador mexe só na própria. Marcador secreto: só o mestre põe.

- Campanha tem membros: o mestre (quem criou) e as contas dos jogadores (`campanhas/<código>/membros/<uid>`).
  O jogador entra sozinho digitando o código; ninguém vira mestre por ali. Só o mestre e os jogadores
  leem o que tem dentro da campanha (fichas, mapa, rolagens, documentos...). O mestre tira um jogador
  e ele perde o acesso na hora.

**Limites que continuam:** o código de 6 letras funciona como convite: quem souber o código consegue
entrar de novo, mesmo depois de ser tirado (o mestre pode criar outra campanha se precisar). E o que
é "secreto" (marcador secreto, documento escondido, rolagem oculta do mestre) a página esconde dos
jogadores, mas um jogador da campanha que saiba usar o console do navegador conseguiria ver.

**Quando estas regras mudarem**, cole de novo todo o `firestore.rules` no Firestore, aba **Regras**, e
clique em **Publicar**. Sem isso o site novo não consegue gravar o que as regras antigas não conhecem.

## Custos (plano Spark, grátis)

50 mil leituras, 20 mil gravações e 20 mil exclusões por dia, 1 GiB guardado. Uma mesa de 5 pessoas
jogando algumas horas por semana fica bem abaixo disso. Se passar, o Firebase só recusa até o dia
seguinte: no plano Spark não há cobrança.

## Livros particulares

Continuam só no aparelho (`localStorage`/arquivo local). Nada deles vai para o Firebase.

## Para desenvolver e testar

No próprio computador (`localhost` ou arquivo aberto direto) o site fica no modo local, para os testes
não gravarem no banco de verdade. Para testar o login real em `localhost`, abra com `?firebase=1`.

```
cd scripts/firebase && npm install       # Firebase, esbuild e o emulador (precisa de Java 21+)
npm run emulador                          # liga Auth + Firestore locais (em outro terminal)
node ../../testes/firebase-regras.js      # 64 verificações das regras
node ../../testes/firebase-site.js http://localhost:8765/   # site inteiro com dois jogadores
./gerar-sdk.sh                            # refaz site/vendor/firebase-mesa.js se mudar a versão
```

O teste do site entra com contas Google falsas do emulador (a janela real do Google não abre nos testes).
