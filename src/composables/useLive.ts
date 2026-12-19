import { liveQuery } from 'dexie'
import { onBeforeUnmount, ref, watch, type Ref, type WatchSource } from 'vue'

/**
 * Liga uma consulta do Dexie a um ref do Vue: a tela se atualiza sozinha
 * quando os dados mudam. Se `deps` mudar (ex.: id da rota), a consulta é refeita.
 */
export function useLive<T>(consulta: () => Promise<T>, inicial: T, deps?: WatchSource): Ref<T> {
  const valor = ref(inicial) as Ref<T>
  let assinatura: { unsubscribe(): void } | undefined

  const assinar = () => {
    assinatura?.unsubscribe()
    assinatura = liveQuery(consulta).subscribe({
      next: (v) => (valor.value = v),
      error: (e) => console.error('Erro na consulta', e),
    })
  }

  assinar()
  if (deps) watch(deps, assinar)
  onBeforeUnmount(() => assinatura?.unsubscribe())
  return valor
}
