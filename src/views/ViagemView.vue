<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import Topo from '../components/Topo.vue'
import DitarItens from '../components/DitarItens.vue'
import { useLive } from '../composables/useLive'
import { db, type Item, type SessaoConferencia, type Viagem } from '../db'
import {
  adicionarItens,
  apagarItem,
  apagarViagem,
  atualizarItem,
  listarItens,
  listarSessoes,
  moverItem,
} from '../db/repositorio'
import { dataHora, periodo, separarItens } from '../util/formato'

const props = defineProps<{ id: string }>()
const router = useRouter()
const route = useRoute()
const aviso = ref(typeof route.query.aviso === 'string' ? route.query.aviso : '')

const viagem = useLive<Viagem | undefined>(() => db.trips.get(props.id), undefined, () => props.id)
const itens = useLive<Item[]>(() => listarItens(props.id), [], () => props.id)
const sessoes = useLive<SessaoConferencia[]>(() => listarSessoes(props.id), [], () => props.id)

const ultimaIda = computed(() => sessoes.value.filter((s) => s.tipo === 'ida').at(-1))
const ultimaVolta = computed(() => sessoes.value.filter((s) => s.tipo === 'volta').at(-1))

const novoTexto = ref('')
const campoNovo = ref<HTMLInputElement | null>(null)
const editandoId = ref<string | null>(null)
const textoEdicao = ref('')
const confirmarApagar = ref(false)

async function adicionar() {
  const textos = separarItens(novoTexto.value)
  if (!textos.length) return
  await adicionarItens(props.id, textos)
  novoTexto.value = ''
  campoNovo.value?.focus()
}

async function editar(item: Item) {
  editandoId.value = item.id
  textoEdicao.value = item.texto
  await nextTick()
  ;(document.getElementById(`edit-${item.id}`) as HTMLInputElement | null)?.focus()
}

async function salvarEdicao(item: Item) {
  const texto = textoEdicao.value.trim()
  if (texto && texto !== item.texto) await atualizarItem(item.id, { texto })
  editandoId.value = null
}

async function mudarQuantidade(item: Item, delta: number) {
  await atualizarItem(item.id, { quantidade: Math.max(1, item.quantidade + delta) })
}

async function apagarTudo() {
  await apagarViagem(props.id)
  router.replace('/')
}

const resumoSessao = (s?: SessaoConferencia) => {
  if (!s) return ''
  const g = s.respostas.filter((r) => r.status === 'guardado').length
  const pend = s.respostas.length - g
  const estado = s.terminadaEm ? 'terminada' : 'em andamento'
  return `${estado} · ${g} guardados${pend ? ` · ${pend} pendentes` : ''}`
}
</script>

