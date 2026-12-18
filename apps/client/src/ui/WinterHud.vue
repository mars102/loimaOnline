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
  bag: [action: 'close' | 'build' | 'eat' | 'equip']
  weapon: [action: 'drop' | 'pocket']
  fire: []
  aim: [value: boolean]
  hunt: []
  interact: []
  replay: []
  leave: []
}>()
</script>
<template>
  <div id="winter">
    <strong>{{ session.shooting ? 'Двустволка · ЛКМ или пробел' : 'Зимний лес' }}</strong>
    <span id="rideHint">{{ session.hint }}</span>
    <div v-if="session.carrying" class="gear">
      <button @click="$emit('weapon', 'pocket')">
        {{ session.shooting ? 'H · Убрать' : 'H · Достать' }}
      </button>
      <button @click="$emit('weapon', 'drop')">G · Бросить</button>
    </div>
    <button v-if="session.huntLabel" id="hunt" @click="$emit('hunt')">
      {{ session.huntLabel }}
    </button>
    <button id="replay" @click="$emit('replay')">Повторить реплику</button>
    <div>
      <button id="mount" :hidden="!session.near" @click="$emit('interact')">
        {{ session.action }}
      </button>
      <button id="bag" @click="$emit('bag', 'close')">I · Рюкзак</button>
      <button id="leaveForest" @click="$emit('leave')">Q · В село</button>
    </div>
  </div>
  <div v-if="session.shooting" class="ammo" role="status">
    <i v-for="i in 2" :key="i" :class="{ loaded: i <= session.ammo }"></i>
    {{ session.reloading ? 'Перезарядка…' : session.ammo + ' / 2' }}
  </div>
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
    <h2>Рюкзак</h2>
    <strong>Здоровье · {{ session.health }} / 100</strong>
    <ul>
      <li v-for="item in session.supplies" :key="item">{{ item }}</li>
      <li>Дрова × {{ session.wood }}</li>
    </ul>
    <button v-if="session.food" :disabled="session.health >= 100" @click="$emit('bag', 'eat')">
      Съесть консервы · +40
    </button>
    <button v-if="session.carrying" @click="$emit('bag', 'equip')">
      {{ session.shooting ? 'Убрать ружьё' : 'Достать ружьё' }}
    </button>
    <p>
      {{
        !session.axe
          ? 'Топор в чурке справа от будки.'
          : session.wood < 3
            ? 'Подойди к дереву и нажми E. Каждое дерево даёт одно полено.'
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
.backpack {
  width: min(92vw, 400px);
  background: #142b36f7;
  color: #fff;
  border: 1px solid #fff3;
  border-radius: 20px;
  padding: 22px;
  line-height: 1.45;
}
.backpack::backdrop {
  background: #07101988;
}
.backpack ul {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  list-style: none;
  padding: 0;
}
.backpack li {
  background: #ffffff14;
  padding: 10px;
  border-radius: 8px;
}
.backpack button {
  background: #cef18d;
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
</style>
