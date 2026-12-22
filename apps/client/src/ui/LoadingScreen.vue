<script setup lang="ts">
import { profile, account } from '../stores/profile'
import { listRooms, enterRoom, type Room } from '../stores/profile'
import Portrait from './Portrait.vue'
import Identity from './Identity.vue'
import { computed, ref, onMounted } from 'vue'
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
const rooms = ref<Room[]>([])
const query = ref(''),
  selected = ref(''),
  joining = ref(false),
  fetching = ref(false),
  warning = ref('')
const matches = computed(() =>
  rooms.value.filter((r) => r.name.toLowerCase().includes(query.value.trim().toLowerCase())),
)
const choice = computed(() =>
  matches.value.find((r) => r.id === selected.value && r.online < r.capacity),
)
function selectRoom(id: string) {
  selected.value = id
  warning.value = ''
}
async function refresh() {
  fetching.value = true
  warning.value = ''
  try {
    rooms.value = await listRooms()
  } catch {
    warning.value = 'Список недоступен. Обнови его ещё раз.'
  } finally {
    fetching.value = false
  }
}
onMounted(refresh)
async function start() {
  if (session.stage === 'failed') return reload()
  if (!choice.value || joining.value || session.requested) return
  joining.value = true
  warning.value = ''
  try {
    if (profile.name) await enterRoom({ room: choice.value.id })
    emit('start')
  } catch (e) {
    await refresh()
    warning.value =
      e instanceof Error && e.message === '409'
        ? 'Сервер заполнен'
        : 'Не удалось войти. Выбери сервер ещё раз.'
    selected.value = ''
  } finally {
    joining.value = false
  }
}
const message = computed(() => {
  if (session.stage === 'failed') return 'Загрузить ещё раз'
  if (joining.value) return 'Подключение…'
  if (!loading.value) return 'Старт'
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
    <div v-else class="entry">
      <div class="intro-box">
        <div class="eyebrow"><span class="dot"></span> ВИРТУАЛЬНАЯ ПРОГУЛКА</div>
        <div class="welcome">
          <h2>Село <br />Лойма<span>.</span></h2>
          <Portrait v-if="session.stage !== 'playing'" />
        </div>
        <div v-if="profile.ready && (!session.requested || profile.vk)" class="accounts">
          <span
            >{{ profile.name || 'Гость' }} ·
            {{ profile.status || 'Сохранение на устройстве' }}</span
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
      <aside aria-label="Серверы" @keydown.stop>
        <div class="caption">
          <strong>Серверы</strong
          ><button
            aria-label="Обновить список"
            :disabled="fetching || joining || session.requested"
            @click="refresh"
          >
            ↻
          </button>
        </div>
        <input
          type="search"
          aria-label="Поиск сервера"
          placeholder="Поиск сервера"
          v-model="query"
          :disabled="joining || session.requested"
          @input="selected = ''"
        />
        <div class="results">
          <button
            v-for="room in matches"
            :key="room.id"
            class="server"
            :aria-pressed="choice?.id === room.id"
            :disabled="room.online >= room.capacity || joining || session.requested || fetching"
            @click="selectRoom(room.id)"
          >
            <span>{{ room.name }}</span><small>{{ room.online }} / {{ room.capacity }}</small>
          </button>
          <small v-if="fetching">Загрузка списка…</small>
          <small v-else-if="!matches.length && !warning">Серверы не найдены</small>
        </div>
        <small role="status">{{
          warning ||
          (!choice
            ? 'Выбери сервер для старта'
            : profile.name
              ? 'Игроки рядом увидят имя «' + profile.name + '»'
              : 'Гостевая прогулка без других игроков')
        }}</small>
        <button
          id="start"
          type="button"
          class="primary"
          :disabled="
            session.stage !== 'failed' &&
            (!choice || joining || fetching || !profile.ready || session.requested)
          "
          :aria-busy="loading || joining"
          @click="start"
        >
          <span id="startLabel" aria-live="polite">{{ message }}</span>
        </button>
      </aside>
    </div>
  </div>
</template>

<style scoped>
.entry {
  display: flex;
  width: 100%;
  justify-content: space-between;
  align-items: center;
  gap: 24px;
  margin: auto;
  pointer-events: auto;
}
aside {
  background: #0d211eea;
  border: 1px solid #ffffff36;
  box-shadow: 0 12px 40px #04181247;
  border-radius: 20px;
  padding: 20px;
  width: min(360px, 100%);
  display: grid;
  gap: 12px;
  min-width: 0;
}
.caption,
.server {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 21px;
}
.caption button {
  font-size: 24px;
  width: 44px;
  height: 44px;
  padding: 0;
}
aside input {
  border: 1px solid #ffffff35;
  background: #081712;
  color: white;
  font: inherit;
  font-size: 16px;
  border-radius: 10px;
  width: 100%;
  padding: 12px;
}
.results {
  display: grid;
  gap: 6px;
  max-height: 30vh;
  overflow: auto;
}
.server {
  width: 100%;
  font-size: 17px;
  min-height: 54px;
  text-align: left;
  overflow-wrap: anywhere;
}
.server span {
  flex: 1;
}
.server:before {
  content: '';
  width: 14px;
  height: 14px;
  border: 2px solid #afc1ba;
  border-radius: 50%;
}
.server[aria-pressed='true'] {
  border-color: #d6ed91;
  background: #324c39;
  color: #ddf69c;
}
.server[aria-pressed='true']:before {
  background: #dcf49a;
  border-color: #dcf49a;
  box-shadow: inset 0 0 0 3px #324c39;
}
aside small {
  color: #c3d3cc;
  font-size: 14px;
}
#intro #start {
  margin: 0;
  width: 100%;
  position: static;
  min-height: 52px;
}
#intro aside button:disabled {
  opacity: 0.55;
  cursor: default;
}
@media (max-width: 820px) {
  .entry {
    flex-direction: column;
    gap: 14px;
    max-width: 440px;
  }
  aside {
    width: 100%;
    gap: 8px;
    padding: 14px;
  }
  .entry .note {
    display: none;
  }
}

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
