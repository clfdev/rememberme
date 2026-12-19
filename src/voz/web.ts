import { ErroSemFala, IDIOMA, type MotorVoz, type OpcoesOuvir } from './tipos'

// Tipos mínimos da Web Speech API (não estão no lib.dom do TypeScript).
interface ResultadoReconhecimento {
  readonly isFinal: boolean
  readonly 0: { transcript: string }
}
interface EventoReconhecimento {
  readonly resultIndex: number
  readonly results: ArrayLike<ResultadoReconhecimento>
}
interface Reconhecedor {
  lang: string
  interimResults: boolean
  continuous: boolean
  maxAlternatives: number
  onresult: ((e: EventoReconhecimento) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  onaudiostart: (() => void) | null
  onsoundstart: (() => void) | null
  onspeechstart: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}
type ConstrutorReconhecedor = new () => Reconhecedor

function construtor(): ConstrutorReconhecedor | undefined {
  const w = window as unknown as Record<string, ConstrutorReconhecedor | undefined>
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

/** Voz no navegador de teste (Chrome, Edge, Safari), com a Web Speech API. */
export class VozWeb implements MotorVoz {
  readonly modo = 'web' as const
  private atual: Reconhecedor | null = null

  async podeOuvir() {
    return !!construtor()
  }

  async podeFalar() {
    return 'speechSynthesis' in window
  }

  async pedirPermissao() {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true })
      s.getTracks().forEach((t) => t.stop())
      return true
    } catch {
      return false
    }
  }

  ouvir(opcoes: OpcoesOuvir = {}): Promise<string> {
    const C = construtor()
    if (!C) return Promise.reject(new Error('Este navegador não reconhece voz'))
    const rec = new C()
    this.atual = rec
    rec.lang = IDIOMA
    rec.interimResults = true
    rec.continuous = false
    rec.maxAlternatives = 1

    return new Promise((resolve, reject) => {
      let final = ''
      let parcial = ''
      let erro: string | null = null
      // Para diagnosticar quando nada é reconhecido: até onde a escuta chegou.
      let audio = false
      let som = false
      let fala = false
      const timer = setTimeout(() => rec.stop(), opcoes.limiteMs ?? 15000)
      rec.onaudiostart = () => (audio = true)
      rec.onsoundstart = () => (som = true)
      rec.onspeechstart = () => (fala = true)

      rec.onresult = (e) => {
        parcial = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const r = e.results[i]
          if (r.isFinal) final += r[0].transcript
          else parcial += r[0].transcript
        }
        opcoes.aoParcial?.((final + parcial).trim())
      }
      rec.onerror = (e) => {
        erro = e.error
      }
      rec.onend = () => {
        clearTimeout(timer)
        this.atual = null
        const texto = (final || parcial).trim()
        if (texto) return resolve(texto)
        if (erro && erro !== 'no-speech' && erro !== 'aborted') return reject(new Error(traduzErro(erro)))
        if (!audio) return reject(new Error('O microfone não chegou a abrir. Confira se outro app está usando o microfone.'))
        if (!som)
          return reject(
            new ErroSemFala(
              'O microfone abriu, mas não captou som nenhum. Confira qual microfone o navegador está usando (ícone de câmera/microfone na barra de endereço) e o microfone padrão do Windows.',
            ),
          )
        if (!fala) return reject(new ErroSemFala('O microfone captou som, mas não reconheceu fala. Fale mais perto do microfone.'))
        reject(new ErroSemFala('Ouviu fala, mas não conseguiu transcrever. Tente de novo falando devagar.'))
      }
      rec.start()
    })
  }

  async pararDeOuvir() {
    this.atual?.stop()
  }

  falar(texto: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const synth = window.speechSynthesis
      synth.cancel()
      const u = new SpeechSynthesisUtterance(texto)
      u.lang = IDIOMA
      const voz = synth.getVoices().find((v) => v.lang.replace('_', '-') === IDIOMA)
      if (voz) u.voice = voz
      u.onend = () => resolve()
      u.onerror = (e) =>
        e.error === 'interrupted' || e.error === 'canceled' ? resolve() : reject(new Error(e.error))
      synth.speak(u)
    })
  }

  async pararDeFalar() {
    window.speechSynthesis?.cancel()
  }
}

function traduzErro(codigo: string) {
  switch (codigo) {
    case 'network':
      return 'Sem internet: o reconhecimento do navegador precisa de conexão'
    case 'not-allowed':
    case 'service-not-allowed':
      return 'Permissão do microfone negada'
    case 'audio-capture':
      return 'Nenhum microfone encontrado'
    default:
      return `Erro no reconhecimento: ${codigo}`
  }
}
