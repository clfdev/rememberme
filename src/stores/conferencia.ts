import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Item, Resposta, SessaoConferencia, StatusResposta, TipoConferencia } from '../db'
import {
  criarSessao,
  itensDaConferencia,
  obterSessao,
  salvarSessao,
  ultimaSessao,
} from '../db/repositorio'

/**
 * Estado da conferência em andamento (ida ou volta).
 * Cada resposta é gravada na hora, então dá para fechar o app e retomar no mesmo item.
 */
export const useConferenciaStore = defineStore('conferencia', () => {
  const sessao = ref<SessaoConferencia | null>(null)
  const itens = ref<Item[]>([])
  /** Quando true, percorre só os itens que ficaram como faltando ou pulado. */
  const somentePendentes = ref(false)
  const carregando = ref(false)
  /** Ids da rodada, fixados ao abrir (no modo pendentes a fila não muda enquanto se responde). */
  const filaIds = ref<string[]>([])

  const respostaDe = (itemId: string): Resposta | undefined =>
    sessao.value?.respostas.find((r) => r.itemId === itemId)

  /** Itens que esta rodada percorre, na ordem da lista. */
  const fila = computed(() => {
    const ids = new Set(filaIds.value)
    return itens.value.filter((i) => ids.has(i.id))
  })

  const itemAtual = computed(() => itens.value.find((i) => i.id === sessao.value?.itemAtualId) ?? null)
  const posicao = computed(() => (itemAtual.value ? fila.value.findIndex((i) => i.id === itemAtual.value!.id) : -1))
  const terminada = computed(() => !!sessao.value?.terminadaEm)

  const contagem = computed(() => {
    const c = { guardado: 0, faltando: 0, pulado: 0, semResposta: 0 }
    for (const i of itens.value) {
      const r = respostaDe(i.id)
      if (r) c[r.status]++
      else c.semResposta++
    }
    return c
  })

  /**
   * Abre a conferência: retoma a sessão não terminada desse tipo ou cria uma nova.
   * Com `pendentes`, reabre a última sessão para conferir só o que faltou.
   */
  async function abrir(tripId: string, tipo: TipoConferencia, opcoes: { pendentes?: boolean; nova?: boolean } = {}) {
    carregando.value = true
    try {
      itens.value = await itensDaConferencia(tripId, tipo)
      let s = await ultimaSessao(tripId, tipo)
      somentePendentes.value = !!opcoes.pendentes && !!s

      if (opcoes.pendentes && s) {
        s.terminadaEm = undefined
        s.itemAtualId = undefined
      } else if (!s || s.terminadaEm || opcoes.nova) {
        s = await criarSessao(tripId, tipo)
      }
      // Remove respostas de itens que saíram da lista depois.
      const ids = new Set(itens.value.map((i) => i.id))
      s.respostas = s.respostas.filter((r) => ids.has(r.itemId))
      sessao.value = s
      filaIds.value = (
        somentePendentes.value ? itens.value.filter((i) => respostaDe(i.id)?.status !== 'guardado') : itens.value
      ).map((i) => i.id)

      if (!fila.value.some((i) => i.id === s!.itemAtualId)) {
        const primeiro = somentePendentes.value ? undefined : fila.value.find((i) => !respostaDe(i.id))
        s.itemAtualId = (primeiro ?? fila.value[0])?.id
      }
      if (!fila.value.length) s.terminadaEm = Date.now()
      await salvarSessao(s)
    } finally {
      carregando.value = false
    }
  }

  async function abrirPorId(sessaoId: string) {
    const s = await obterSessao(sessaoId)
    if (!s) return
    sessao.value = s
    somentePendentes.value = false
    itens.value = await itensDaConferencia(s.tripId, s.tipo)
    filaIds.value = itens.value.map((i) => i.id)
  }

  async function responder(status: StatusResposta, via: Resposta['via'] = 'toque') {
    const s = sessao.value
    const item = itemAtual.value
    if (!s || !item) return
    s.respostas = s.respostas.filter((r) => r.itemId !== item.id)
    s.respostas.push({ itemId: item.id, status, respondidoEm: Date.now(), via })
    await avancar()
  }

  async function avancar() {
    const s = sessao.value
    if (!s) return
    const prox = fila.value[posicao.value + 1]
    if (prox) s.itemAtualId = prox.id
    else {
      s.itemAtualId = undefined
      s.terminadaEm = Date.now()
    }
    await salvarSessao(s)
  }

  async function voltar() {
    const s = sessao.value
    if (!s || posicao.value <= 0) return
    s.itemAtualId = fila.value[posicao.value - 1].id
    await salvarSessao(s)
  }

  async function encerrar() {
    const s = sessao.value
    if (!s) return
    s.terminadaEm = Date.now()
    s.itemAtualId = undefined
    await salvarSessao(s)
  }

  return {
    sessao,
    itens,
    fila,
    itemAtual,
    posicao,
    terminada,
    contagem,
    carregando,
    somentePendentes,
    respostaDe,
    abrir,
    abrirPorId,
    responder,
    voltar,
    encerrar,
  }
})
