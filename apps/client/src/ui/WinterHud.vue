<script setup lang="ts">
import { useSession } from '../stores/session'
const session = useSession()
defineEmits<{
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
</template>
