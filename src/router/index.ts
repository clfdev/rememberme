import { createRouter, createWebHashHistory } from 'vue-router'
import ViagensView from '../views/ViagensView.vue'

// Hash history funciona igual no navegador e dentro do APK (Capacitor).
export default createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', name: 'viagens', component: ViagensView },
    { path: '/viagens/nova', name: 'nova-viagem', component: () => import('../views/ViagemFormView.vue') },
    { path: '/viagens/:id', name: 'viagem', component: () => import('../views/ViagemView.vue'), props: true },
    {
      path: '/viagens/:id/editar',
      name: 'editar-viagem',
      component: () => import('../views/ViagemFormView.vue'),
      props: true,
    },
    {
      path: '/viagens/:id/conferir/:tipo(ida|volta)',
      name: 'conferir',
      component: () => import('../views/ConferirView.vue'),
      props: true,
    },
    {
      path: '/viagens/:id/resumo/:sessaoId',
      name: 'resumo',
      component: () => import('../views/ResumoView.vue'),
      props: true,
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})
