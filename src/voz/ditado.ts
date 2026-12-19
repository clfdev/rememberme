/**
 * Transforma o que foi ditado em itens da lista.
 * Cada escuta curta (separada por uma pausa) chega aqui como um trecho.
 * Dentro do trecho, separa por vírgula, "vírgula" falada, ponto e vírgula e " e ".
 */

export type ResultadoDitado =
  | { tipo: 'itens'; itens: string[] }
  | { tipo: 'apagarUltimo' }
  | { tipo: 'parar' }
  | { tipo: 'vazio' }

const normalizar = (t: string) =>
  t
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()

const APAGAR = /^(apaga|apagar|remove|remover|tira|tirar|desfaz|desfazer)( (o|a))? (ultimo|ultima)( item)?$/
const PARAR = /^(pronto|terminei|acabou|chega|parar|para|fim|so isso|e so isso)$/

// Palavras soltas no começo que não fazem parte do item ("levar um carregador").
const INICIO_DESCARTAVEL = /^(e|tambem|mais|levar|leva|botar|bota|colocar|coloca|o|a|os|as|um|uma)\s+/i

export function interpretarDitado(fala: string): ResultadoDitado {
  const n = normalizar(fala)
  if (!n) return { tipo: 'vazio' }
  if (APAGAR.test(n)) return { tipo: 'apagarUltimo' }
  if (PARAR.test(n)) return { tipo: 'parar' }

  const itens = fala
    .replace(/\s*\bv[ií]rgula\b\s*/gi, ',')
    .split(/[,;\n]+|\s+e\s+|\.\s+/i)
    .map((t) => limparItem(t))
    .filter((t) => t.length > 0)
  return itens.length ? { tipo: 'itens', itens } : { tipo: 'vazio' }
}

function limparItem(t: string) {
  let s = t.trim().replace(/[.!?]+$/, '')
  // Remove "levar", "um", "o"... repetidamente do começo, sem apagar o item inteiro.
  for (let k = 0; k < 3; k++) {
    const r = s.replace(INICIO_DESCARTAVEL, '')
    if (r === s || !r.trim()) break
    s = r
  }
  s = s.trim()
  return s ? s[0].toLocaleUpperCase('pt-BR') + s.slice(1) : ''
}
