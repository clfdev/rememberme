<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { RouterLink, useRoute, useRouter } from 'vue-router'
import { Capacitor } from '@capacitor/core'
import { KeepAwake } from '@capacitor-community/keep-awake'
import Topo from '../components/Topo.vue'
import type { Item, StatusResposta, TipoConferencia } from '../db'
import { useConferenciaStore } from '../stores/conferencia'
import { ehSemFala, voz } from '../voz'
import { interpretar } from '../voz/interpretar'

const props = defineProps<{ id: string; tipo: TipoConferencia }>()
const route = useRoute()
const router = useRouter()
const conf = useConferenciaStore()

const pergunta = computed(() => (props.tipo === 'ida' ? 'Você colocou na mala?' : 'Você guardou?'))
const respostaAtual = computed(() => (conf.itemAtual ? conf.respostaDe(conf.itemAtual.id)?.status : undefined))
const ROTULO: Record<StatusResposta, string> = { guardado: 'Sim', faltando: 'Não', pulado: 'Pulado' }

// ---------- Modo mãos livres ----------
// Ciclo por item: falar a pergunta, esperar a fala terminar, abrir o microfone,
// interpretar a resposta e avançar. Se não entender duas vezes, espera um toque.

const VOZ_LIGADA = 'rememberme.vozLigada'
const vozLigada = ref(localStorage.getItem(VOZ_LIGADA) !== '0')
const estado = ref<'parado' | 'falando' | 'ouvindo' | 'esperando-toque'>('parado')
const ouvido = ref('')
const podeOuvir = ref(true)
let geracao = 0

function frasePergunta(item: Item) {
  const nome = item.quantidade > 1 ? `${item.quantidade} ${item.texto}` : item.texto
  return props.tipo === 'ida' ? `Você colocou ${nome} na mala?` : `Você guardou ${nome}?`
}

function cancelarVoz() {
  geracao++
  voz.pararDeFalar()
  voz.pararDeOuvir()
  estado.value = 'parado'
}

async function ciclo() {
  const minha = ++geracao
  const vivo = () => minha === geracao && vozLigada.value
  const item = conf.itemAtual
  if (!item) return
  let naoEntendeu = 0
  let frase = frasePergunta(item)

  while (vivo()) {
    estado.value = 'falando'
    ouvido.value = ''
    await voz.falar(frase).catch(() => {})
    if (!vivo()) return
    if (!podeOuvir.value) {
      estado.value = 'esperando-toque'
      return
    }

    estado.value = 'ouvindo'
    let texto = ''
    try {
      texto = await voz.ouvir({ aoParcial: (t) => (ouvido.value = t), limiteMs: 10000 })
    } catch (e) {
      if (!ehSemFala(e)) {
        // Sem reconhecimento (por exemplo, sem internet e sem pacote offline): continua lendo, resposta por toque.
        podeOuvir.value = false
        estado.value = 'esperando-toque'
        return
      }
    }
    if (!vivo()) return
    ouvido.value = texto

    const r = interpretar(texto)
    if (r === 'guardado' || r === 'faltando' || r === 'pulado') {
      await conf.responder(r, 'voz') // muda o item; o watch abaixo começa o próximo ciclo
      return
    }
    if (r === 'repetir') {
      frase = frasePergunta(item)
      continue
    }
    if (r === 'parar') {
      estado.value = 'parado'
      await conf.encerrar()
      return
    }
    if (++naoEntendeu >= 2) {
      estado.value = 'esperando-toque'
      await voz.falar('Não entendi. Toque na resposta.').catch(() => {})
      return
    }
    frase = texto ? 'Não entendi. Responda sim, não ou pular.' : `${frasePergunta(item)} Responda sim, não ou pular.`
  }
}

function alternarVoz() {
  vozLigada.value = !vozLigada.value
  localStorage.setItem(VOZ_LIGADA, vozLigada.value ? '1' : '0')
  if (vozLigada.value) ciclo()
  else cancelarVoz()
}

function repetir() {
  cancelarVoz()
  if (!vozLigada.value) vozLigada.value = true
  ciclo()
}

async function tocar(status: StatusResposta) {
  cancelarVoz()
  await conf.responder(status, 'toque')
}

async function anterior() {
  cancelarVoz()
  await conf.voltar()
}

async function parar() {
  cancelarVoz()
  await conf.encerrar()
}

// ---------- Ciclo de vida ----------

onMounted(async () => {
  await conf.abrir(props.id, props.tipo, {
    pendentes: route.query.pendentes === '1',
    nova: route.query.nova === '1',
  })
  // Tela acesa durante a conferência: as mãos estão ocupadas arrumando a mala.
  if (Capacitor.isNativePlatform()) KeepAwake.keepAwake().catch(() => {})
  podeOuvir.value = (await voz.podeOuvir()) && (await voz.pedirPermissao())
  if (vozLigada.value && conf.itemAtual) ciclo()
})

onBeforeUnmount(() => {
  cancelarVoz()
  if (Capacitor.isNativePlatform()) KeepAwake.allowSleep().catch(() => {})
})

