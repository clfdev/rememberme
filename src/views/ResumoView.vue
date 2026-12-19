<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import { RouterLink } from 'vue-router'
import Topo from '../components/Topo.vue'
import type { Item } from '../db'
import { useConferenciaStore } from '../stores/conferencia'
import { voz } from '../voz'

const props = defineProps<{ id: string; sessaoId: string }>()
const conf = useConferenciaStore()

onMounted(() => conf.abrirPorId(props.sessaoId))

const tipo = computed(() => conf.sessao?.tipo ?? 'ida')
const doTipo = (status: 'faltando' | 'pulado') => conf.itens.filter((i) => conf.respostaDe(i.id)?.status === status)
const faltando = computed(() => doTipo('faltando'))
const pulados = computed(() => doTipo('pulado'))
const semResposta = computed(() => conf.itens.filter((i) => !conf.respostaDe(i.id)))
const pendentes = computed(() => faltando.value.length + pulados.value.length + semResposta.value.length)

const nome = (i: Item) => (i.quantidade > 1 ? `${i.texto} ×${i.quantidade}` : i.texto)

function lerPendencias() {
  const lista = (itens: Item[]) => itens.map((i) => i.texto).join(', ')
  const partes: string[] = []
  if (faltando.value.length) partes.push(`Faltando: ${lista(faltando.value)}.`)
  if (pulados.value.length) partes.push(`Pulados: ${lista(pulados.value)}.`)
  if (semResposta.value.length) partes.push(`Sem resposta: ${lista(semResposta.value)}.`)
  voz.falar(partes.length ? partes.join(' ') : 'Tudo certo, nada ficou para trás.').catch(() => {})
}
onBeforeUnmount(() => voz.pararDeFalar())
</script>

<template>
  <Topo :titulo="tipo === 'ida' ? 'Resumo da ida' : 'Resumo da volta'" :voltar-para="`/viagens/${id}`" />

  <main v-if="conf.sessao" class="mx-auto flex max-w-md flex-col gap-4 p-4">
    <section
      class="rounded-2xl p-5 text-center text-white shadow"
      :class="pendentes ? 'bg-amber-600' : 'bg-green-600'"
    >
      <p class="text-4xl font-bold">{{ conf.contagem.guardado }} de {{ conf.itens.length }}</p>
      <p class="text-lg">{{ tipo === 'ida' ? 'na mala' : 'guardados' }}</p>
      <p v-if="!pendentes" class="mt-2 text-lg font-semibold">Tudo certo, nada ficou para trás.</p>
    </section>

    <section v-if="faltando.length" class="rounded-xl bg-white p-4 shadow-sm">
      <h2 class="mb-2 font-semibold text-red-700">Faltando ({{ faltando.length }})</h2>
      <ul class="list-inside list-disc text-lg"><li v-for="i in faltando" :key="i.id">{{ nome(i) }}</li></ul>
    </section>
    <section v-if="pulados.length" class="rounded-xl bg-white p-4 shadow-sm">
      <h2 class="mb-2 font-semibold text-slate-700">Pulados ({{ pulados.length }})</h2>
      <ul class="list-inside list-disc text-lg"><li v-for="i in pulados" :key="i.id">{{ nome(i) }}</li></ul>
    </section>
    <section v-if="semResposta.length" class="rounded-xl bg-white p-4 shadow-sm">
      <h2 class="mb-2 font-semibold text-slate-700">Sem resposta ({{ semResposta.length }})</h2>
      <ul class="list-inside list-disc text-lg"><li v-for="i in semResposta" :key="i.id">{{ nome(i) }}</li></ul>
    </section>

    <button
      class="rounded-2xl bg-indigo-700 py-3 text-center text-lg font-semibold text-white shadow active:scale-95"
      @click="lerPendencias"
    >
      🔊 {{ pendentes ? 'Ler pendências' : 'Ler resultado' }}
    </button>
    <RouterLink
      v-if="pendentes"
      :to="`/viagens/${id}/conferir/${tipo}?pendentes=1`"
      class="rounded-2xl bg-teal-700 py-4 text-center text-xl font-bold text-white shadow active:scale-95"
    >
      Conferir só esses de novo
    </RouterLink>
    <RouterLink
      :to="`/viagens/${id}/conferir/${tipo}?nova=1`"
      class="rounded-2xl bg-slate-200 py-3 text-center text-lg font-semibold active:scale-95"
    >
      Conferir tudo de novo
    </RouterLink>
    <RouterLink :to="`/viagens/${id}`" class="text-center text-teal-700 underline">Voltar para a lista</RouterLink>
  </main>
</template>
