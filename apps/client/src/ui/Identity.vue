<script setup lang="ts">
import { ref } from 'vue'
import { profile, saveIdentity, vkDisplayName } from '../stores/profile'
const emit = defineEmits<{ done: [] }>()
const nick = ref(profile.nickname),
  real = ref(profile.vkName),
  busy = ref(false),
  error = ref('')
const useReal = ref(!!real.value)
async function getName() {
  if (real.value) {
    useReal.value = true
    return
  }
  busy.value = true
  error.value = ''
  try {
    real.value = await vkDisplayName()
    useReal.value = !!real.value
  } catch {
    error.value = 'ВК не передал имя. Можно оставить ник или повторить запрос.'
  } finally {
    busy.value = false
  }
}
async function submit() {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await saveIdentity(nick.value.trim(), useReal.value ? real.value : null)
    emit('done')
  } catch (e) {
    error.value =
      e instanceof Error && e.message === '400'
        ? 'Проверьте имя и ник. Используйте буквы, цифры, пробел, дефис или подчёркивание.'
        : 'Не удалось сохранить. Проверьте подключение и вход.'
  } finally {
    busy.value = false
  }
}
</script>
<template>
  <form class="identity" @submit.prevent="submit" @keydown.stop @keyup.stop>
    <strong>Имя в Лойме</strong>
    <label
      >Ник · от 2 до 24 символов<input
        v-model="nick"
        placeholder="Например, Север"
        minlength="2"
        maxlength="24"
        required
        autocomplete="nickname"
    /></label>
    <div v-if="profile.vk" class="choices">
      <button type="button" :disabled="busy" :aria-pressed="!useReal" @click="useReal = false">
        Только ник
      </button>
      <button type="button" :disabled="busy" :aria-pressed="useReal" @click="getName">
        Имя из ВК
      </button>
    </div>
    <small>{{
      useReal
        ? 'После сохранения другие игроки смогут увидеть имя из ВК.'
        : 'Имя из ВК скрыто. Другие игроки смогут увидеть только ник.'
    }}</small>
    <b>В игре · {{ useReal ? real : nick.trim() || '…' }}</b>
    <div v-if="error" role="alert">{{ error }}</div>
    <div class="choices">
      <button type="submit" :disabled="busy || nick.trim().length < 2">
        {{ busy ? 'Подождите…' : 'Сохранить' }}
      </button>
      <button type="button" :disabled="busy" @click="emit('done')">
        {{ profile.nickname ? 'Отмена' : 'Позже' }}
      </button>
    </div>
  </form>
</template>
<style scoped>
.identity {
  display: grid;
  gap: 14px;
  width: min(100%, 410px);
  margin: auto;
  padding: 20px;
  background: #121e23;
  color: #eef3ed;
  border: 1px solid #536161;
  border-radius: 12px;
}
strong {
  font-size: 23px;
}
input {
  display: block;
  width: 100%;
  margin-top: 8px;
  padding: 12px;
  background: #25343b;
  color: white;
  border: 1px solid #768481;
  border-radius: 6px;
  font-size: 16px;
  user-select: text;
}
.choices {
  display: flex;
  gap: 6px;
}
button {
  flex: 1;
  min-height: 44px;
}
button[aria-pressed='true'],
button[type='submit'] {
  background: #e8c278;
  color: #151f23;
}
button:disabled {
  opacity: 0.5;
}
small {
  color: #c1cdcb;
  line-height: 1.5;
}
</style>
