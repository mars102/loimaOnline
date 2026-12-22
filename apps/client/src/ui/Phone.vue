<script setup lang="ts">
import { ref, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { profile } from '../stores/profile'
import { useSession } from '../stores/session'
import Voice from './Voice.vue'
import { usePhone, pickupRequest } from '../systems/Phone'
const emit = defineEmits<{ open: [] }>()
const session = useSession()
const {
  book,
  localMic,
  toggleSpeaker,
  call,
  contact,
  history,
  selected,
  draft,
  open,
  notice,
  error,
  unread,
  preview,
  pending,
  thread,
  read,
  alerts,
  status,
  muted,
  dial,
  end,
  mute,
  message,
  play,
} = usePhone()
const dialog = ref<InstanceType<typeof globalThis.HTMLDialogElement>>()
const incoming = ref<InstanceType<typeof globalThis.HTMLDialogElement>>()
watch(
  () => (call.value && !call.value.outgoing && !call.value.accepted ? call.value.id : null),
  (id) => {
    if (id) {
      emit('open')
      incoming.value?.showModal()
    } else incoming.value?.close()
  },
  { flush: 'post' },
)
const log = ref<InstanceType<typeof globalThis.HTMLDivElement>>()
function show() {
  emit('open')
  const latest = preview.value ?? alerts.value.at(-1)
  read(call.value?.peer ?? (latest ? thread(latest) : selected.value))
  open.value = true
  notice.value = ''
  preview.value = undefined
  dialog.value?.showModal()
}
defineExpose({ show })
watch([() => history.value.at(-1)?.id, open], async () => {
  await nextTick()
  if (log.value) log.value.scrollTop = log.value.scrollHeight
})
function key(e: InstanceType<typeof globalThis.KeyboardEvent>) {
  if (
    e.code === 'KeyP' &&
    !e.repeat &&
    !e.ctrlKey &&
    !e.metaKey &&
    !open.value &&
    !session.shopping &&
    !globalThis.document.querySelector(
      'dialog[open]:not(.pack),input:focus,textarea:focus,select:focus',
    )
  ) {
    e.preventDefault()
    show()
  }
}
onMounted(() => globalThis.addEventListener('keydown', key))
onUnmounted(() => globalThis.removeEventListener('keydown', key))
</script>
<template>
  <button class="handset" title="Телефон · P" aria-label="Телефон" @click="show">
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.8"
    >
      <path d="M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-4 2Q5 18 3 7 2 3 5 3Z" />
    </svg>
    <b :key="preview?.id" v-if="unread || call">{{ call ? '●' : unread }}</b>
    <kbd>P</kbd>
  </button>
  <Teleport to="body">
    <Voice
      :busy="!!call || open"
      :broadcast="call?.broadcast"
      :mic="muted ? undefined : localMic"
    />
    <dialog
      ref="incoming"
      class="ringing"
      role="alertdialog"
      aria-labelledby="caller"
      @cancel.prevent="end"
      @keydown.stop
      @pointerdown.stop
    >
      <template v-if="call">
        <div class="ringIcon">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
          >
            <path d="M5 3h4l2 5-3 2q2 4 6 6l2-3 5 2v4q0 3-4 2Q5 18 3 7 2 3 5 3Z" />
          </svg>
        </div>
        <div class="ringLabel">Входящий звонок</div>
        <h2 id="caller">{{ call.name }}</h2>
        <div class="place">
          {{
            book.people.find((p) => p.id === call?.peer)?.forest ? 'Зимний лес' : profile.roomName
          }}
        </div>
        <p v-if="error" role="alert">{{ error }}</p>
        <div class="choices">
          <button @click="end">Отклонить</button><button @click="dial('accept')">Ответить</button>
        </div>
      </template>
    </dialog>
    <Transition name="slide">
      <div
        v-if="preview && !call && !open"
        :key="preview.id"
        class="messageAlert"
        :class="{ pickup: preview.text === pickupRequest }"
        role="status"
      >
        <button class="incoming card" @click="show">
          <svg
            width="26"
            height="26"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            stroke-linecap="round"
            stroke-linejoin="round"
          >
            <path
              v-if="preview.text === pickupRequest"
              d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0"
            />
            <path
              v-else
              d="M4 3h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H9l-6 4V5a2 2 0 0 1 1-2M7 8h10M7 13h6"
            />
          </svg>
          <span class="sender">{{ preview.name }}</span>
          <span class="kind">{{
            preview.text === pickupRequest
              ? 'Просит забрать у навеса'
              : preview.to === 'all'
                ? 'Общий чат'
                : 'Личное сообщение'
          }}</span>
          <span class="excerpt">{{ preview.text }}</span>
          <span class="reply">Ответить →</span>
        </button>
        <button class="dismiss" aria-label="Скрыть уведомление" @click="preview = undefined">
          ×
        </button>
      </div>
    </Transition>
    <button
      v-if="!open && (call || (notice && !preview))"
      class="incoming callNotice"
      @click="show"
    >
      {{
        call
          ? (call.accepted
              ? call.loud
                ? call.peerLoud
                  ? 'Оба на громкой связи'
                  : 'Громкая связь · 3 м'
                : call.peerLoud
                  ? 'Собеседник на громкой связи'
                  : status || 'Соединение…'
              : call.outgoing
                ? 'Вызов'
                : 'Входящий звонок') +
            ' · ' +
            call.name
          : notice
      }}
    </button>
    <dialog ref="dialog" class="phone" @close="open = false" @keydown.stop @pointerdown.stop>
      <section>
        <div class="top">
          <div>
            <small>{{ profile.roomName }} · Онлайн {{ book.people.length + 1 }}</small>
            <h2>Телефон</h2>
          </div>
          <button aria-label="Закрыть телефон" @click="dialog?.close()">✕</button>
        </div>
        <div v-if="call" class="line">
          <strong
            >{{ call.name }} ·
            {{
              call.accepted ? status || 'Соединение…' : call.outgoing ? 'Вызов…' : 'Входящий звонок'
            }}</strong
          >
          <small v-if="call.accepted" class="scope">{{
            call.peerLoud
              ? call.loud
                ? 'Разговор слышен в радиусе 3 м у обоих телефонов.'
                : 'Собеседник включил динамик. Разговор слышен в радиусе 3 м у него.'
              : call.loud
                ? 'Разговор слышен в радиусе 3 м у тебя.'
                : 'Включи динамик, чтобы разговор слышали в радиусе 3 м у тебя.'
          }}</small>
          <button
            v-if="call.accepted"
            class="speaker"
            :aria-pressed="call.loud"
            @click="toggleSpeaker"
          >
            {{ call.loud ? 'Выключить динамик' : 'Громкая связь' }}
          </button>
          <button v-if="call.accepted" @click="mute">
            {{ muted ? 'Включить микрофон' : 'Выкл. микрофон' }}
          </button>
          <button class="end" @click="end">
            {{ call.accepted || call.outgoing ? 'Завершить' : 'Отклонить' }}
          </button>
        </div>
        <small v-if="error" role="alert"
          >{{ error }} <button v-if="call?.accepted" @click="play">Включить звук</button></small
        >
        <div class="book" aria-label="Телефонная книга">
          <button :class="{ chosen: selected === 'all' }" @click="read('all')">
            Всем на сервере <b v-if="pending('all')">{{ pending('all') }}</b><small
              >Общий чат</small
            >
          </button>
          <button
            v-for="p in book.people"
            :key="p.id"
            :class="{ chosen: selected === p.id }"
            @click="read(p.id)"
          >
            {{ p.name }}<b v-if="pending(p.id)">{{ pending(p.id) }}</b
            ><small>{{
              p.driver ? 'Водитель мотособаки' : p.forest ? 'Зимний лес' : 'Село'
            }}</small>
          </button>
        </div>
        <div v-if="selected !== 'all'" class="line">
          <strong>{{ contact?.name || 'Игрок вышел' }}</strong>
          <button v-if="contact && !call" class="accent" @click="dial('ring')">Позвонить</button>
        </div>
        <div ref="log" class="messages" role="log">
          <p v-if="!history.length">
            {{ book.people.length ? 'Сообщений пока нет' : 'На сервере пока только ты' }}
          </p>
          <p v-for="m in history" :key="m.id" :class="{ mine: m.from === book.self }">
            <small>{{ m.from === book.self ? 'Вы' : m.name }}</small>{{ m.text }}
          </p>
        </div>
        <button
          v-if="session.forest && !session.riding"
          :disabled="!contact && selected !== 'all'"
          @click="message(pickupRequest)"
        >
          Забрать меня у навеса
        </button>
        <form @submit.prevent="message()">
          <input
            v-model="draft"
            maxlength="240"
            aria-label="Сообщение"
            :placeholder="selected === 'all' ? 'Написать всем' : 'Личное сообщение'"
          /><button class="accent" :disabled="!draft.trim() || (!contact && selected !== 'all')">
            Отправить
          </button>
        </form>
        <button v-if="unread" @click="read(thread(alerts[alerts.length - 1]))">
          Новых сообщений · {{ unread }} →
        </button>
      </section>
    </dialog>
  </Teleport>
</template>
<style scoped>
.scope {
  flex-basis: 100%;
}
.phone .speaker[aria-pressed='true'] {
  background: #ffd18b;
  color: #172818;
}
.ringing {
  width: min(360px, 92vw);
  max-height: 92dvh;
  margin: auto;
  padding: 30px 18px 18px;
  text-align: center;
  background: radial-gradient(ellipse at top, #325444, #0c201e 78%);
  border: 1px solid #b4e99185;
  color: white;
  border-radius: 26px;
  box-shadow: 0 12px 60px #0009;
}
.ringing::backdrop {
  background: #04120fc2;
  backdrop-filter: blur(4px);
}
.ringIcon {
  margin: 0 auto 20px;
  display: grid;
  place-items: center;
  width: 68px;
  height: 68px;
  border-radius: 50%;
  background: #dbfa95;
  color: #172818;
  animation: wave 1.4s infinite;
}
.ringIcon svg {
  animation: shake 1.05s infinite;
}
.ringLabel {
  color: #d9fa95;
  font-size: 13px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 1.6px;
}
.ringing h2 {
  margin: 6px 0;
  font-size: 29px;
  overflow-wrap: anywhere;
}
.place {
  font-size: 15px;
  color: #c2d6ca;
}
.choices {
  display: flex;
  gap: 10px;
  margin-top: 22px;
}
.choices button {
  flex: 1;
  background: #a83440;
  color: white;
  font-size: 16px;
  font-weight: 700;
  min-height: 54px;
  border: 0;
  border-radius: 16px;
  padding: 8px;
}
.choices button:last-child {
  background: #d9fa95;
  color: #122821;
}
@keyframes wave {
  from {
    box-shadow: 0 0 0 0 #c6ff8388;
  }
  to {
    box-shadow: 0 0 0 19px #c6ff8300;
  }
}
@keyframes shake {
  10%,
  30%,
  50% {
    transform: rotate(17deg);
  }
  20%,
  40% {
    transform: rotate(-17deg);
  }
  60%,
  100% {
    transform: rotate(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ringIcon,
  .ringIcon svg {
    animation: none;
  }
}
@media (max-height: 400px) {
  .ringing {
    padding: 16px;
  }
  .ringIcon {
    width: 46px;
    height: 46px;
    margin-bottom: 12px;
  }
  .choices {
    margin-top: 12px;
  }
}
.handset {
  position: relative;
}
.handset kbd {
  position: absolute;
  bottom: -3px;
  right: -3px;
  border-radius: 5px;
  padding: 2px 4px;
  background: #d9ef9a;
  color: #10231f;
  font: bold 12px monospace;
}
@media (pointer: coarse) {
  .handset kbd {
    display: none;
  }
}
.handset b {
  position: absolute;
  top: -5px;
  right: -4px;
  background: #d7ed95;
  color: #14251e;
  border-radius: 20px;
  padding: 2px 6px;
  font-size: 12px;
}
.messageAlert {
  --accent: #d9ef9a;
  position: fixed;
  z-index: 16;
  top: calc(env(safe-area-inset-top) + 76px);
  right: max(16px, env(safe-area-inset-right));
  width: min(360px, calc(100vw - 32px));
  border-radius: 18px;
  overflow: hidden;
  background: linear-gradient(120deg, #203e37fa, #10201ff7);
  border: 1px solid #ffffff36;
  box-shadow: 0 10px 32px #0005;
  pointer-events: auto;
}
.pickup {
  --accent: #ffd18b;
  background: linear-gradient(120deg, #483521fa, #211f1bf7);
}
.messageAlert .card {
  width: 100%;
  display: grid;
  grid-template-columns: 32px minmax(0, 1fr);
  gap: 3px 9px;
  text-align: left;
  background: none;
  border: 0;
  color: white;
  padding: 13px 15px;
  white-space: normal;
  font: 14px/1.35 system-ui;
}
.card svg {
  grid-row: 1/3;
  align-self: center;
  color: var(--accent);
}
.sender {
  font-weight: 750;
  font-size: 16px;
  margin-right: 28px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.kind,
.reply {
  color: var(--accent);
  font-weight: 650;
  font-size: 13px;
}
.excerpt,
.reply {
  grid-column: 2;
  margin-top: 4px;
}
.excerpt {
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
  overflow-wrap: anywhere;
}
.messageAlert .dismiss {
  position: absolute;
  top: 0;
  right: 0;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 0;
  background: none;
  color: white;
  font-size: 22px;
}
.messageAlert:after {
  content: '';
  position: absolute;
  left: 0;
  bottom: 0;
  background: var(--accent);
  height: 3px;
  width: 100%;
  transform-origin: left;
  animation: countdown 7s linear forwards;
}
@keyframes countdown {
  to {
    transform: scaleX(0);
  }
}
@keyframes ping {
  35% {
    transform: scale(1.45) rotate(-12deg);
  }
  70% {
    transform: rotate(9deg);
  }
}
.handset b,
.card svg {
  animation: ping 0.5s ease-out;
}
.slide-enter-active,
.slide-leave-active {
  transition:
    transform 0.28s ease-out,
    opacity 0.22s;
}
.slide-enter-from,
.slide-leave-to {
  opacity: 0;
  transform: translateY(-16px) scale(0.96);
}
@media (max-width: 600px) and (orientation: portrait) {
  :global(body.forest .messageAlert) {
    top: auto;
    bottom: calc(165px + env(safe-area-inset-bottom));
  }
}
@media (max-height: 500px) and (orientation: landscape) {
  .messageAlert {
    right: 50%;
    translate: 50% 0;
    width: min(330px, 49vw);
    top: calc(66px + env(safe-area-inset-top));
  }
}
@media (prefers-reduced-motion: reduce) {
  .slide-enter-active,
  .slide-leave-active {
    transition: none;
  }
  .handset b,
  .card svg,
  .messageAlert:after {
    animation: none;
  }
}
.callNotice {
  position: fixed;
  top: calc(env(safe-area-inset-top) + 72px);
  left: 50%;
  transform: translateX(-50%);
  z-index: 16;
  max-width: min(86vw, 410px);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  padding: 12px 18px;
  background: #dcf69b;
  color: #19281e;
  border-radius: 18px;
}
.phone {
  margin: auto;
  padding: 0;
  width: min(408px, 94vw);
  max-height: 92dvh;
  background: #10231f;
  color: #f5fbef;
  border: 1px solid #ffffff36;
  border-radius: 24px;
  overscroll-behavior: contain;
}
.phone::backdrop {
  background: #07141380;
}
section {
  padding: 16px;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 10px;
}
.top,
.line,
form {
  display: flex;
  align-items: center;
  gap: 7px;
  justify-content: space-between;
}
.line {
  flex-wrap: wrap;
}
h2,
p {
  margin: 0;
}
small {
  display: block;
  color: #b1ccbf;
  font-size: 12px;
}
.phone button,
input {
  border: 0;
  border-radius: 12px;
  background: #263f37;
  color: #fff;
  min-height: 42px;
  padding: 9px 12px;
  font: 600 14px system-ui;
}
.phone button:disabled {
  opacity: 0.55;
}
input {
  flex: 1;
  min-width: 0;
  font-size: 16px;
  user-select: text;
}
.book,
.messages {
  overflow: auto;
  touch-action: pan-y;
  overscroll-behavior: contain;
}
.book {
  max-height: clamp(98px, 21dvh, 186px);
  display: grid;
  gap: 5px;
}
.book button {
  text-align: left;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  overflow-wrap: anywhere;
}
.book small {
  flex-shrink: 0;
  max-width: 48%;
}
.phone .chosen {
  background: #375848;
  box-shadow: inset 3px 0 #d9ef9a;
}
.phone .accent {
  background: #d9ef9a;
  color: #14251e;
}
.phone .end {
  background: #9e4440;
}
.messages {
  background: #091b17;
  border-radius: 12px;
  height: clamp(86px, 24dvh, 230px);
  padding: 10px;
}
p {
  padding: 7px 10px;
  width: fit-content;
  max-width: 87%;
  overflow-wrap: anywhere;
  background: #203934;
  border-radius: 11px;
  font-size: 14px;
  margin-bottom: 6px;
}
.mine {
  margin-left: auto;
  background: #305544;
}
@media (max-height: 500px) {
  section {
    grid-template-columns: 38% minmax(0, 1fr);
    padding: 10px;
  }
  .top,
  .book {
    grid-column: 1;
  }
  .book {
    grid-row: 2/6;
    max-height: 56dvh;
  }
  .messages,
  form,
  section > button,
  .line,
  section > small {
    grid-column: 2;
  }
  .messages {
    height: 25dvh;
  }
  .top {
    grid-row: 1;
  }
  .line {
    grid-row: auto;
  }
  .phone {
    width: 93vw;
  }
}
</style>
