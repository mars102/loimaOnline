import { defineStore } from 'pinia'
type Stage = 'loading' | 'ready' | 'playing' | 'failed'
export const useSession = defineStore('session', {
  state: () => ({
    stage: 'loading' as Stage,
    requested: false,
    notice: '',
    near: false,
    action: '',
    hint: '',
  }),
})
