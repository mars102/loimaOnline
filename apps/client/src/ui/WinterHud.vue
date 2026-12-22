<script setup lang="ts">
import KitIcon from './KitIcon.vue'
import Lobby from './Lobby.vue'
import Identity from './Identity.vue'
import { profile } from '../stores/profile'
import { wardrobe, type Garment } from '../systems/Hunt'
import { computed, ref, watch } from 'vue'
import { useSession } from '../stores/session'
const session = useSession()
const connected = computed(() => !!profile.name && profile.visible)
const editing = ref(false)
const selected = ref('')
const items = computed(() => {
  const text = [...session.supplies]
  if (session.forest && session.wood) text.push('Дрова × ' + session.wood)
  if (session.forest && session.tea) text.push('Чай × ' + session.tea)
  return text.map((item) => {
    const [name, count] = item.split(' × ')
    return { name, count }
  })
})
const stats = computed<[string, number][]>(() => [
  ['Здоровье', session.health],
  ['Тепло', session.warmth],
  ['Сытость', session.satiety],
  ['Силы', session.stamina],
])
const detail = computed(() => {
  switch (selected.value) {
    case 'Дрова':
      return 'Для костра нужны три полена.'
    case 'Чай':
      return 'Термос с мотособаки. Выпей чай в лесу, чтобы согреться.'
    case 'Манок':
      return 'Выйди из будки и нажми F, чтобы позвать оленя.'
    case 'Водка «Талка»':
      return 'Отнеси Лёхе в лесную будку и обменяй на манок.'
    case 'Консервы':
      return 'В лесу восстанавливают здоровье и сытость.'
    case 'Шкуры':
      return 'Продай Вере в лавке.'
    default:
      return 'Приготовь у костра или продай Вере.'
  }
})
const bag = ref<{ showModal(): void; close(): void }>()
watch(
  () => session.bag,
  (open) => {
    editing.value = false
    selected.value = ''
    if (open) bag.value?.showModal()
    else bag.value?.close()
  },
)
defineEmits<{
  wear: [name: Garment]
  bag: [action: 'take' | 'tea' | 'cook' | 'zoom' | 'close' | 'build' | 'eat' | 'gun' | 'axe']
  weapon: [action: 'drop' | 'pocket' | 'gun' | 'axe' | 'reload']
  fire: []
  aim: [value: boolean]
  hunt: []
  phone: []
  interact: []
  tow: [board: boolean]
  replay: []
  leave: []
}>()
function toggleVisibility() {
  profile.visible = !profile.visible
  profile.network = ''
}
</script>
<template>
  <div class="frost" :style="{ opacity: Math.max(0, 1 - session.warmth / 42) }"></div>
  <div v-if="session.zoom" class="optics"></div>
  <div id="winter">
    <small class="vitals" :class="{ danger: session.warmth < 30 || session.satiety < 20 }"
      >♥ {{ session.health }} · {{ session.wet ? 'Мокро' : 'Тепло' }} {{ session.warmth }}% ·
      Сытость {{ session.satiety }}% · ⚡ {{ session.stamina }}</small
    >
    <strong>{{ session.shooting ? 'Двустволка · ЛКМ или пробел' : 'Зимний лес' }}</strong>
    <span id="rideHint">{{ session.hint }}</span>
    <div v-if="session.fishing && session.fishing !== 'Вываживание'" class="gear">
      <button @click="$emit('weapon', 'drop')">
        {{
          session.fishing === 'Улов'
            ? 'G · На лёд'
            : session.fishing === 'Бур'
              ? 'G · Положить бур'
              : 'G · Положить удочку'
        }}
      </button>
    </div>
    <div v-if="session.canEquip && (session.hasGun || session.axe)" class="gear">
      <button
        v-if="session.hasGun"
        :aria-pressed="session.shooting"
        @click="$emit('weapon', 'gun')"
      >
        1 · Ружьё
      </button>
      <button v-if="session.axe" :aria-pressed="session.holdingAxe" @click="$emit('weapon', 'axe')">
        2 · Топор
      </button>
      <button v-if="session.shooting" @click="$emit('weapon', 'drop')">G · Бросить</button>
    </div>
    <button v-if="session.huntLabel" id="hunt" @click="$emit('hunt')">
      {{ session.huntLabel }}
    </button>
    <button id="replay" @click="$emit('replay')">Повторить реплику</button>
    <div class="forest-actions">
      <div v-if="session.hitch || session.canSit" class="tow-actions">
        <button v-if="session.hitch" @click="$emit('tow', false)">T · {{ session.hitch }}</button>
        <button v-if="session.canSit" @click="$emit('tow', true)">X · Сесть в сани</button>
      </div>
      <button id="mount" :hidden="!session.near" @click="$emit('interact')">
        {{ session.action }}
      </button>
      <button id="bag" @click="$emit('bag', 'close')">I · Рюкзак</button>
      <button id="leaveForest" @click="$emit('leave')">В село</button>
    </div>
  </div>
  <button
    v-if="session.shooting"
    id="reload"
    class="ammo"
    :class="{ empty: !session.ammo }"
    :disabled="session.reloading || session.ammo === 2"
    @click="$emit('weapon', 'reload')"
  >
    <i v-for="i in 2" :key="i" :class="{ loaded: i <= session.ammo }"></i>
    {{ session.reloading ? 'Заряжаю…' : session.ammo === 2 ? '2 / 2' : 'R · Зарядить' }}
  </button>
  <button
    v-if="session.shooting"
    id="aim"
    :aria-pressed="session.aiming"
    @click="$emit('aim', !session.aiming)"
  >
    Прицел
  </button>
  <button v-if="session.shooting" :disabled="session.reloading" id="fire" @click="$emit('fire')">
    Огонь
  </button>
  <div class="trophy" role="status" v-if="session.celebrating">★ Охотник Лоймы</div>
  <dialog
    ref="bag"
    class="pack"
    aria-label="Инвентарь"
    @cancel.prevent="editing ? (editing = false) : $emit('bag', 'close')"
  >
    <div class="top">
      <b>ЛОЙМА <i>/</i> ИНВЕНТАРЬ</b><strong>{{ session.balance }} ₽</strong
      ><button aria-label="Закрыть" @click="$emit('bag', 'close')">✕</button>
    </div>
    <div class="scroll">
      <Identity v-if="editing" @done="editing = false" />
      <template v-else>
        <div class="owner">
          <div class="portrait">{{ (profile.name || 'Г')[0].toUpperCase() }}</div>
          <div>
            <small>{{ profile.vk ? 'ВК' : profile.name ? 'ПРОФИЛЬ' : 'ГОСТЬ' }}</small>
            <h2>{{ profile.name || 'Гость' }}</h2>
            <small v-if="profile.vkName && profile.nickname">@{{ profile.nickname }}</small>
            <small>{{ profile.status || 'Сохранение на устройстве' }}</small>
          </div>
          <button v-if="profile.name" @click="editing = true">Имя</button>
          <div v-if="profile.name" class="privacy">
            <button
              v-if="!session.forest"
              :aria-pressed="profile.visible"
              @click="toggleVisibility"
            >
              {{ profile.visible ? 'Скрыться' : 'Показаться в селе' }}
            </button>
            <small>{{
              profile.visible
                ? session.insideShop
                  ? 'Видимость только на улице'
                  : profile.network || 'Подключение…'
                : profile.network || 'Скрыт · другим будут видны персонаж и имя'
            }}</small>
          </div>
        </div>
        <Lobby v-if="profile.name && !session.forest" />
        <div class="metrics" v-if="session.forest">
          <div v-for="[label, n] in stats" :key="label">
            <small>{{ label }} · {{ n }}</small
            ><meter min="0" max="100" :value="n"></meter>
          </div>
        </div>
        <div class="columns">
          <section>
            <h3>Экипировка</h3>
            <div class="clothes">
              <button
                v-for="{ name } in wardrobe"
                :key="name"
                :disabled="!session.owned.includes(name)"
                :aria-pressed="session.worn.includes(name)"
                @click="$emit('wear', name)"
              >
                <KitIcon :name="name" />{{ name
                }}<small>{{
                  session.worn.includes(name)
                    ? 'Снять'
                    : session.owned.includes(name)
                      ? 'Надеть'
                      : 'На рынке'
                }}</small>
              </button>
            </div>
            <template v-if="session.forest">
              <div class="slots">
                <button
                  :disabled="!session.hasGun || !session.canEquip"
                  :aria-pressed="session.shooting"
                  @click="$emit('bag', 'gun')"
                >
                  <small>1 · Основное</small>
                  <svg viewBox="0 0 160 66" aria-hidden="true">
                    <g transform="rotate(-16 80 33)">
                      <path fill="#99633c" d="M9 34L42 25H64L62 36L41 37L10 51Z" />
                      <path fill="#a2aaa8" d="M55 22H152V29H55Z" />
                      <path fill="#505858" d="M62 27H152V31H62Z" />
                      <path fill="#c98547" d="M74 30H116L110 37H74Z" />
                      <path fill="#777e7a" d="M49 24H75V37H49Z" />
                      <circle cx="66" cy="19" r="6" fill="none" stroke="#adad9f" stroke-width="3" />
                    </g>
                  </svg>
                  {{ session.hasGun ? 'Двустволка' : 'Пусто'
                  }}<small>{{
                    session.shooting
                      ? 'В руках'
                      : session.hasGun
                        ? session.ammo + ' / 2'
                        : 'Не экипировано'
                  }}</small>
                </button>
                <button
                  :disabled="!session.axe || !session.canEquip"
                  :aria-pressed="session.holdingAxe"
                  @click="$emit('bag', 'axe')"
                >
                  <small>2 · Вспомогательное</small>
                  <svg viewBox="0 0 160 66" aria-hidden="true">
                    <path d="M33 59L110 13" stroke="#bd8249" stroke-width="9" />
                    <path d="M33 59L52 48" stroke="#a34026" stroke-width="10" />
                    <path fill="#808b91" d="M84 9L97 3L109 17L136 23L111 47L99 24Z" />
                    <path fill="#d9e3e1" d="M111 47L136 23L141 27L115 53Z" />
                  </svg>
                  {{ session.axe ? 'Топор' : 'Пусто'
                  }}<small>{{
                    session.holdingAxe ? 'В руках' : session.axe ? 'На поясе' : 'У будки'
                  }}</small>
                </button>
              </div>
            </template>
            <p v-else>
              Одежду можно купить на рынке. Нажми на купленную вещь, чтобы надеть или снять её.
            </p>
          </section>
          <section>
            <h3>
              Рюкзак <small>{{ items.length + 1 }} поз.</small>
            </h3>
            <div class="items">
              <button
                class="packPhone"
                :disabled="!connected"
                @click="$emit('phone')"
                aria-label="Открыть телефон"
                aria-keyshortcuts="P"
              >
                <svg viewBox="0 0 64 64" aria-hidden="true">
                  <g transform="rotate(10 32 32)">
                    <rect
                      x="17"
                      y="3"
                      width="30"
                      height="58"
                      rx="6"
                      fill="#192628"
                      stroke="#dcf0a3"
                      stroke-width="2"
                    />
                    <rect x="20" y="10" width="24" height="41" rx="2" fill="#46786b" />
                    <path d="M20 43 29 28 34 36 39 30 44 41V51H20Z" fill="#173832" />
                    <circle cx="36" cy="21" r="5" fill="#ffda91" />
                    <path
                      d="M28 7h8M30 56h4"
                      stroke="#dcf0a3"
                      stroke-width="2"
                      stroke-linecap="round"
                    />
                  </g>
                </svg>
                Телефон <kbd>P</kbd>
              </button>
              <button
                v-for="entry in items"
                :key="entry.name"
                :aria-pressed="selected === entry.name"
                @click="selected = entry.name"
              >
                <KitIcon :name="entry.name" /><b v-if="entry.count">×{{ entry.count }}</b
                >{{ entry.name }}
              </button>
              <div
                v-for="i in Math.max(0, 5 - items.length)"
                :key="i"
                class="empty"
                aria-hidden="true"
              >
                +
              </div>
            </div>
            <p v-if="!connected">Телефон доступен в сетевой игре после входа в профиль.</p>
            <p v-else-if="!items.length">Нажми на телефон, чтобы позвонить или написать игрокам.</p>
            <p v-else-if="selected">{{ selected }} · {{ detail }}</p>
            <p v-else>Выбери предмет, чтобы узнать, где его использовать.</p>
            <b v-if="session.payout" class="price">Добыча на продажу · {{ session.payout }} ₽</b>
          </section>
        </div>
        <div class="actionsBag" v-if="session.forest">
          <button v-if="session.canTea" @click="$emit('bag', 'take')">
            Взять термос с мотособаки
          </button>
          <button v-if="session.tea" @click="$emit('bag', 'tea')">
            Выпить чай · {{ session.tea }}
          </button>
          <button v-if="session.canCook" @click="$emit('bag', 'cook')">Приготовить и съесть</button>
          <button v-if="session.canEquip || session.zoom" @click="$emit('bag', 'zoom')">
            {{ session.zoom ? 'Убрать бинокль' : 'Бинокль ×3,5' }} · B
          </button>
          <button
            v-if="session.food"
            :disabled="session.health >= 100 && session.satiety >= 100"
            @click="$emit('bag', 'eat')"
          >
            Съесть консервы · +40
          </button>
          <p>
            {{
              !session.axe
                ? 'Топор в чурке справа от будки.'
                : session.wood < 3
                  ? 'Возьми топор в руки и нажми E у дерева.'
                  : session.canBuild
                    ? 'Костёр появится перед тобой.'
                    : 'Костёр можно развести на улице пешком вне боя.'
            }}
          </p>
          <button :disabled="!session.canBuild" @click="$emit('bag', 'build')">
            Развести костёр · 3 полена
          </button>
        </div>
        <button class="return" @click="$emit('bag', 'close')">Вернуться в игру</button>
      </template>
    </div>
  </dialog>
