import { Capacitor } from '@capacitor/core'
import { LocalNotifications } from '@capacitor/local-notifications'
import type { Router } from 'vue-router'
import { db, type Viagem } from './db'

/** O lembrete toca 1 hora antes do horário de check-out. */
const ANTECEDENCIA_MS = 60 * 60 * 1000

export const lembreteDisponivel = () => Capacitor.isNativePlatform()

export type ResultadoLembrete =
  | { ok: true; quando: Date }
  | { ok: false; motivo: 'sem-checkout' | 'passado' | 'web' | 'sem-permissao' | 'erro'; detalhe?: string }

/**
 * Agenda (ou reagenda) a notificação local da volta, sem internet.
 * Cancela a anterior, se houver, e guarda o novo id na viagem.
 */
export async function agendarLembrete(viagem: Viagem): Promise<ResultadoLembrete> {
  if (!lembreteDisponivel()) return { ok: false, motivo: 'web' }
  await cancelarLembrete(viagem)
  if (!viagem.checkoutEm) return { ok: false, motivo: 'sem-checkout' }

  const quando = new Date(new Date(viagem.checkoutEm).getTime() - ANTECEDENCIA_MS)
  if (quando.getTime() <= Date.now() + 30_000) return { ok: false, motivo: 'passado' }

  try {
    let perm = await LocalNotifications.checkPermissions()
    if (perm.display !== 'granted') perm = await LocalNotifications.requestPermissions()
    if (perm.display !== 'granted') return { ok: false, motivo: 'sem-permissao' }

    const id = Math.floor(Math.random() * 2_000_000_000) + 1
    await LocalNotifications.schedule({
      notifications: [
        {
          id,
          title: `Hora de conferir a mala: ${viagem.nome}`,
          body: 'Seu check-out é daqui a 1 hora. Toque para conferir o que precisa voltar.',
          schedule: { at: quando, allowWhileIdle: true },
          extra: { tripId: viagem.id, abrir: 'volta' },
        },
      ],
    })
    await db.trips.update(viagem.id, { lembreteId: id })
    return { ok: true, quando }
  } catch (e) {
    return { ok: false, motivo: 'erro', detalhe: e instanceof Error ? e.message : String(e) }
  }
}

export async function cancelarLembrete(viagem: Pick<Viagem, 'id' | 'lembreteId'>) {
  if (!lembreteDisponivel() || !viagem.lembreteId) return
  await LocalNotifications.cancel({ notifications: [{ id: viagem.lembreteId }] }).catch(() => {})
  await db.trips.update(viagem.id, { lembreteId: undefined }).catch(() => {})
}

/** Tocar na notificação abre direto a conferência da volta. */
export function ouvirToqueNoLembrete(router: Router) {
  if (!lembreteDisponivel()) return
  LocalNotifications.addListener('localNotificationActionPerformed', ({ notification }) => {
    const tripId = notification.extra?.tripId
    if (tripId) router.push(`/viagens/${tripId}/conferir/volta`)
  })
}

export function textoResultado(r: ResultadoLembrete): string {
  if (r.ok) {
    const d = r.quando
    const dd = String(d.getDate()).padStart(2, '0')
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const hh = String(d.getHours()).padStart(2, '0')
    const mi = String(d.getMinutes()).padStart(2, '0')
    return `Lembrete marcado para ${dd}/${mm} às ${hh}:${mi}.`
  }
  switch (r.motivo) {
    case 'passado':
      return 'O horário do lembrete (1 hora antes do check-out) já passou, então nenhum lembrete foi marcado.'
    case 'sem-permissao':
      return 'Sem permissão de notificações: o lembrete não foi marcado. Libere as notificações do RememberMe nas configurações do celular.'
    case 'erro':
      return `Não foi possível marcar o lembrete: ${r.detalhe}`
    default:
      return ''
  }
}
