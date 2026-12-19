# RememberMe

> Resolvendo uma dor aqui de casa com o seguinte aplicativo: **Me lembre (Remember me)**. Em viagens, vc faz a mala ou mochila e fica na casa de um parente ou amigo ou Airbnb. Nessa situação, não é raro esquecer alguma coisa. Então, vc marca a sua viagem (data de ida e data de retorno) e dia e hora para ser lembrado do checkout. Depois, vc cria a lista de pertences podendo digitar ou falar. O aplicativo registra um a um na sua lista. Vc pode usar essa lista tanto para seu checkin (na ida) quanto para o checkout (na volta). O aplicativo vai lhe perguntar item por item se vc lembrou de guardar na mochila. E se a lista não fechar, ficará com a pendência. Vc só não leva se perdeu ou não usou o aplicativo. Ele roda apenas para Android em versão apk (sem passar pelo Play Store). Vc instala diretamente no seu celular a partir do link: https://github.com/clfdev/rememberme/blob/main/README.md. Ele foi passado por um hub de 64 antivírus e nada foi detectado.

App de checklist de viagem por voz, para Android. Você dita o que vai levar, e o celular pergunta item por item se está na mala, na ida e na volta. Funciona sem internet e sem conta: os dados ficam só no celular.

## 1. O que instalar no PC (uma vez só)

