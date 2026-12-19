<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import Topo from '../components/Topo.vue'
import BotaoMic from '../components/BotaoMic.vue'
import { db } from '../db'
import { atualizarViagem, criarViagem, type DadosViagem } from '../db/repositorio'
import { interpretarData, interpretarDataHora } from '../voz/datas'
import { dataCurta } from '../util/formato'
import { agendarLembrete, lembreteDisponivel, textoResultado } from '../lembrete'

const props = defineProps<{ id?: string }>()
const router = useRouter()

const dados = reactive<DadosViagem>({ nome: '', destino: '', dataIda: '', dataVolta: '', checkoutEm: '' })
const erro = ref('')
const ouvido = ref('')

onMounted(async () => {
  if (!props.id) return
  const v = await db.trips.get(props.id)
  if (!v) return
  dados.nome = v.nome
  dados.destino = v.destino ?? ''
  dados.dataIda = v.dataIda ?? ''
  dados.dataVolta = v.dataVolta ?? ''
  dados.checkoutEm = v.checkoutEm ?? ''
})

const maiuscula = (t: string) => (t ? t[0].toLocaleUpperCase('pt-BR') + t.slice(1) : t)

function aoErro(m: string) {
  erro.value = m
}
function parcial(t: string) {
  erro.value = ''
  ouvido.value = t
}

function falouTexto(campo: 'nome' | 'destino', t: string) {
  ouvido.value = ''
  dados[campo] = maiuscula(t.trim())
}

function falouData(campo: 'dataIda' | 'dataVolta', t: string) {
  ouvido.value = ''
  // A volta é procurada a partir da ida ("30 de dezembro" a "2 de janeiro" vira o ano seguinte).
  const d = interpretarData(t, campo === 'dataVolta' ? dados.dataIda || undefined : undefined)
  if (d) dados[campo] = d
  else erro.value = `Não entendi a data “${t}”. Tente “30 de dezembro” ou “dia 2 de janeiro”.`
}

function falouCheckout(t: string) {
  ouvido.value = ''
  const d = interpretarDataHora(t, dados.dataIda || undefined, dados.dataVolta || undefined)
  if (d) dados.checkoutEm = d
  else erro.value = `Não entendi “${t}”. Tente “2 de janeiro às 11 horas”, ou só “às 11 horas” se a volta já estiver preenchida.`
}

function validar(): string {
  if (!dados.nome.trim()) return 'Dê um nome para a viagem.'
  if (dados.dataIda && dados.dataVolta && dados.dataVolta < dados.dataIda) return 'A volta não pode ser antes da ida.'
  if (dados.checkoutEm) {
    const dia = dados.checkoutEm.slice(0, 10)
    if (dados.dataIda && dia < dados.dataIda)
      return `O check-out (${dataCurta(dia)}) está antes da ida (${dataCurta(dados.dataIda)}). Confira a data.`
    if (dados.dataVolta && dia > dados.dataVolta)
      return `O check-out (${dataCurta(dia)}) está depois da volta (${dataCurta(dados.dataVolta)}). Confira a data.`
  }
  return ''
}

async function salvar() {
  erro.value = validar()
  if (erro.value) return
  const dadosLimpos = { ...dados }
  let id = props.id
  if (id) await atualizarViagem(id, dadosLimpos)
  else id = await criarViagem(dadosLimpos)

  // Marca (ou desmarca) o lembrete do check-out e avisa o resultado na tela da viagem.
  const viagem = await db.trips.get(id)
  const aviso = viagem ? textoResultado(await agendarLembrete(viagem)) : ''
  router.replace({ path: `/viagens/${id}`, query: aviso ? { aviso } : {} })
}
</script>

<template>
  <Topo :titulo="id ? 'Editar viagem' : 'Nova viagem'" :voltar-para="id ? `/viagens/${id}` : '/'" />

  <form class="mx-auto flex max-w-md flex-col gap-4 p-4" @submit.prevent="salvar">
    <p class="rounded-lg bg-indigo-50 p-3 text-sm text-indigo-900">
      Toque em 🎤 ao lado de qualquer campo e fale. Datas: “30 de dezembro”, “amanhã”. Check-out: “2 de janeiro às 11 horas”.
    </p>

    <label class="flex flex-col gap-1">
      <span class="font-medium">Nome da viagem</span>
      <div class="flex gap-2">
        <input v-model="dados.nome" class="campo min-w-0 flex-1" placeholder="Ex.: Férias em Recife" />
        <BotaoMic @parcial="(t) => { parcial(t); dados.nome = t }" @final="(t) => falouTexto('nome', t)" @erro="aoErro" />
      </div>
    </label>
    <label class="flex flex-col gap-1">
      <span class="font-medium">Destino <span class="text-slate-400">(opcional)</span></span>
      <div class="flex gap-2">
        <input v-model="dados.destino" class="campo min-w-0 flex-1" placeholder="Ex.: Recife" />
        <BotaoMic @parcial="(t) => { parcial(t); dados.destino = t }" @final="(t) => falouTexto('destino', t)" @erro="aoErro" />
      </div>
    </label>
    <label class="flex flex-col gap-1">
      <span class="font-medium">Ida</span>
      <div class="flex gap-2">
        <input v-model="dados.dataIda" type="date" class="campo min-w-0 flex-1" />
        <BotaoMic @parcial="parcial" @final="(t) => falouData('dataIda', t)" @erro="aoErro" />
      </div>
    </label>
    <label class="flex flex-col gap-1">
      <span class="font-medium">Volta</span>
      <div class="flex gap-2">
        <input v-model="dados.dataVolta" type="date" class="campo min-w-0 flex-1" />
        <BotaoMic @parcial="parcial" @final="(t) => falouData('dataVolta', t)" @erro="aoErro" />
      </div>
    </label>
    <label class="flex flex-col gap-1">
      <span class="font-medium">Check-out da volta</span>
      <div class="flex gap-2">
        <input v-model="dados.checkoutEm" type="datetime-local" class="campo min-w-0 flex-1" />
        <BotaoMic @parcial="parcial" @final="falouCheckout" @erro="aoErro" />
      </div>
      <span class="text-sm text-slate-500">
        {{
          lembreteDisponivel()
            ? 'Uma hora antes, o celular avisa para você conferir a mala. Funciona sem internet.'
            : 'O lembrete 1 hora antes só funciona no app do celular.'
        }}
      </span>
    </label>

    <p v-if="ouvido" class="rounded-lg bg-slate-100 p-3 text-slate-700">Ouvindo: “{{ ouvido }}”</p>
    <p v-if="erro" class="rounded-lg bg-red-50 p-3 text-red-800">{{ erro }}</p>

    <button class="rounded-2xl bg-teal-700 py-4 text-xl font-bold text-white shadow active:scale-95">
      {{ id ? 'Salvar' : 'Criar viagem' }}
    </button>
  </form>
</template>

<style scoped>
@reference "../style.css";
.campo {
  @apply rounded-lg border border-slate-300 bg-white p-3 text-lg;
}
</style>
