import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { Capacitor } from '@capacitor/core'
import { App as CapApp } from '@capacitor/app'
import App from './App.vue'
import router from './router'
import { ouvirToqueNoLembrete } from './lembrete'
import './style.css'

createApp(App).use(createPinia()).use(router).mount('#app')
ouvirToqueNoLembrete(router)

// Botão "voltar" do Android: volta uma tela; na tela inicial, fecha o app.
if (Capacitor.isNativePlatform()) {
  CapApp.addListener('backButton', ({ canGoBack }) => {
    if (router.currentRoute.value.name !== 'viagens' && canGoBack) router.back()
    else if (router.currentRoute.value.name !== 'viagens') router.replace('/')
    else CapApp.exitApp()
  })
}
