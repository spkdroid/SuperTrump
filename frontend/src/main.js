import { createApp } from 'vue'
import { createPinia } from 'pinia'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'
import VueApexCharts from 'vue3-apexcharts'
import router from './router'
import App from './App.vue'

import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import './styles/theme.css'

const vuetify = createVuetify({
  components,
  directives,
  icons: { defaultSet: 'mdi' },
  theme: {
    defaultTheme: 'supertrump-light',
    themes: {
      'supertrump-light': {
        dark: false,
        colors: {
          background:             '#F3F6FB',
          surface:                '#FFFFFF',
          'surface-variant':      '#F7FAFD',
          primary:                '#176EF3',
          'primary-darken-1':     '#145FDB',
          secondary:              '#16A34A',
          'secondary-darken-1':   '#12803A',
          error:                  '#D93C3C',
          info:                   '#0EA5E9',
          success:                '#16A34A',
          warning:                '#E39A18',
          'on-background':        '#162033',
          'on-surface':           '#162033',
          'on-surface-variant':   '#5C667A',
          'on-primary':           '#FFFFFF',
          'on-secondary':         '#FFFFFF',
        },
      },
      'supertrump-dark': {
        dark: true,
        colors: {
          background:             '#0B1220',
          surface:                '#111A2E',
          'surface-variant':      '#18233A',
          primary:                '#6EA8FF',
          'primary-darken-1':     '#4C8BFF',
          secondary:              '#4ADE80',
          'secondary-darken-1':   '#22C55E',
          error:                  '#F87171',
          info:                   '#38BDF8',
          success:                '#4ADE80',
          warning:                '#FBBF24',
          'on-background':        '#E7EDF8',
          'on-surface':           '#E7EDF8',
          'on-surface-variant':   '#A8B4C7',
          'on-primary':           '#08111F',
          'on-secondary':         '#08111F',
        },
      },
    },
  },
})

const app = createApp(App)
app.use(createPinia())
app.use(router)
app.use(vuetify)
app.use(VueApexCharts)
app.mount('#app')