| Programa | Versão | Para quê |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 24 ou mais novo (LTS) | Rodar o Vite e o Capacitor. O Capacitor 9 exige Node 24 |
| [Android Studio](https://developer.android.com/studio) | versão estável recente (2026) | Compilar o APK. Já traz o Java 21 e o Android SDK |
| VS Code | qualquer | Editar o código |

## 2. Atualizar e rodar no celular (sempre que o código mudar)

No terminal do VS Code, dentro de `D:\Aplicativos\RememberMe`:

```
npm install
npm run android:sync
```

Depois, no Android Studio, com o celular ligado no cabo e a depuração USB ativa, clique em **Run ▶**. Se o Android Studio não estiver aberto, `npm run android:open` abre o projeto.

Para testar no navegador do PC (precisa de internet para a voz): `npm run dev` e abra `http://localhost:5173` no Chrome.

## 3. Preparar o celular para voz sem internet

- **Ouvir:** Configurações > Sistema > Idiomas e entrada > Reconhecimento de voz no dispositivo (ou "Reconhecimento de fala offline") > baixar **Português (Brasil)**. Em alguns aparelhos fica no app Google > Configurações > Voz.
- **Falar:** Configurações > Sistema > Idiomas e entrada > Saída de conversão de texto em voz > Português (Brasil), com os dados de voz instalados.

## 4. Como usar

1. **Nova viagem:** nome, destino, datas e horário do check-out. Todos os campos têm 🎤. Datas: "30 de dezembro", "dia 2 de janeiro", "amanhã". Check-out: "2 de janeiro às 11 horas", ou só "às 11 horas" (usa o dia da volta). O app recusa um check-out fora do período da viagem.
2. **Montar a lista:** toque em **🎤 Ditar itens** e fale com pausas ("carregador do celular"… "passaporte e óculos de sol"…). "Apagar o último" desfaz, "pronto" termina. Os itens entram num rascunho para corrigir antes de salvar. Também dá para digitar, separando por vírgula. Marque **não volta** em itens que acabam na viagem (protetor, remédios).
3. **Conferir na ida:** o celular lê cada item ("Você colocou o passaporte na mala?") e escuta a resposta: **sim** (ou "guardei", "tá aqui"), **não** (ou "não achei", "falta"), **pular**, **repetir** ou **parar**. Se não entender duas vezes, espera um toque. Os botões funcionam a qualquer momento, e **🔊 Voz ligada** no topo liga e desliga a voz. A tela fica acesa durante a conferência.
4. **Conferir na volta:** pergunta só os itens que foram "sim" na ida e que voltam ("Você guardou o carregador?").
5. **Resumo:** mostra o que ficou faltando ou pulado. **🔊 Ler pendências** lê a lista em voz alta, e **Conferir só esses de novo** pergunta só os pendentes.
6. **Lembrete:** ao salvar a viagem com horário de check-out, o app marca uma notificação **1 hora antes**, que toca mesmo com o app fechado e sem internet. Tocar na notificação abre a conferência da volta. Na primeira vez o Android pede permissão de notificações e pode abrir a tela "Alarmes e lembretes": permita, senão o aviso pode atrasar alguns minutos. Mudar o horário reagenda o lembrete, e apagar a viagem cancela.
7. Se você sair no meio de uma conferência, ela continua no mesmo item quando você voltar.

## 5. Gerar o APK final (para guardar e instalar)

O APK do botão Run é de depuração. Para um APK para guardar, instalar em outros celulares ou subir numa biblioteca de APKs, gere um **APK release assinado**:

1. Rode `npm run android:sync` e abra o projeto no Android Studio.
2. Opcional, mas recomendado a cada nova versão: em `android\app\build.gradle`, aumente `versionCode` (1, 2, 3…) e ajuste `versionName` ("1.0", "1.1"…). O Android só instala uma atualização por cima se o `versionCode` for maior.
3. Menu **Build > Generate Signed App Bundle or APK…** > escolha **APK** > Next.
4. Em **Key store path**, clique em **Create new…** na primeira vez:
   - Salve o arquivo fora da pasta do projeto, por exemplo `D:\Aplicativos\chaves\rememberme.jks`.
   - Crie uma senha para o arquivo e outra para a chave (alias `rememberme`), validade 25 anos ou mais, e preencha pelo menos o seu nome.
   - **Guarde o arquivo .jks e as senhas em lugar seguro, com cópia.** Sem eles, você não consegue publicar atualizações do app com a mesma assinatura: o celular recusaria instalar por cima e seria preciso desinstalar (perdendo as viagens salvas).
5. Next > escolha **release** > **Create**.
6. Quando terminar, clique em **locate** no aviso do canto. O arquivo fica em `android\app\release\app-release.apk`.
7. Para instalar: copie o APK para o celular e abra. O Android vai pedir para permitir a instalação de "fontes desconhecidas" para o app que abriu o arquivo (Arquivos, WhatsApp, Drive…).

Das próximas vezes, use o mesmo arquivo .jks e as mesmas senhas.

## 6. Ícone do app

O ícone (mala com um check, em verde-azulado) e a tela de abertura já estão no projeto Android. Os originais ficam na pasta `assets`. Para trocar, edite ou substitua `assets\icon-only.png`, `assets\icon-foreground.png`, `assets\icon-background.png` e `assets\splash.png` (1024×1024; o splash 2732×2732) e rode:

```
npx @capacitor/assets generate --android --iconBackgroundColor "#0f766e" --splashBackgroundColor "#0f766e"
```

## Como o código está organizado

| Caminho | O que é |
| --- | --- |
| `src/db/index.ts` | Banco local (IndexedDB com Dexie): viagens, itens e sessões de conferência |
| `src/db/repositorio.ts` | Criar, editar, apagar e consultar os dados. Define quais itens cada conferência pergunta |
| `src/stores/conferencia.ts` | Store Pinia da conferência em andamento: responder, avançar, voltar, retomar, só pendentes |
| `src/lembrete.ts` | Notificação local 1 hora antes do check-out, que abre a conferência da volta |
| `src/voz/index.ts` | Módulo de voz: `ouvir()` e `falar()`, com plugin nativo no APK e Web Speech API no navegador |
| `src/voz/nativo.ts`, `src/voz/web.ts` | As duas implementações da voz |
| `src/voz/interpretar.ts` | Entende as respostas da conferência (sim, não, pular, repetir, parar) |
| `src/voz/ditado.ts` | Separa a fala em itens e reconhece "apagar o último" e "pronto" |
| `src/voz/datas.ts` | Entende datas e horários falados |
| `src/views/` | Telas: Minhas viagens, Nova/Editar viagem, lista da viagem, Conferir, Resumo |
| `src/components/` | Barra do topo, botão 🎤 de campo, ditado de itens |
| `capacitor.config.ts` | Nome e id do app (`com.rememberme.app`) e o ajuste das barras do Android |
| `android/` | Projeto Android gerado pelo Capacitor 9 |

Versões: Vue 3.5, Vue Router 5, Pinia 4, Vite 8, Tailwind CSS 4, Dexie 4, Capacitor 9.
