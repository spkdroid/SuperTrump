import { createApp, defineAsyncComponent } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import router from './router'
import App from './App.vue'
import { icons } from './icons'

import 'vuetify/styles'
import './styles/theme.css'

const vuetify = createVuetify({
  icons,
  theme: {
    defaultTheme: 'supertrump-light',
    themes: {
      'supertrump-light': {
        dark: false,
        colors: {
          background:             '#F6F5F0',
          surface:                '#FFFFFF',
          'surface-variant':      '#EEEFE9',
          primary:                '#12614E',
          'primary-darken-1':     '#0C4539',
          secondary:              '#886121',
          'secondary-darken-1':   '#76511D',
          error:                  '#B63F37',
          info:                   '#316782',
          success:                '#167153',
          warning:                '#A55816',
          'on-background':        '#182D29',
          'on-surface':           '#182D29',
          'on-surface-variant':   '#56655F',
          'on-primary':           '#FFFFFF',
          'on-secondary':         '#FFFFFF',
        },
      },
      'supertrump-dark': {
        dark: true,
        colors: {
          background:             '#101A18',
          surface:                '#192622',
          'surface-variant':      '#21332E',
          primary:                '#8CDCC1',
          'primary-darken-1':     '#68C2A4',
          secondary:              '#EAC684',
          'secondary-darken-1':   '#C99F5A',
          error:                  '#F87171',
          info:                   '#8FC6DA',
          success:                '#7CD4AE',
          warning:                '#FBBF24',
          'on-background':        '#F3F3E9',
          'on-surface':           '#F3F3E9',
          'on-surface-variant':   '#B3C2B9',
          'on-primary':           '#0D211C',
          'on-secondary':         '#0D211C',
        },
      },
    },
  },
})

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(vuetify)
app.component('apexchart', defineAsyncComponent(() => import('vue3-apexcharts')))
app.mount('#app')
