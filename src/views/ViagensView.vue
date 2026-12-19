<script setup lang="ts">
import { RouterLink } from 'vue-router'
import Topo from '../components/Topo.vue'
import { useLive } from '../composables/useLive'
import { db, type SessaoConferencia, type Viagem } from '../db'
import { periodo } from '../util/formato'

interface Resumo {
  viagem: Viagem
  total: number
  progresso: string
}

function textoProgresso(total: number, ida?: SessaoConferencia, volta?: SessaoConferencia) {
  if (!total) return 'Lista vazia'
  const conta = (s: SessaoConferencia) => s.respostas.filter((r) => r.status === 'guardado').length
  if (volta) return `Volta: ${conta(volta)} de ${volta.respostas.length || '…'} guardados`
  if (ida) return `${conta(ida)} de ${total} na mala`
  return `${total} ${total === 1 ? 'item' : 'itens'}`
}

const viagens = useLive<Resumo[]>(async () => {
  const [trips, items, sessoes] = await Promise.all([
    db.trips.orderBy('criadaEm').reverse().toArray(),
    db.items.toArray(),
    db.checkSessions.orderBy('iniciadaEm').toArray(),
  ])
  return trips.map((viagem) => {
    const total = items.filter((i) => i.tripId === viagem.id).length
    const daViagem = sessoes.filter((s) => s.tripId === viagem.id)
    const ida = daViagem.filter((s) => s.tipo === 'ida').at(-1)
    const volta = daViagem.filter((s) => s.tipo === 'volta').at(-1)
    return { viagem, total, progresso: textoProgresso(total, ida, volta) }
  })
}, [])
</script>

<template>
  <Topo titulo="Minhas viagens" subtitulo="RememberMe" />

  <main class="mx-auto flex max-w-md flex-col gap-3 p-4 pb-40">
    <p v-if="!viagens.length" class="mt-10 text-center text-slate-500">
      Nenhuma viagem ainda.<br />Toque em “Nova viagem” para começar.
    </p>

    <RouterLink
      v-for="r in viagens"
      :key="r.viagem.id"
      :to="`/viagens/${r.viagem.id}`"
      class="rounded-xl bg-white p-4 shadow-sm active:bg-slate-100"
    >
      <p class="text-lg font-semibold">{{ r.viagem.nome }}</p>
      <p class="text-sm text-slate-500">
        {{ [r.viagem.destino, periodo(r.viagem.dataIda, r.viagem.dataVolta)].filter(Boolean).join(' · ') }}
      </p>
      <p class="mt-1 text-sm font-medium text-teal-700">{{ r.progresso }}</p>
    </RouterLink>
  </main>

  <div class="rodape fixed inset-x-0 bottom-0 bg-gradient-to-t from-slate-50 via-slate-50 to-transparent p-4 pt-8">
    <RouterLink
      to="/viagens/nova"
      class="mx-auto block max-w-md rounded-2xl bg-teal-700 py-4 text-center text-xl font-bold text-white shadow active:scale-95"
    >
      + Nova viagem
    </RouterLink>
  </div>
</template>

<style scoped>
/* Mantém o botão acima da barra de navegação do Android. */
.rodape {
  padding-bottom: calc(1rem + max(env(safe-area-inset-bottom, 0px), var(--safe-area-inset-bottom, 0px)));
}
</style>
