import { Capacitor } from '@capacitor/core'
import type { MotorVoz, OpcoesOuvir } from './tipos'
import { VozNativa } from './nativo'
import { VozWeb } from './web'

export * from './tipos'

/**
 * Módulo de voz do app. O resto do código só usa ouvir() e falar() daqui,
 * nunca a API de voz diretamente. A implementação é escolhida em tempo de
 * execução: plugin nativo no APK, Web Speech API no navegador.
 */
export const voz: MotorVoz = Capacitor.isNativePlatform() ? new VozNativa() : new VozWeb()

export const ouvir = (opcoes?: OpcoesOuvir) => voz.ouvir(opcoes)
export const falar = (texto: string) => voz.falar(texto)
