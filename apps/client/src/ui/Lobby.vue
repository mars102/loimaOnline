<script setup lang="ts">
import { ref } from 'vue'
import { profile, listRooms, enterRoom, nearby, type Room } from '../stores/profile'
const dialog = ref<InstanceType<typeof globalThis.HTMLDialogElement>>()
const rooms = ref<Room[]>([])
const name = ref(''),
  code = ref(''),
  locked = ref(false),
  busy = ref(false),
  error = ref('')
async function refresh() {
  if (!dialog.value?.open) dialog.value?.showModal()
  busy.value = true
  error.value = ''
  try {
    rooms.value = await listRooms()
  } catch {
    error.value = 'Список недоступен. Попробуйте ещё раз.'
  } finally {
    busy.value = false
  }
}
async function join(input: Parameters<typeof enterRoom>[0]) {
  if (busy.value) return
  busy.value = true
  error.value = ''
  try {
    await enterRoom(input)
    code.value = ''
    name.value = ''
    dialog.value?.close()
  } catch (e) {
    error.value =
      (
        {
          '409': 'Сервер заполнен',
          '404': 'Проверь код. Возможно, сервер уже закрыт',
          '400': 'Название от 2 до 28 символов, буквы, цифры, пробел, дефис или _',
          '429': 'Лимит комнат. Попробуй позже',
        } as Record<string, string>
      )[(e as Error).message] || 'Не удалось подключиться'
  } finally {
    busy.value = false
  }
}
function solo() {
  profile.visible = false
  profile.network = ''
  void nearby({ leave: true }).catch(() => {})
  dialog.value?.close()
}
</script>
<template>
  <div class="lobby">
    <button class="openRoom" @click="refresh">
      <span>Серверы</span
      ><strong>{{ profile.visible ? profile.roomName : 'Одиночная игра' }} ›</strong>
    </button>
    <label v-if="profile.visible && profile.invite"
      >Код приглашения<input
        readonly
        :value="profile.invite"
        @click="($event.target as HTMLInputElement).select()"
    /></label>
    <dialog
      ref="dialog"
      aria-label="Серверы"
      @keydown.stop
      @keyup.stop
      @cancel="busy && $event.preventDefault()"
    >
      <div class="heading">
        <b>Серверы Лоймы</b><button :disabled="busy" @click="dialog?.close()">Закрыть</button>
      </div>
      <small v-if="!profile.name">Войди или создай профиль в главном меню для игры по сети.</small>
      <small v-else
        >При подключении игроки рядом увидят персонажа и имя «{{ profile.name }}».</small
      >
      <div class="row">
        <button :disabled="busy" @click="solo">Играть одному</button
        ><button :disabled="busy" @click="refresh">Обновить</button>
      </div>
      <fieldset :disabled="busy || !profile.name">
        <legend>Открытые серверы</legend>
        <div class="list">
          <button
            v-for="r in rooms"
            :key="r.id"
            :disabled="r.online >= r.capacity && !(profile.visible && profile.room === r.id)"
            @click="join({ room: r.id })"
          >
            {{ r.name }} <b>{{ r.online }} / {{ r.capacity }}</b>
          </button>
        </div>
        <form @submit.prevent="join({ room: code.trim() })">
          <input required placeholder="Код приватного сервера" v-model="code" /><button>
            По коду
          </button>
        </form>
        <form class="create" @submit.prevent="join({ name, private: locked })">
          <b>Создать сервер · 20 мест</b>
          <input
            v-model="name"
            required
            minlength="2"
            maxlength="28"
            placeholder="Название сервера"
          />
          <label><input type="checkbox" v-model="locked" /> Приватный · только по коду</label>
          <button>Создать и подключиться</button>
        </form>
      </fieldset>
      <small
        >Пустые комнаты закрываются через 30 минут. Сетевая игра доступна в селе и в лесу. Добычу
        получает первый, кто разделает тушу.</small
      >
      <div role="alert">{{ error }}</div>
    </dialog>
  </div>
</template>
<style scoped>
.lobby {
  width: 100%;
  margin: 8px 0;
  font: 14px system-ui;
  color: #ecf4ed;
}
dialog {
  box-sizing: border-box;
  margin: auto;
  width: min(420px, 95vw);
  max-height: 92dvh;
  background: #12211f;
  color: inherit;
  padding: 18px;
  border: 1px solid #58716c;
  border-radius: 18px;
  overflow: auto;
  pointer-events: auto;
}
dialog::backdrop {
  background: #010809b8;
}
.lobby button,
.lobby input {
  font: inherit;
  border: 1px solid #ffffff32;
  background: #223834;
  color: inherit;
  border-radius: 9px;
  padding: 10px;
  min-height: 44px;
  min-width: 0;
  cursor: pointer;
}
.lobby button:hover,
.lobby .create button {
  background: #d7ed95;
  color: #142319;
}
.lobby button:disabled {
  opacity: 0.5;
}
.heading,
.row,
form,
.list button,
.lobby .openRoom {
  position: static;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  width: 100%;
  margin: 5px 0;
  overflow-wrap: anywhere;
}
.lobby .heading {
  font-size: 18px;
  pointer-events: auto;
}
.lobby input:not([type='checkbox']) {
  flex: 1;
  width: 100%;
  background: #0b1716;
  cursor: text;
}
fieldset {
  border: 0;
  min-width: 0;
  padding: 0;
  margin: 16px 0;
}
.list {
  max-height: 22vh;
  overflow: auto;
}
.list b {
  white-space: nowrap;
}
.create {
  display: grid;
  margin-top: 18px;
  grid-template-columns: 1fr;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
}
small {
  display: block;
  color: #b9ccc6;
  font-size: 13px;
  margin: 10px 0;
}
[role='alert'] {
  color: #ffb494;
}
</style>
