/** Formata AAAA-MM-DD como "12/01". */
export function dataCurta(iso?: string) {
  if (!iso) return ''
  const [, m, d] = iso.slice(0, 10).split('-')
  return `${d}/${m}`
}

/** Formata AAAA-MM-DDTHH:mm como "12/01 às 11:00". */
export function dataHora(iso?: string) {
  if (!iso) return ''
  return `${dataCurta(iso)} às ${iso.slice(11, 16)}`
}

export function periodo(ida?: string, volta?: string) {
  if (ida && volta) return `${dataCurta(ida)} a ${dataCurta(volta)}`
  if (ida) return `ida ${dataCurta(ida)}`
  if (volta) return `volta ${dataCurta(volta)}`
  return ''
}

/**
 * Separa um texto em itens por vírgula, ponto e vírgula ou quebra de linha.
 * Com `porE`, também separa em " e " (usado na fala, etapa 3).
 */
export function separarItens(texto: string, porE = false): string[] {
  return texto
    .split(porE ? /[,;\n]+|\s+e\s+/i : /[,;\n]+/)
    .map((t) => t.trim().replace(/\.$/, ''))
    .filter(Boolean)
}