</template>
<style scoped>
.vitals {
  color: #daf3ff;
  font-size: 12px;
  display: block;
}
@media (orientation: landscape) and (max-height: 520px) {
  .vitals {
    position: fixed;
    top: calc(var(--t) + 46px);
    left: var(--l);
    pointer-events: none;
    background: #102431c9;
    padding: 5px;
    border-radius: 6px;
    z-index: 3;
    font-size: 10px;
  }
}
.danger {
  color: #ff9978;
}
.frost,
.optics {
  position: fixed;
  inset: 0;
  pointer-events: none;
  display: none;
}
:global(body.forest .frost),
:global(body.forest .optics) {
  display: block;
}
.frost {
  box-shadow: inset 0 0 12vmin 4vmin #cdf5ff;
}
.optics {
  background: radial-gradient(ellipse at center, transparent 46%, #03090bdf 57%);
}

.pack {
  width: min(960px, 96vw);
  max-width: 96vw;
  max-height: 94dvh;
  color: #e8ede8;
  background: linear-gradient(135deg, #203138, #10191d 63%);
  border: 1px solid #536365;
  border-radius: 12px;
  padding: 0;
  box-shadow: 0 24px 80px #0008;
  font:
    14px/1.35 Arial,
    sans-serif;
}
.pack[open] {
  display: flex;
  flex-direction: column;
}
.pack::backdrop {
  background: #050d12bb;
  backdrop-filter: blur(4px);
}
.scroll {
  padding: 18px;
  overflow: auto;
  overscroll-behavior: contain;
}
.top,
.owner,
.actionsBag,
.metrics,
.slots {
  display: flex;
  gap: 10px;
  align-items: center;
}
.top {
  padding: 9px 16px;
  border-bottom: 1px solid #56605f;
  background: #10181ce6;
  letter-spacing: 1.6px;
}
.top strong,
.price,
.top i {
  color: #f4c278;
}
.top strong {
  margin-left: auto;
  font: bold 18px monospace;
}
.pack button {
  min-height: 44px;
  background: #243338;
  border: 1px solid #506066;
  padding: 9px 12px;
  border-radius: 6px;
  color: #e4e9e9;
  touch-action: manipulation;
}
.pack button:hover:not(:disabled),
.pack button[aria-pressed='true'] {
  border-color: #e4b56e;
  background: #463d2f;
  color: #ffdca4;
}
.pack button:disabled {
  opacity: 0.55;
  cursor: default;
}
.pack small {
  color: #a7babf;
  font-size: 12px;
  display: block;
}
.owner {
  flex-wrap: wrap;
}
.portrait {
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #dbb672, #937348);
  width: 54px;
  height: 58px;
  clip-path: polygon(0 0, 100% 0, 100% 80%, 50% 100%, 0 80%);
  font: bold 26px Georgia;
  color: #202526;
}
.owner h2 {
  margin: 0;
  font-size: 21px;
  overflow-wrap: anywhere;
}
.owner > div:nth-child(2) {
  flex: 1;
  min-width: 110px;
}
.privacy {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.privacy small {
  max-width: 170px;
}
.metrics {
  margin-top: 16px;
  flex-wrap: wrap;
}
.metrics div {
  flex: 1;
  min-width: 110px;
}
meter {
  width: 100%;
  height: 10px;
}
.columns {
  display: grid;
  grid-template-columns: 1fr 1.18fr;
  gap: 22px;
}
.pack h3 {
  display: flex;
  justify-content: space-between;
  font-size: 12px;
  letter-spacing: 1.8px;
  text-transform: uppercase;
  color: #b5c5c6;
  border-bottom: 1px solid #485658;
  padding-bottom: 8px;
  margin: 17px 0 10px;
}
.items,
.clothes {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.items button,
.clothes button,
.empty,
.slots button {
  position: relative;
  background: radial-gradient(ellipse at 50% 40%, #39474a, #192428);
  padding: 7px 3px;
  border: 1px solid #495858;
  border-bottom: 2px solid #728782;
  font-size: 13px;
}
.items .packPhone {
  background: linear-gradient(145deg, #34574c, #172d29);
  border-color: #b9da7f;
  color: #e3f7ac;
  font-weight: 700;
}
.packPhone kbd {
  position: absolute;
  top: 5px;
  right: 5px;
  background: #d9ef9a;
  color: #152720;
  border-radius: 5px;
  padding: 3px 6px;
  font: bold 14px monospace;
}
.packPhone:disabled {
  opacity: 0.6;
}
.empty {
  display: grid;
  place-items: center;
  background: #10191d77;
  min-height: 76px;
  color: #506262;
  border: 1px dashed #35494b;
  border-radius: 6px;
}
.pack svg {
  display: block;
  width: 100%;
  height: 58px;
  filter: drop-shadow(0 6px 4px #0006);
}
.items b {
  position: absolute;
  top: 3px;
  right: 5px;
  color: #f7ce8c;
  font: bold 13px monospace;
}
.slots {
  margin-top: 10px;
}
.slots button {
  flex: 1;
}
.pack p {
  color: #bac9c9;
  font-size: 13px;
  margin: 10px 0;
}
.actionsBag {
  margin-top: 12px;
  flex-wrap: wrap;
}
.actionsBag p {
  flex-basis: 100%;
}
.pack .return {
  margin-top: 16px;
  background: #e8c278;
  color: #19232b;
  font-weight: bold;
  width: 100%;
}
@media (max-width: 680px) {
  .columns {
    grid-template-columns: 1fr;
    gap: 0;
  }
  .scroll {
    padding: 12px;
  }
  .top {
    font-size: 11px;
    padding: 6px 9px;
    letter-spacing: 1px;
  }
  .top strong {
    font-size: 15px;
  }
  .privacy {
    width: 100%;
  }
  .privacy small {
    flex: 1;
  }
  .pack svg {
    height: 46px;
  }
}
#winter #bag {
  padding: 9px 8px;
}
#winter {
  max-width: 96vw;
}
#rideHint {
  white-space: normal;
}
#reload {
  pointer-events: auto;
  min-height: 44px;
  z-index: 4;
  touch-action: manipulation;
}
#reload.empty {
  background: #a13b21;
  color: white;
}
#winter .gear button[aria-pressed='true'] {
  border-color: #d3d696;
  background: #495c36;
  color: white;
}
#winter .gear {
  flex-wrap: wrap;
  justify-content: center;
}
#winter .gear button {
  padding: 9px 7px;
}
@media (max-width: 550px) {
  #reload {
    bottom: calc(148px + env(safe-area-inset-bottom));
  }
}
@media (max-width: 550px) {
  #reload {
    padding: 7px;
    gap: 4px;
    font-size: 12px;
  }
  #aim {
    right: 12px;
    bottom: calc(118px + env(safe-area-inset-bottom));
  }
}
@media (max-width: 359px) {
  #reload {
    bottom: calc(172px + env(safe-area-inset-bottom));
  }
}
.tow-actions {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 4px;
}
@media (orientation: landscape) and (pointer: coarse),
  (orientation: landscape) and (max-height: 520px) {
  .tow-actions {
    position: fixed;
    right: var(--r);
    bottom: calc(var(--b) + 77px);
    flex-direction: column;
  }
  #winter .tow-actions button {
    position: static;
  }
}
</style>
