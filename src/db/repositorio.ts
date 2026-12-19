import { cancelarLembrete } from '../lembrete'
import { db, novoId, type Item, type SessaoConferencia, type TipoConferencia, type Viagem } from './index'

// ---------- Viagens ----------

export type DadosViagem = Pick<Viagem, 'nome' | 'destino' | 'dataIda' | 'dataVolta' | 'checkoutEm'>

export async function criarViagem(dados: DadosViagem): Promise<string> {
  const agora = Date.now()
  const id = novoId()
  await db.trips.add({ id, ...limpar(dados), criadaEm: agora, atualizadaEm: agora })
  return id
}

export async function atualizarViagem(id: string, dados: Partial<DadosViagem>) {
  await db.trips.update(id, { ...limpar(dados), atualizadaEm: Date.now() })
}

export async function apagarViagem(id: string) {
  const v = await db.trips.get(id)
  if (v) await cancelarLembrete(v)
  await db.transaction('rw', db.trips, db.items, db.checkSessions, async () => {
    await db.items.where('tripId').equals(id).delete()
    await db.checkSessions.where('tripId').equals(id).delete()
    await db.trips.delete(id)
  })
}

export function listarViagens() {
  return db.trips.orderBy('criadaEm').reverse().toArray()
}

// ---------- Itens ----------

export function listarItens(tripId: string) {
  return db.items.where('[tripId+ordem]').between([tripId, -Infinity], [tripId, Infinity]).toArray()
}

export async function adicionarItens(
  tripId: string,
  textos: string[],
  origem: Item['origem'] = 'digitado',
  textoOriginal?: string,
) {
  const limpos = textos.map((t) => t.trim()).filter(Boolean)
  if (!limpos.length) return
  await db.transaction('rw', db.items, db.trips, async () => {
    const ultimo = await db.items.where('[tripId+ordem]').between([tripId, -Infinity], [tripId, Infinity]).last()
    let ordem = (ultimo?.ordem ?? 0) + 1
    await db.items.bulkAdd(
      limpos.map((texto) => ({
        id: novoId(),
        tripId,
        texto,
        quantidade: 1,
        volta: true,
        ordem: ordem++,
        origem,
        textoOriginal,
      })),
    )
    await db.trips.update(tripId, { atualizadaEm: Date.now() })
  })
}

export async function atualizarItem(id: string, dados: Partial<Pick<Item, 'texto' | 'quantidade' | 'volta'>>) {
  await db.items.update(id, dados)
}

export async function apagarItem(id: string) {
  await db.items.delete(id)
}

/** Troca a posição do item com o vizinho de cima (-1) ou de baixo (+1). */
export async function moverItem(tripId: string, id: string, direcao: -1 | 1) {
  await db.transaction('rw', db.items, async () => {
    const itens = await listarItens(tripId)
    const i = itens.findIndex((x) => x.id === id)
    const j = i + direcao
    if (i < 0 || j < 0 || j >= itens.length) return
    await db.items.update(itens[i].id, { ordem: itens[j].ordem })
    await db.items.update(itens[j].id, { ordem: itens[i].ordem })
  })
}

// ---------- Sessões de conferência ----------

export async function ultimaSessao(tripId: string, tipo: TipoConferencia) {
  const sessoes = await db.checkSessions.where('[tripId+tipo]').equals([tripId, tipo]).sortBy('iniciadaEm')
  return sessoes.at(-1)
}

export function listarSessoes(tripId: string) {
  return db.checkSessions.where('tripId').equals(tripId).sortBy('iniciadaEm')
}

export async function criarSessao(tripId: string, tipo: TipoConferencia): Promise<SessaoConferencia> {
  const sessao: SessaoConferencia = { id: novoId(), tripId, tipo, iniciadaEm: Date.now(), respostas: [] }
  await db.checkSessions.add(sessao)
  return sessao
}

export async function salvarSessao(sessao: SessaoConferencia) {
  // Cópia simples: o IndexedDB não aceita objetos reativos do Vue.
  await db.checkSessions.put(JSON.parse(JSON.stringify(sessao)))
}

export function obterSessao(id: string) {
  return db.checkSessions.get(id)
}

/**
 * Itens perguntados em cada conferência.
 * Ida: todos os itens da viagem.
 * Volta: só os que foram respondidos "guardado" na última conferência da ida e que voltam.
 */
export async function itensDaConferencia(tripId: string, tipo: TipoConferencia): Promise<Item[]> {
  const itens = await listarItens(tripId)
  if (tipo === 'ida') return itens
  // Vale a última conferência da ida terminada; se nenhuma terminou, a última iniciada.
  const sessoesIda = (await listarSessoes(tripId)).filter((x) => x.tipo === 'ida')
  const ida = sessoesIda.filter((x) => x.terminadaEm).at(-1) ?? sessoesIda.at(-1)
  if (!ida) return []
  const guardados = new Set(ida.respostas.filter((r) => r.status === 'guardado').map((r) => r.itemId))
  return itens.filter((i) => i.volta && guardados.has(i.id))
}

function limpar<T extends object>(dados: T): T {
  const saida = { ...dados } as Record<string, unknown>
  for (const k of Object.keys(saida)) {
    if (typeof saida[k] === 'string') saida[k] = (saida[k] as string).trim()
    if (saida[k] === '') saida[k] = undefined
  }
  return saida as T
}
