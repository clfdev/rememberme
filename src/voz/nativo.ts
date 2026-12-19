import { SpeechRecognition } from '@capacitor-community/speech-recognition'
import { TextToSpeech, QueueStrategy } from '@capacitor-community/text-to-speech'
import type { PluginListenerHandle } from '@capacitor/core'
import { IDIOMA, type MotorVoz, type OpcoesOuvir } from './tipos'

/**
 * Voz no APK, com os plugins nativos do Android.
 * Ouvir usa resultados parciais sem popup (os dois não combinam no Android):
 * o start() resolve na hora, o texto chega pelo evento 'partialResults'
 * e o fim da escuta chega pelo evento 'listeningState' = 'stopped'.
 */
export class VozNativa implements MotorVoz {
  readonly modo = 'nativo' as const
  /** Encerra a escuta em andamento, se houver. */
  private encerrarAtual: (() => void) | null = null

  async podeOuvir() {
    try {
      return (await SpeechRecognition.available()).available
    } catch {
      return false
    }
  }

  async podeFalar() {
    try {
      return (await TextToSpeech.isLanguageSupported({ lang: IDIOMA })).supported
    } catch {
      return true // alguns aparelhos não respondem; tentamos falar mesmo assim
    }
  }

  async pedirPermissao() {
    const atual = await SpeechRecognition.checkPermissions()
    if (atual.speechRecognition === 'granted') return true
    const pedido = await SpeechRecognition.requestPermissions()
    return pedido.speechRecognition === 'granted'
  }

  async ouvir(opcoes: OpcoesOuvir = {}): Promise<string> {
    const limiteMs = opcoes.limiteMs ?? 15000
    let ultimo = ''
    const ouvintes: PluginListenerHandle[] = []

    return new Promise<string>((resolve, reject) => {
      let terminou = false
      let parou = false
      let inatividade: ReturnType<typeof setTimeout> | undefined
      const timers: ReturnType<typeof setTimeout>[] = []

      const fim = (erro?: unknown) => {
        if (terminou) return
        terminou = true
        this.encerrarAtual = null
        timers.forEach(clearTimeout)
        clearTimeout(inatividade)
        ouvintes.forEach((o) => o.remove().catch(() => {}))
        if (erro && !ultimo) reject(erro)
        else resolve(ultimo.trim())
      }
      // Atenção: o stop() do plugin nunca resolve a promise no Android,
      // então ele é chamado sem esperar e a escuta é encerrada na hora.
      const pararEterminar = () => {
        SpeechRecognition.stop().catch(() => {})
        fim()
      }
      this.encerrarAtual = pararEterminar
      // O Android nem sempre avisa quando a escuta morre (silêncio, erro, reconhecedor ocupado).
      // Se nada acontecer por 7 s, encerra.
      const vigiar = () => {
        clearTimeout(inatividade)
        inatividade = setTimeout(pararEterminar, 7000)
      }
      const registrar = (o: PluginListenerHandle) => {
        if (terminou) o.remove().catch(() => {})
        else ouvintes.push(o)
      }

      ;(async () => {
        registrar(
          await SpeechRecognition.addListener('partialResults', (d) => {
            vigiar()
            const t = d.matches?.[0]
            if (t) {
              ultimo = t
              opcoes.aoParcial?.(t)
            }
            // Depois do fim da fala, o próximo resultado é o final.
            if (parou) fim()
          }),
        )
        registrar(
          await SpeechRecognition.addListener('listeningState', (d) => {
            vigiar()
            if (d.status === 'stopped') {
              parou = true
              // O resultado final chega logo depois; sem ele, fica o último parcial.
              timers.push(setTimeout(() => fim(), 2000))
            }
          }),
        )
        if (terminou) return
        vigiar()
        timers.push(setTimeout(pararEterminar, limiteMs))
        await SpeechRecognition.start({
          language: IDIOMA,
          maxResults: 1,
          partialResults: true,
          popup: false,
        })
      })().catch(fim)
    })
  }

  async pararDeOuvir() {
    if (this.encerrarAtual) this.encerrarAtual()
    else SpeechRecognition.stop().catch(() => {})
  }

  async falar(texto: string) {
    // Garantia: se o Android não avisar o fim da fala (ex.: fala interrompida), segue mesmo assim.
    const limite = new Promise<void>((r) => setTimeout(r, 4000 + texto.length * 120))
    await Promise.race([limite, this.falarNativo(texto)])
  }

  private async falarNativo(texto: string) {
    await TextToSpeech.speak({
      text: texto,
      lang: IDIOMA,
      rate: 1.0,
      pitch: 1.0,
      volume: 1.0,
      queueStrategy: QueueStrategy.Flush,
    })
  }

  async pararDeFalar() {
    await TextToSpeech.stop().catch(() => {})
  }
}
