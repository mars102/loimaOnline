import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import './ui/style.css'
import './ui/mobile.css'
createApp(App).use(createPinia()).mount('#app')
