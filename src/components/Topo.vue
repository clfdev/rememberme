<script setup lang="ts">
import { useRouter } from 'vue-router'

const props = defineProps<{ titulo: string; subtitulo?: string; voltarPara?: string }>()
const router = useRouter()

function voltar() {
  if (props.voltarPara) router.push(props.voltarPara)
  else router.back()
}
</script>

<template>
  <header class="topo sticky top-0 z-10 bg-teal-800 text-white shadow">
    <div class="mx-auto flex max-w-md items-center gap-2 px-3 py-3">
      <button
        v-if="voltarPara !== undefined"
        class="-ml-1 rounded-full px-3 py-1 text-2xl leading-none active:bg-teal-700"
        aria-label="Voltar"
        @click="voltar"
      >
        ‹
      </button>
      <div class="min-w-0 flex-1">
        <h1 class="truncate text-xl font-bold">{{ titulo }}</h1>
        <p v-if="subtitulo" class="truncate text-sm text-teal-100">{{ subtitulo }}</p>
      </div>
      <slot />
    </div>
  </header>
</template>

<style scoped>
/* Afasta o conteúdo da barra de status do celular (o APK roda de ponta a ponta). */
.topo {
  padding-top: max(env(safe-area-inset-top, 0px), var(--safe-area-inset-top, 0px));
}
</style>
