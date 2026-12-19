# RememberMe

**Checklist de viagem por voz para Android.** Você dita o que vai levar, e o celular pergunta item por item se está na mala, na ida e na volta. Assim nada fica para trás.

<p align="center"><img src="assets/icon-only.png" width="120" alt="Ícone do RememberMe"></p>

## Baixar

**[⬇️ Baixar a versão mais recente (APK)](https://github.com/clfdev/rememberme/releases/latest)**

Na página que abrir, toque em `app-release.apk`, na seção **Assets**.

Requer Android 8.0 ou mais novo. Não está na Play Store.

## Como instalar

1. Baixe o arquivo `app-release.apk` no celular.
2. Abra o arquivo. O Android vai avisar que o app vem de uma "fonte desconhecida": toque em **Configurações** e permita a instalação para o app que abriu o arquivo (Chrome, Arquivos, WhatsApp…).
3. Volte e toque em **Instalar**.
4. Se o Google Play Protect perguntar, toque em **Instalar mesmo assim**. Isso aparece para qualquer app instalado fora da Play Store.

Para atualizar, baixe a versão nova e instale por cima. As suas viagens continuam salvas.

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
