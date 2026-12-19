# RememberMe

> Resolvendo uma dor aqui de casa com o seguinte aplicativo: **Me lembre (Remember me)**. Em viagens, vc faz a mala ou mochila e fica na casa de um parente ou amigo ou Airbnb. Nessa situação, não é raro esquecer alguma coisa. Então, vc marca a sua viagem (data de ida e data de retorno) e dia e hora para ser lembrado do checkout. Depois, vc cria a lista de pertences podendo digitar ou falar. O aplicativo registra um a um na sua lista. Vc pode usar essa lista tanto para seu checkin (na ida) quanto para o checkout (na volta). O aplicativo vai lhe perguntar item por item se vc lembrou de guardar na mochila. E se a lista não fechar, ficará com a pendência. Vc só não leva se perdeu ou não usou o aplicativo. Ele roda apenas para Android em versão apk (sem passar pelo Play Store). Vc instala diretamente no seu celular a partir do link: https://github.com/clfdev/rememberme/blob/main/README.md. Ele foi passado por um hub de 64 antivírus e nada foi detectado.

**Checklist de viagem por voz para Android.** Você dita o que vai levar, e o celular pergunta item por item se está na mala, na ida e na volta. Assim nada fica para trás.

<p align="center"><img src="assets/icon-only.png" width="120" alt="Ícone do RememberMe"></p>

## Baixar e instalar

Faça tudo **pelo celular Android**, no navegador Chrome. Requer Android 8.0 ou mais novo. O app não está na Play Store.

### 1. Baixar o arquivo

1. No celular, abra esta página (github.com/clfdev/rememberme) e toque em **[⬇️ Baixar a versão mais recente](https://github.com/clfdev/rememberme/releases/latest)**.
2. Na página da versão, desça até **Assets** e toque em **`app-release.apk`**.

   <img src="docs/baixar-apk.png" width="480" alt="Em Assets, toque em app-release.apk">

3. Se o Chrome avisar que "este tipo de arquivo pode danificar o dispositivo", toque em **Fazer download mesmo assim**.
4. O Chrome salva o arquivo sozinho na pasta **Download** do celular, sem perguntar onde. (Só pergunta se você ligou "Perguntar onde salvar arquivos" nas configurações de download do Chrome. Nesse caso, escolha **Download**.)

### 2. Abrir o arquivo baixado

Use o jeito que for mais fácil:

- Toque em **Abrir** no aviso que aparece embaixo da tela quando o download termina, ou na notificação **Download concluído**.
- Ou, no Chrome, toque em **⋮ > Downloads** e depois em `app-release.apk`.
- Ou abra o app de arquivos do celular (**Arquivos**, **Files by Google** ou **Meus arquivos**, na Samsung), entre em **Downloads** e toque em `app-release.apk`.

### 3. Instalar

1. O Android vai avisar que o app vem de uma "fonte desconhecida". Toque em **Configurações** e ative **Permitir desta fonte** para o app que abriu o arquivo (Chrome ou o app de arquivos).
2. Volte e toque em **Instalar**.
3. Se o Google Play Protect perguntar, toque em **Mais detalhes > Instalar mesmo assim**. Isso aparece para qualquer app instalado fora da Play Store.
4. Pronto: o RememberMe aparece na tela de apps. Depois de instalar, você pode apagar o `app-release.apk` da pasta Download.

Para atualizar, baixe a versão nova do mesmo jeito e instale por cima. As suas viagens continuam salvas.

## O que o app faz

- **Monta a lista por voz:** toque em 🎤 e fale "carregador do celular… passaporte e óculos de sol". O app separa os itens e mostra para você revisar antes de salvar. Também dá para digitar.
- **Confere na ida:** o celular pergunta "Você colocou o passaporte na mala?" e você responde **sim**, **não**, **pular**, **repetir** ou **parar**, sem tocar na tela. Os botões também funcionam.
- **Confere na volta:** pergunta só o que foi na mala na ida. Itens marcados como "não volta" (protetor solar, remédios) ficam de fora.
- **Lembrete do check-out:** 1 hora antes do horário de check-out, uma notificação chama você para conferir a mala.
- **Resumo:** mostra o que ficou faltando e permite conferir só esses itens de novo.
- **Funciona sem internet**, inclusive a voz, se o português offline estiver instalado no celular (veja abaixo).

## Permissões

| Permissão | Para quê |
| --- | --- |
| Microfone | Ouvir os itens que você dita e as respostas da conferência. O app só escuta quando você está ditando ou conferindo |
| Notificações | Mostrar o lembrete 1 hora antes do check-out |
| Alarmes e lembretes | Fazer o lembrete tocar no horário exato |
| Manter a tela ligada | Não deixar a tela apagar durante a conferência |

Se você negar o microfone, o app funciona por toque.

## Privacidade

- **Não tem conta, não tem servidor e não coleta dados.** As viagens e as listas ficam só no seu celular. Ao desinstalar o app, elas são apagadas.
- O reconhecimento de voz é o do próprio Android. Com o português offline instalado, ele pode funcionar sem internet. Com internet, o Android pode usar os serviços de voz do Google, conforme as configurações do seu celular. O RememberMe não guarda nem envia gravações.

## Segurança

O APK da versão 1.0.0 foi analisado no **VirusTotal**: **nenhum dos 64 antivírus** encontrou problema (0/64).

[![Resultado do VirusTotal: 0 de 64](docs/virustotal.png)](https://www.virustotal.com/gui/file/146a56e936a57a63f26b858d223aee3c663dbba130c0a67ad046207d37003707/details)

- **Relatório completo:** [VirusTotal](https://www.virustotal.com/gui/file/146a56e936a57a63f26b858d223aee3c663dbba130c0a67ad046207d37003707/details)
- **SHA-256 do `app-release.apk`:** `146a56e936a57a63f26b858d223aee3c663dbba130c0a67ad046207d37003707`

Para conferir se o arquivo que você baixou é o mesmo, calcule o SHA-256 dele e compare com o valor acima. No Windows (PowerShell): `Get-FileHash app-release.apk -Algorithm SHA256`. No Linux ou Mac: `sha256sum app-release.apk`.

## Voz sem internet

Para a voz funcionar no modo avião, instale o português (Brasil) offline:

- **Ouvir:** Configurações > Sistema > Idiomas e entrada > Reconhecimento de voz no dispositivo > Português (Brasil). Em alguns aparelhos fica no app Google > Configurações > Voz > Reconhecimento de fala offline.
- **Falar:** Configurações > Sistema > Idiomas e entrada > Saída de conversão de texto em voz > Português (Brasil).

## Para desenvolvedores

Feito com Vue 3, Pinia, Vue Router, Vite, Tailwind CSS, Dexie (IndexedDB) e Capacitor 9. Os detalhes de como compilar estão em [LEIAME.md](LEIAME.md).

```
npm install
npm run android:sync   # build web + copia para o projeto Android
npm run android:open   # abre no Android Studio
```
