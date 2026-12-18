import { defineStore } from 'pinia'
type Stage = 'loading' | 'ready' | 'playing' | 'failed'
export const useSession = defineStore('session', {
  state: () => ({
    stage: 'loading' as Stage,
    requested: false,
    notice: '',
    purchase: '',
    huntLabel: '',
    aiming: false,
    shooting: false,
    ammo: 2,
    reloading: false,
    carrying: false,
    celebrating: false,
    achievement: false,
    near: false,
    action: '',
    hint: '',
  }),
})
