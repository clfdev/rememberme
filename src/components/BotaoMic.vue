<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { ehSemFala, voz } from '../voz'

const emit = defineEmits<{ parcial: [texto: string]; final: [texto: string]; erro: [mensagem: string] }>()
const ouvindo = ref(false)

/** Um toque escuta uma fala curta; tocar de novo durante a escuta para. */
async function alternar() {
  if (ouvindo.value) return voz.pararDeOuvir()
  if (!(await voz.podeOuvir()) || !(await voz.pedirPermissao())) {
    emit('erro', 'Não foi possível usar o microfone. Digite no campo.')
    return
  }
  ouvindo.value = true
  try {
    const t = await voz.ouvir({ aoParcial: (p) => emit('parcial', p) })
    if (t) emit('final', t)
  } catch (e) {
    if (!ehSemFala(e)) emit('erro', e instanceof Error ? e.message : String(e))
  } finally {
    ouvindo.value = false
  }
}

onBeforeUnmount(() => {
  if (ouvindo.value) voz.pararDeOuvir()
})
</script>

<template>
  <button
    type="button"
    class="w-14 shrink-0 rounded-lg text-2xl text-white active:scale-95"
    :class="ouvindo ? 'animate-pulse bg-red-600' : 'bg-indigo-700'"
    :aria-label="ouvindo ? 'Parar de ouvir' : 'Falar'"
    @click="alternar"
  >
    {{ ouvindo ? '■' : '🎤' }}
  </button>
</template>
