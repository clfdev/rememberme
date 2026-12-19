<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { ehSemFala, voz } from '../voz'
import { interpretarDitado } from '../voz/ditado'
import { adicionarItens } from '../db/repositorio'

const props = defineProps<{ tripId: string }>()

interface Rascunho {
  texto: string
  original: string
}

const ditando = ref(false)
const parcial = ref('')
const rascunho = ref<Rascunho[]>([])
const aviso = ref('')
let continuar = false
let rodada = 0

/**
 * Escuta em ciclos curtos: cada pausa encerra um trecho, que vira um ou mais itens.
 * Para quando a pessoa toca em parar, diz "pronto" ou fica em silêncio duas vezes seguidas.
 */
async function iniciar() {
  aviso.value = ''
  if (!(await voz.podeOuvir())) {
    aviso.value = 'Este aparelho ou navegador não reconhece voz. Digite os itens no campo acima.'
    return
  }
  if (!(await voz.pedirPermissao())) {
    aviso.value = 'Sem permissão do microfone. Libere o microfone para o RememberMe nas configurações, ou digite os itens.'
    return
  }
  ditando.value = true
  continuar = true
  const minha = ++rodada
  let silencios = 0

  while (continuar && minha === rodada) {
    parcial.value = ''
    // Pequena pausa para o Android liberar o reconhecedor antes de reabrir.
    await new Promise((r) => setTimeout(r, 250))
    if (!continuar || minha !== rodada) break
    let fala = ''
    try {
      fala = await voz.ouvir({ aoParcial: (t) => (parcial.value = t), limiteMs: 30000 })
    } catch (e) {
      if (!ehSemFala(e)) {
        aviso.value = e instanceof Error ? e.message : String(e)
        break
      }
    }
    parcial.value = ''
    const r = interpretarDitado(fala)
    if (minha !== rodada) break
    if (r.tipo === 'vazio') {
      if (++silencios >= 2) break
      continue
    }
    silencios = 0
    if (r.tipo === 'parar') break
    if (r.tipo === 'apagarUltimo') rascunho.value.pop()
    if (r.tipo === 'itens') rascunho.value.push(...r.itens.map((texto) => ({ texto, original: fala })))
  }
  if (minha === rodada) {
    continuar = false
    ditando.value = false
  }
}

function parar() {
  continuar = false
  ditando.value = false
  voz.pararDeOuvir()
}

async function salvar() {
  // Salva um a um para guardar a transcrição original de cada item.
  for (const r of rascunho.value) {
    if (r.texto.trim()) await adicionarItens(props.tripId, [r.texto], 'voz', r.original)
  }
  rascunho.value = []
}

onBeforeUnmount(parar)
</script>

<template>
  <section class="flex flex-col gap-3">
    <button
      class="flex items-center justify-center gap-3 rounded-2xl py-4 text-xl font-bold text-white shadow active:scale-95"
      :class="ditando ? 'animate-pulse bg-red-600' : 'bg-indigo-700'"
      @click="ditando ? parar() : iniciar()"
    >
      <span class="text-2xl">🎤</span>
      {{ ditando ? 'Ouvindo… toque para parar' : 'Ditar itens' }}
    </button>

    <p v-if="ditando" class="min-h-12 rounded-lg bg-indigo-50 p-3 text-lg text-indigo-900">
      {{ parcial || 'Fale os itens com pausas: “carregador”… “passaporte e óculos de sol”… Diga “apagar o último” para desfazer e “pronto” para terminar.' }}
    </p>
    <p v-if="aviso" class="rounded-lg bg-amber-50 p-3 text-amber-900">{{ aviso }}</p>

    <div v-if="rascunho.length" class="rounded-xl border-2 border-dashed border-indigo-300 bg-white p-3">
      <p class="mb-2 text-sm font-medium text-indigo-800">
        Confira antes de salvar ({{ rascunho.length }}). Toque no texto para corrigir.
      </p>
      <ul class="flex flex-col gap-2">
        <li v-for="(r, i) in rascunho" :key="i" class="flex items-center gap-2">
          <input v-model="r.texto" class="min-w-0 flex-1 rounded border border-slate-300 p-2 text-lg" />
          <button class="h-10 w-10 shrink-0 rounded-lg bg-slate-100 text-red-700" aria-label="Remover" @click="rascunho.splice(i, 1)">
            ✕
          </button>
        </li>
      </ul>
      <div class="mt-3 grid grid-cols-3 gap-2">
        <button class="rounded-lg bg-slate-200 py-3" @click="rascunho = []">Descartar</button>
        <button class="col-span-2 rounded-lg bg-indigo-700 py-3 font-bold text-white active:scale-95" @click="salvar">
          Salvar {{ rascunho.length }} {{ rascunho.length === 1 ? 'item' : 'itens' }}
        </button>
      </div>
    </div>
  </section>
</template>
