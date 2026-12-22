<script setup lang="ts">
import { profile, account } from '../stores/profile'
import Lobby from './Lobby.vue'
import Portrait from './Portrait.vue'
import Identity from './Identity.vue'
import { computed, ref } from 'vue'
import { useSession } from '../stores/session'
const session = useSession()
const dismissed = ref(false)
const edit = ref(false)
const emit = defineEmits<{ start: [] }>()
const mode = ref<'login' | 'register' | 'logout' | null>(null)
const value = ref(''),
  code = ref(''),
  error = ref(''),
  busy = ref(false)
const copied = ref(false)
const codeInput = ref<{ focus(): void; select(): void }>()
async function copyCode() {
  try {
    await globalThis.navigator.clipboard.writeText(code.value)
    copied.value = true
  } catch {
    codeInput.value?.focus()
    codeInput.value?.select()
    error.value = 'Код выделен. Скопируйте его вручную.'
  }
}
async function submit() {
  if (!mode.value || busy.value) return
  busy.value = true
  error.value = ''
  try {
    code.value = (await account(mode.value, value.value.trim())) || ''
    if (!code.value) location.reload()
  } catch (e) {
    error.value =
      e instanceof Error && e.message === '401'
        ? 'Код не подошёл'
        : e instanceof Error && e.message === '400'
          ? 'Проверьте ник и данные сохранения'
          : 'Сервер недоступен. Попробуйте ещё раз.'
  } finally {
    busy.value = false
  }
}
function back() {
  mode.value = null
  value.value = ''
  error.value = ''
}
function reload() {
  location.reload()
}
const loading = computed(() => session.stage === 'loading')
const message = computed(() => {
  if (session.stage === 'failed') return 'Загрузить ещё раз'
  if (!loading.value) return 'Начать прогулку'
  return session.requested ? 'Запустим после загрузки…' : 'Загрузка…'
})
function finishIdentity() {
  edit.value = false
  dismissed.value = true
  session.requested = false
}
</script>
<template>
  <div id="intro" class="overlay">
    <Identity
      v-if="
        profile.ready && profile.name && (edit || (profile.vk && !profile.nickname && !dismissed))
      "
      @done="finishIdentity"
    />
    <form
      v-else-if="mode"
      class="intro-box profile"
      @submit.prevent="submit"
      @keydown.stop
      @keyup.stop
    >
      <template v-if="code">
        <strong>Сохраните секретный код</strong>
        <span
          >Он даёт доступ к вашей игре с любого устройства. Показываем его один раз. Не передавайте
          код другим.</span
        >
        <input
          ref="codeInput"
          readonly
          :value="code"
          aria-label="Секретный код"
          @click="($event.target as HTMLInputElement).select()"
        />
        <button type="button" @click="copyCode">
          {{ copied ? 'Код скопирован' : 'Скопировать код' }}
        </button>
        <span v-if="error" role="alert">{{ error }}</span>
        <button class="primary" type="button" @click="reload">Код сохранён · Продолжить</button>
      </template>
      <template v-else>
        <strong>{{
          mode === 'register'
            ? 'Новый профиль'
            : mode === 'login'
              ? 'Вход по коду'
              : 'Выйти из профиля?'
        }}</strong>
        <span v-if="mode === 'register'"
          >В профиль скопируются покупки, добыча, достижение и этап квеста гостя. Для входа получите
          секретный код.</span
        >
        <input
          v-if="mode !== 'logout'"
          v-model="value"
          :type="mode === 'login' ? 'password' : 'text'"
          :placeholder="mode === 'login' ? 'Секретный код' : 'Ник от 2 до 24 символов'"
          required
          :maxlength="mode === 'register' ? 24 : 64"
        />
        <span role="alert">{{ error }}</span>
        <button class="primary" :disabled="busy">
          {{ mode === 'register' ? 'Создать профиль' : mode === 'login' ? 'Войти' : 'Выйти' }}
        </button>
        <button type="button" :disabled="busy" @click="back">Назад</button>
      </template>
    </form>
    <div v-else class="intro-box">
      <div class="eyebrow"><span class="dot"></span> ВИРТУАЛЬНАЯ ПРОГУЛКА</div>
      <div class="welcome">
        <h2>Село <br />Лойма<span>.</span></h2>
        <Portrait v-if="session.stage !== 'playing'" />
      </div>
      <Lobby v-if="session.stage !== 'playing' && !session.requested" />
      <button type="button" id="start" class="primary" :aria-busy="loading" @click="emit('start')">
        <span aria-live="polite" id="startLabel"
          >{{ message
          }}<small v-if="loading && !session.requested">Нажмите для автозапуска</small></span
        >
      </button>
      <div v-if="profile.ready && (!session.requested || profile.vk)" class="accounts">
        <span
          >{{ profile.name || 'Гость' }} · {{ profile.status || 'Сохранение на устройстве' }}</span
        >
        <a v-if="profile.vkUrl" :href="profile.vkUrl" target="_blank" rel="noopener noreferrer"
          >Открыть в ВК · отдельный профиль ↗</a
        >
        <button v-if="profile.name" @click="edit = true">Изменить имя</button>
        <button v-if="profile.vk && !profile.name" @click="reload">Повторить вход</button>
        <button v-else-if="profile.name && !profile.vk" @click="mode = 'logout'">Выйти</button>
        <template v-else-if="!profile.vk"
          ><button @click="mode = 'register'">Создать профиль</button
          ><button @click="mode = 'login'">Войти</button></template
        >
      </div>
      <p class="note">
        Реконструкция по спутниковой карте и панорамам июля 2021 года. Здания, фасады и расстояния
        приблизительны.
      </p>
      <div id="err" role="alert">{{ session.notice }}</div>
    </div>
  </div>
</template>

<style scoped>
.welcome {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.welcome h2 {
  font-size: clamp(38px, 11vw, 74px);
  margin: 0;
}
.welcome h2 br {
  display: block;
}
#intro .intro-box:not(.profile) {
  width: min(440px, 100%);
  margin-block: auto;
}

#intro {
  overflow-y: auto;
  align-items: safe center;
}
.accounts,
.profile {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  margin-top: 12px;
}
.accounts a {
  color: #d6ed91;
  padding: 12px 0;
}
.accounts span {
  width: 100%;
  font-size: 14px;
}
.profile {
  flex-direction: column;
  align-items: stretch;
}
.profile strong {
  font-size: 24px;
}
.profile input {
  padding: 14px;
  width: 100%;
  font-size: 16px;
  border-radius: 10px;
  border: none;
  color: #142b26;
  background: white;
}
.profile input[readonly] {
  font: 14px monospace;
}
.profile button,
.accounts button {
  min-height: 44px;
  touch-action: manipulation;
}
</style>
