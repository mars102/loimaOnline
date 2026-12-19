<script setup lang="ts">
import { ref, watch } from 'vue'
import { useSession } from '../stores/session'
const session = useSession()
const bag = ref<{ showModal(): void; close(): void }>()
watch(
  () => session.bag,
  (open) => (open ? bag.value?.showModal() : bag.value?.close()),
)
defineEmits<{
  bag: [action: 'take' | 'tea' | 'cook' | 'zoom' | 'close' | 'build' | 'eat' | 'gun' | 'axe']
  weapon: [action: 'drop' | 'pocket' | 'gun' | 'axe' | 'reload']
  fire: []
  aim: [value: boolean]
  hunt: []
  interact: []
  replay: []
  leave: []
}>()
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
      <button id="mount" :hidden="!session.near" @click="$emit('interact')">
        {{ session.action }}
      </button>
      <button id="bag" @click="$emit('bag', 'close')">I · Рюкзак</button>
      <button id="leaveForest" @click="$emit('leave')">Q · В село</button>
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
  <dialog ref="bag" class="backpack" @cancel.prevent="$emit('bag', 'close')">
    <div class="baghead">
      <b>СНАРЯЖЕНИЕ</b><span>♥ {{ session.health }} / 100</span>
    </div>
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
          session.shooting ? 'В руках' : session.hasGun ? session.ammo + ' / 2' : 'Не экипировано'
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
        }}<small>{{ session.holdingAxe ? 'В руках' : session.axe ? 'На поясе' : 'У будки' }}</small>
      </button>
    </div>
    <div class="baghead"><b>РЮКЗАК</b><span> I · Закрыть</span></div>
    <ul>
      <li v-for="item in session.supplies" :key="item">{{ item }}</li>
      <li>Дрова × {{ session.wood }}</li>
      <li v-for="i in Math.max(0, 5 - session.supplies.length)" :key="i"></li>
    </ul>
    <p>
      Озеро слева от тропы у знака. Бур и удочка на берегу. Чтобы подобрать рыбу со льда, положи
      удочку и подойди к улову. У костра можно приготовить улов. Добычу принимает Вера.
    </p>
    <button v-if="session.canTea" @click="$emit('bag', 'take')">Взять термос с мотособаки</button>
    <button v-if="session.tea" @click="$emit('bag', 'tea')">Выпить чай · {{ session.tea }}</button>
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
    <button @click="$emit('bag', 'close')">Закрыть</button>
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

.backpack {
  width: min(96vw, 540px);
  max-height: 92dvh;
  overflow: auto;
  background: #181d1bf7;
  color: #fff;
  border: 1px solid #fff3;
  border-radius: 20px;
  padding: 16px;
  line-height: 1.45;
}
.backpack::backdrop {
  background: #07101988;
}
.backpack ul {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 6px;
  list-style: none;
  padding: 0;
}
.backpack li {
  min-height: 50px;
  border: 1px solid #625e51;
  font-size: 13px;
  background: #ffffff09;
  padding: 10px;
  border-radius: 8px;
}
.backpack button {
  background: #e0c68e;
  color: #14251e;
  margin: 4px;
  padding: 12px;
}
.backpack button:disabled {
  opacity: 0.5;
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
.baghead,
.slots {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}
.baghead {
  color: #d7c592;
  font-size: 13px;
  letter-spacing: 1px;
}
.slots {
  margin: 12px 0 20px;
}
.slots button {
  margin: 0;
  flex: 1;
  background: repeating-linear-gradient(90deg, #ffffff06 0 1px, transparent 1px 32px), #252b28;
  color: #eee;
  border: 1px solid #666455;
  padding: 8px;
}
.slots svg {
  display: block;
  width: 100%;
  height: 68px;
}
.slots small {
  display: block;
  font-size: 11px;
  color: #dfcd9f;
}
.slots button[aria-pressed='true'],
#winter .gear button[aria-pressed='true'] {
  border-color: #d3d696;
  background: #495c36;
  color: white;
}
.backpack button:disabled svg {
  visibility: hidden;
}
.backpack p {
  font-size: 14px;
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
</style>