// Item novo (resposta por voz ou toque): começa o ciclo do próximo.
watch(
  () => conf.itemAtual?.id,
  (id, antes) => {
    if (id && id !== antes && vozLigada.value && !conf.carregando) ciclo()
  },
)

// Quando a última resposta é dada, vai para o resumo.
watch(
  () => conf.terminada,
  (fim) => {
    if (fim && conf.sessao && conf.fila.length) {
      cancelarVoz()
      router.replace(`/viagens/${props.id}/resumo/${conf.sessao.id}`)
    }
  },
)

const textoEstado = computed(() => {
  if (!vozLigada.value) return 'Voz desligada: responda tocando.'
  switch (estado.value) {
    case 'falando':
      return '🔊 Perguntando…'
    case 'ouvindo':
      return ouvido.value ? `🎤 “${ouvido.value}”` : '🎤 Ouvindo… diga sim, não, pular, repetir ou parar'
    case 'esperando-toque':
      return podeOuvir.value ? 'Toque na resposta, ou em Repetir.' : 'Sem reconhecimento de voz agora: responda tocando.'
    default:
      return ''
  }
})
</script>

<template>
  <div class="tela fixed inset-0 flex flex-col bg-slate-50">
    <Topo
      :titulo="tipo === 'ida' ? 'Conferir na ida' : 'Conferir na volta'"
      :subtitulo="conf.somentePendentes ? 'Só os pendentes' : undefined"
      :voltar-para="`/viagens/${id}`"
    >
      <button class="rounded-full px-3 py-1 text-sm text-teal-100 active:bg-teal-700" @click="alternarVoz">
        {{ vozLigada ? '🔊 Voz ligada' : '🔇 Voz desligada' }}
      </button>
    </Topo>

    <main class="mx-auto flex w-full max-w-md flex-1 flex-col overflow-y-auto p-4">
      <p v-if="conf.carregando" class="mt-10 text-center text-slate-500">Carregando…</p>

      <div v-else-if="!conf.fila.length" class="mt-10 flex flex-col gap-4 text-center">
        <p v-if="tipo === 'volta'" class="text-lg">
          Nenhum item para conferir na volta. A volta pergunta só o que foi respondido “sim” na ida e que volta pra casa.
        </p>
        <p v-else class="text-lg">A lista está vazia.</p>
        <RouterLink :to="`/viagens/${id}`" class="text-teal-700 underline">Voltar para a lista</RouterLink>
      </div>

      <template v-else-if="conf.itemAtual">
        <p class="text-center text-sm font-medium text-slate-500">{{ conf.posicao + 1 }} de {{ conf.fila.length }}</p>
        <div class="mt-1 h-2 overflow-hidden rounded-full bg-slate-200">
          <div
            class="h-full rounded-full transition-all"
            :class="tipo === 'ida' ? 'bg-teal-600' : 'bg-indigo-600'"
            :style="{ width: `${((conf.posicao + 1) / conf.fila.length) * 100}%` }"
          />
        </div>

        <section class="flex flex-1 flex-col items-center justify-center gap-3 py-6 text-center">
          <p class="text-xl text-slate-600">{{ pergunta }}</p>
          <p class="text-5xl leading-tight font-bold break-words">{{ conf.itemAtual.texto }}</p>
          <p v-if="conf.itemAtual.quantidade > 1" class="text-2xl font-semibold text-teal-700">
            {{ conf.itemAtual.quantidade }} unidades
          </p>
          <p v-if="respostaAtual" class="text-sm text-slate-500">Resposta anterior: {{ ROTULO[respostaAtual] }}</p>
          <p
            v-if="textoEstado"
            class="mt-2 min-h-12 rounded-lg px-3 py-2 text-lg"
            :class="estado === 'ouvindo' ? 'animate-pulse bg-indigo-50 text-indigo-900' : 'text-slate-600'"
          >
            {{ textoEstado }}
          </p>
        </section>
      </template>
    </main>

    <footer v-if="!conf.carregando && conf.itemAtual" class="rodape mx-auto w-full max-w-md px-4">
      <div class="grid grid-cols-2 gap-3">
        <button class="botao bg-green-600" @click="tocar('guardado')">Sim</button>
        <button class="botao bg-red-600" @click="tocar('faltando')">Não</button>
        <button class="botao bg-slate-500 py-4! text-xl!" @click="tocar('pulado')">Pular</button>
        <button class="botao bg-indigo-600 py-4! text-xl!" @click="repetir">Repetir</button>
      </div>
      <div class="mt-2 flex justify-between text-sm">
        <button class="rounded px-3 py-2 text-slate-600 disabled:opacity-30" :disabled="conf.posicao <= 0" @click="anterior">
          ‹ Anterior
        </button>
        <button class="rounded px-3 py-2 text-slate-600" @click="parar">Parar e ver resumo</button>
      </div>
    </footer>
  </div>
</template>

<style scoped>
@reference "../style.css";
.botao {
  @apply rounded-2xl py-7 text-3xl font-bold text-white shadow active:scale-95;
}
/* Mantém os botões acima da barra de navegação do Android. */
.rodape {
  padding-bottom: calc(0.5rem + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)));
}
</style>
