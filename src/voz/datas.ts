/**
 * Entende datas e horários falados em português.
 * Ex.: "30 de dezembro", "dia 2 de janeiro", "amanhã", "próxima sexta", "2/1",
 *      "11 horas", "11 e meia", "meio-dia", "às 14:30", "duas da tarde".
 */

const MESES = ['janeiro', 'fevereiro', 'marco', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']
const DIAS_SEMANA = ['domingo', 'segunda', 'terca', 'quarta', 'quinta', 'sexta', 'sabado']
const NUMEROS: Record<string, number> = {
  zero: 0, um: 1, uma: 1, primeiro: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7,
  oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15,
  dezesseis: 16, dezessete: 17, dezoito: 18, dezenove: 19, vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50,
}

const normalizar = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9:/\s-]/g, ' ').replace(/\bmeio-dia\b/g, 'meio dia').replace(/\bmeia-noite\b/g, 'meia noite').replace(/\s+/g, ' ').trim()

/** Troca números por extenso ("vinte e cinco") por dígitos ("25"). */
function numerosPorExtenso(t: string) {
  return t.replace(/\b(vinte|trinta|quarenta|cinquenta)( e (um|uma|dois|duas|tres|quatro|cinco|seis|sete|oito|nove))?\b|\b(zero|uma?|primeiro|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|treze|catorze|quatorze|quinze|dezesseis|dezessete|dezoito|dezenove)\b/g, (_m, dezena, _x, unidade, simples) =>
    String(dezena ? NUMEROS[dezena] + (unidade ? NUMEROS[unidade] : 0) : NUMEROS[simples]),
  )
}

const doisDigitos = (n: number) => String(n).padStart(2, '0')
const iso = (d: Date) => `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`

function valida(ano: number, mes: number, dia: number) {
  const d = new Date(ano, mes - 1, dia)
  return d.getMonth() === mes - 1 && d.getDate() === dia ? d : null
}

/**
 * Devolve a data como AAAA-MM-DD, ou null se não entendeu.
 * Sem ano falado, usa a próxima ocorrência a partir de `aPartirDe` (AAAA-MM-DD, padrão hoje).
 */
export function interpretarData(fala: string, aPartirDe?: string): string | null {
  const t = numerosPorExtenso(normalizar(fala))
  const base = aPartirDe ? new Date(`${aPartirDe}T00:00:00`) : new Date()
  base.setHours(0, 0, 0, 0)

  if (/\bhoje\b/.test(t)) return iso(new Date())
  if (/\bdepois de amanha\b/.test(t)) return iso(new Date(Date.now() + 2 * 864e5))
  if (/\bamanha\b/.test(t)) return iso(new Date(Date.now() + 864e5))

  const semana = DIAS_SEMANA.findIndex((d) => new RegExp(`\\b${d}\\b`).test(t))
  if (semana >= 0 && !/\bde\s+[a-z]/.test(t.replace(/\b(segunda|terca|quarta|quinta|sexta)( feira)?\b/, ''))) {
    const d = new Date(base)
    do d.setDate(d.getDate() + 1)
    while (d.getDay() !== semana)
    return iso(d)
  }

  let dia: number | undefined, mes: number | undefined, ano: number | undefined
  const barra = t.match(/\b(\d{1,2})\s*[/-]\s*(\d{1,2})(?:\s*[/-]\s*(\d{2,4}))?\b/)
  if (barra) {
    dia = +barra[1]
    mes = +barra[2]
    if (barra[3]) ano = +barra[3] < 100 ? 2000 + +barra[3] : +barra[3]
  } else {
    const m = t.match(/\b(\d{1,2})\s+de\s+([a-z]+)(?:\s+de\s+(\d{4}))?/)
    const idx = m ? MESES.indexOf(m[2]) : -1
    if (m && idx >= 0) {
      dia = +m[1]
      mes = idx + 1
      if (m[3]) ano = +m[3]
    } else {
      const soDia = t.match(/\bdia\s+(\d{1,2})\b/)
      if (soDia) dia = +soDia[1]
    }
  }
  if (!dia) return null

  if (!mes) {
    // Só o dia: este mês, ou o próximo se o dia já passou.
    let d = valida(base.getFullYear(), base.getMonth() + 1, dia)
    if (!d || d < base) {
      const prox = new Date(base.getFullYear(), base.getMonth() + 1, 1)
      d = valida(prox.getFullYear(), prox.getMonth() + 1, dia)
    }
    return d ? iso(d) : null
  }
  if (ano) {
    const d = valida(ano, mes, dia)
    return d ? iso(d) : null
  }
  let d = valida(base.getFullYear(), mes, dia)
  if (d && d < base) d = valida(base.getFullYear() + 1, mes, dia)
  return d ? iso(d) : null
}

/** Devolve o horário como HH:mm, ou null se não entendeu. */
export function interpretarHora(fala: string): string | null {
  const t = numerosPorExtenso(normalizar(fala)).replace(/\bmeio dia\b|\bmeio-dia\b/, '12 horas').replace(/\bmeia noite\b|\bmeia-noite\b/, '0 horas')

  let h: number | undefined
  let min = 0
  const dois = t.match(/\b(\d{1,2})\s*(?::|h)\s*(\d{2})\b/)
  if (dois) {
    h = +dois[1]
    min = +dois[2]
  } else {
    const m = t.match(/\b(?:as|a|ao)?\s*(\d{1,2})(?:\s*(?:horas?|h))?(?:\s+e\s+(meia|\d{1,2})(?:\s*minutos?)?)?\b/)
    if (m && (/(horas?|h)\b|\bas\b|\bda (manha|tarde|noite)\b|\be meia\b|meio/.test(t) || !/\bde\b/.test(t))) {
      h = +m[1]
      if (m[2]) min = m[2] === 'meia' ? 30 : +m[2]
    }
  }
  if (h === undefined) return null
  if (/\bda (tarde|noite)\b/.test(t) && h < 12) h += 12
  if (h > 23 || min > 59) return null
  return `${doisDigitos(h)}:${doisDigitos(min)}`
}

/** "2 de janeiro às 11 horas" → "AAAA-01-02T11:00". Hora sem data usa `dataPadrao`. */
export function interpretarDataHora(fala: string, aPartirDe?: string, dataPadrao?: string): string | null {
  const n = normalizar(fala)
  // Separa a parte da hora (depois de "as" / "ao meio-dia"), se houver.
  const corte = n.search(/\b(as|a partir das|ao meio dia|meio dia|ao meia noite|meia noite)\b/)
  const parteData = corte > 0 ? n.slice(0, corte) : n
  const parteHora = corte >= 0 ? n.slice(corte) : n
  const data = interpretarData(parteData, aPartirDe) ?? dataPadrao ?? null
  const hora = interpretarHora(parteHora)
  if (!data || !hora) return null
  return `${data}T${hora}`
}