<template>
  <Topo
    :titulo="viagem?.nome ?? 'Viagem'"
    :subtitulo="[viagem?.destino, periodo(viagem?.dataIda, viagem?.dataVolta)].filter(Boolean).join(' · ')"
    voltar-para="/"
  >
    <RouterLink :to="`/viagens/${id}/editar`" class="rounded-full px-3 py-1 text-sm text-teal-100 active:bg-teal-700">
      Editar
    </RouterLink>
  </Topo>

  <main class="mx-auto flex max-w-md flex-col gap-4 p-4">
    <!-- Conferências -->
    <section class="grid grid-cols-2 gap-3">
      <RouterLink
        :to="`/viagens/${id}/conferir/ida`"
        class="rounded-2xl bg-teal-700 p-4 text-center text-white shadow active:scale-95"
        :class="{ 'pointer-events-none opacity-40': !itens.length }"
      >
        <span class="block text-lg font-bold">Conferir na ida</span>
        <span class="block text-xs text-teal-100">{{ resumoSessao(ultimaIda) || 'antes de sair' }}</span>
      </RouterLink>
      <RouterLink
        :to="`/viagens/${id}/conferir/volta`"
        class="rounded-2xl bg-indigo-700 p-4 text-center text-white shadow active:scale-95"
        :class="{ 'pointer-events-none opacity-40': !ultimaIda }"
      >
        <span class="block text-lg font-bold">Conferir na volta</span>
        <span class="block text-xs text-indigo-100">
          {{ resumoSessao(ultimaVolta) || (ultimaIda ? 'antes do check-out' : 'confira a ida primeiro') }}
        </span>
      </RouterLink>
    </section>
    <p v-if="viagem?.checkoutEm" class="-mt-2 text-center text-sm text-slate-500">
      Check-out: {{ dataHora(viagem.checkoutEm) }}{{ viagem.lembreteId ? ' · 🔔 lembrete 1 h antes' : '' }}
    </p>
    <p v-if="aviso" class="rounded-lg bg-amber-50 p-3 text-sm text-amber-900" @click="aviso = ''">{{ aviso }}</p>
    <div class="-mt-2 flex justify-center gap-4 text-sm">
      <RouterLink v-if="ultimaIda" :to="`/viagens/${id}/resumo/${ultimaIda.id}`" class="text-teal-700 underline">
        Resumo da ida
      </RouterLink>
      <RouterLink v-if="ultimaVolta" :to="`/viagens/${id}/resumo/${ultimaVolta.id}`" class="text-indigo-700 underline">
        Resumo da volta
      </RouterLink>
    </div>

    <!-- Ditar -->
    <DitarItens :trip-id="id" />

    <!-- Digitar -->
    <form class="flex gap-2" @submit.prevent="adicionar">
      <input
        ref="campoNovo"
        v-model="novoTexto"
        class="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white p-3 text-lg"
        placeholder="Adicionar: carregador, passaporte…"
        enterkeyhint="done"
      />
      <button class="rounded-lg bg-teal-700 px-5 text-2xl font-bold text-white active:scale-95" aria-label="Adicionar">
        +
      </button>
    </form>
    <p class="-mt-2 text-xs text-slate-500">Ou digite, separando vários itens com vírgula.</p>

    <!-- Lista -->
    <p v-if="!itens.length" class="py-6 text-center text-slate-500">A lista está vazia.</p>
    <ul class="flex flex-col gap-2">
      <li v-for="(item, i) in itens" :key="item.id" class="rounded-xl bg-white p-3 shadow-sm">
        <div class="flex items-center gap-2">
          <input
            v-if="editandoId === item.id"
            :id="`edit-${item.id}`"
            v-model="textoEdicao"
            class="min-w-0 flex-1 rounded border border-teal-500 p-2 text-lg"
            enterkeyhint="done"
            @keydown.enter="salvarEdicao(item)"
            @blur="salvarEdicao(item)"
          />
          <button v-else class="min-w-0 flex-1 text-left text-lg" @click="editar(item)">
            {{ item.texto }}
            <span v-if="item.quantidade > 1" class="font-semibold text-teal-700">×{{ item.quantidade }}</span>
          </button>
          <button class="botao-mini" :disabled="i === 0" aria-label="Subir" @click="moverItem(id, item.id, -1)">↑</button>
          <button class="botao-mini" :disabled="i === itens.length - 1" aria-label="Descer" @click="moverItem(id, item.id, 1)">↓</button>
        </div>
        <div class="mt-2 flex items-center gap-2 text-sm">
          <button class="botao-mini" aria-label="Menos um" @click="mudarQuantidade(item, -1)">−</button>
          <span class="w-6 text-center">{{ item.quantidade }}</span>
          <button class="botao-mini" aria-label="Mais um" @click="mudarQuantidade(item, 1)">+</button>
          <label class="ml-2 flex flex-1 items-center gap-2">
            <input
              type="checkbox"
              class="h-5 w-5 accent-teal-700"
              :checked="!item.volta"
              @change="atualizarItem(item.id, { volta: !item.volta })"
            />
            não volta
          </label>
          <button class="rounded px-2 py-1 text-red-700 active:bg-red-50" @click="apagarItem(item.id)">Apagar</button>
        </div>
      </li>
    </ul>

    <!-- Apagar viagem -->
    <div class="mt-6 border-t border-slate-200 pt-4 text-center">
      <button v-if="!confirmarApagar" class="text-sm text-red-700 underline" @click="confirmarApagar = true">
        Apagar esta viagem
      </button>
      <div v-else class="flex flex-col gap-2">
        <p class="text-sm">Apagar a viagem, a lista e as conferências? Não dá para desfazer.</p>
        <div class="flex justify-center gap-3">
          <button class="rounded-lg bg-slate-200 px-4 py-2" @click="confirmarApagar = false">Cancelar</button>
          <button class="rounded-lg bg-red-700 px-4 py-2 text-white" @click="apagarTudo">Apagar</button>
        </div>
      </div>
    </div>
  </main>
</template>

<style scoped>
@reference "../style.css";
.botao-mini {
  @apply h-9 w-9 shrink-0 rounded-lg bg-slate-100 text-lg active:bg-slate-200 disabled:opacity-30;
}
</style>
