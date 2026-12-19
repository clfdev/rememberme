import Dexie, { type EntityTable } from 'dexie'

export interface Viagem {
  id: string
  nome: string
  destino?: string
  dataIda?: string // AAAA-MM-DD
  dataVolta?: string // AAAA-MM-DD
  checkoutEm?: string // AAAA-MM-DDTHH:mm (horário local do check-out da volta)
  lembreteId?: number // id da notificação agendada (etapa 5)
  criadaEm: number
  atualizadaEm: number
}

export interface Item {
  id: string
  tripId: string
  texto: string
  quantidade: number
  volta: boolean // false = item consumido na viagem, não é perguntado na volta
  ordem: number
  origem: 'voz' | 'digitado'
  textoOriginal?: string
}

export type TipoConferencia = 'ida' | 'volta'
export type StatusResposta = 'guardado' | 'faltando' | 'pulado'

export interface Resposta {
  itemId: string
  status: StatusResposta
  respondidoEm: number
  via: 'voz' | 'toque'
}

export interface SessaoConferencia {
  id: string
  tripId: string
  tipo: TipoConferencia
  iniciadaEm: number
  terminadaEm?: number
  itemAtualId?: string
  respostas: Resposta[]
}

/** Banco local (IndexedDB). No APK fica nos dados do app; no navegador, no próprio navegador. */
export const db = new Dexie('rememberme') as Dexie & {
  trips: EntityTable<Viagem, 'id'>
  items: EntityTable<Item, 'id'>
  checkSessions: EntityTable<SessaoConferencia, 'id'>
}

db.version(1).stores({
  trips: 'id, criadaEm',
  items: 'id, tripId, [tripId+ordem]',
  checkSessions: 'id, tripId, [tripId+tipo], iniciadaEm',
})

export function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID()
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}
