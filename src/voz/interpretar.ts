/**
 * Interpreta a resposta falada na conferência comparando com listas de palavras.
 * Sem IA: basta para o MVP. Usado na etapa 4, mas já dá para testar na etapa 1.
 */
export type Resposta = 'guardado' | 'faltando' | 'pulado' | 'repetir' | 'parar' | 'desconhecido'

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

// A ordem importa: "nao achei" precisa ser testado antes de "achei".
const REGRAS: [Resposta, string[]][] = [
  ['faltando', ['nao achei', 'nao guardei', 'nao coloquei', 'nao', 'falta', 'faltando', 'esqueci']],
  ['repetir', ['repete', 'repetir', 'de novo', 'como', 'o que']],
  ['parar', ['para', 'parar', 'chega', 'encerrar', 'terminar', 'sair']],
  ['pulado', ['pula', 'pular', 'depois', 'proximo']],
  ['guardado', ['sim', 'guardei', 'coloquei', 'achei', 'ta aqui', 'esta aqui', 'peguei', 'ok', 'certo', 'isso', 'yes']],
]

export function interpretar(texto: string): Resposta {
  const t = ` ${normalizar(texto)} `
  if (!t.trim()) return 'desconhecido'
  for (const [resposta, palavras] of REGRAS) {
    if (palavras.some((p) => t.includes(` ${p} `))) return resposta
  }
  return 'desconhecido'
}
