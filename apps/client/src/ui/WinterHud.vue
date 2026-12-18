<script setup lang="ts">
import { useSession } from '../stores/session'
const session = useSession()
defineEmits<{ interact: []; replay: []; leave: [] }>()
</script>
<template>
  <div id="winter">
    <strong>Зимний лес</strong>
    <span id="rideHint">{{ session.hint }}</span>
    <button id="replay" @click="$emit('replay')">Повторить реплику</button>
    <div>
      <button id="mount" :hidden="!session.near" @click="$emit('interact')">
        {{ session.action }}
      </button>
      <button id="leaveForest" @click="$emit('leave')">Q · В село</button>
    </div>
  </div>
</template>
