import { createPinia } from 'pinia'
import { createApp } from 'vue'
import { createVuetify } from 'vuetify'
import { VApp, VBtn } from 'vuetify/components'
import 'vuetify/styles'
import './styles.css'
import App from './App.vue'
import { router } from './router'
import { usePreferencesStore } from './stores/preferences'

const pinia = createPinia()
const preferences = usePreferencesStore(pinia)
document.documentElement.dataset.theme = preferences.theme
const vuetify = createVuetify({
  components: { VApp, VBtn },
  defaults: { VBtn: { rounded: '0', elevation: 0, ripple: false } },
  theme: {
    defaultTheme: preferences.theme,
    themes: {
      dark: {
        dark: true,
        colors: {
          background: '#080f1c',
          surface: '#0e1a29',
          primary: '#69eff1',
          'on-primary': '#071b20',
          'on-surface': '#edf5ff',
        },
      },
      light: {
        dark: false,
        colors: {
          background: '#f5f8fc',
          surface: '#ffffff',
          primary: '#61d5f7',
          'on-primary': '#07273c',
          'on-surface': '#102335',
        },
      },
    },
  },
})

createApp(App).use(pinia).use(router).use(vuetify).mount('#app')
