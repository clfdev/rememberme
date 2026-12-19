export type ModoVoz = 'nativo' | 'web' | 'toque'

export interface OpcoesOuvir {
  /** Chamado a cada trecho reconhecido enquanto a pessoa fala. */
  aoParcial?: (texto: string) => void
  /** Tempo máximo de escuta, em ms. Padrão 15 s. */
  limiteMs?: number
}

export interface MotorVoz {
  readonly modo: ModoVoz
  podeOuvir(): Promise<boolean>
  podeFalar(): Promise<boolean>
  /** Pede a permissão do microfone. Retorna true se concedida. */
  pedirPermissao(): Promise<boolean>
  /** Escuta uma fala curta e devolve o texto final ('' se nada foi ouvido). */
  ouvir(opcoes?: OpcoesOuvir): Promise<string>
  pararDeOuvir(): Promise<void>
  /** Fala o texto e só resolve quando a fala termina. */
  falar(texto: string): Promise<void>
  pararDeFalar(): Promise<void>
}

export const IDIOMA = 'pt-BR'

/** A escuta terminou sem fala reconhecida (silêncio). Não é uma falha do microfone. */
export class ErroSemFala extends Error {
  readonly semFala = true
}

export const ehSemFala = (e: unknown) => !!(e && typeof e === 'object' && 'semFala' in e)
