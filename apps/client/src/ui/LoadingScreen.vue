<script setup lang="ts">
import { computed } from 'vue'
import { useSession } from '../stores/session'
const session = useSession()
const emit = defineEmits<{ start: [] }>()
const loading = computed(() => session.stage === 'loading')
const message = computed(() => {
  if (session.stage === 'failed') return 'Загрузить ещё раз'
  if (!loading.value) return 'Начать прогулку'
  return session.requested ? 'Запустим после загрузки…' : 'Загрузка…'
})
</script>
<template>
  <div id="intro" class="overlay">
    <div class="intro-box">
      <div class="eyebrow"><span class="dot"></span> ВИРТУАЛЬНАЯ ПРОГУЛКА</div>
      <h2>Село <br />Лойма<span>.</span></h2>
      <p>
        Зимний день на улице На Лальск. Пройдись по знакомым местам, от площадки у магазина до
        соседнего перекрёстка. Зайди внутрь остановки, чтобы прокатиться на мотособаке по зимнему
        лесу.
      </p>
      <div class="touch-help">Двигайся джойстиком слева. Для обзора веди пальцем по экрану.</div>
      <button type="button" id="start" class="primary" :aria-busy="loading" @click="emit('start')">
        <span aria-live="polite" id="startLabel"
          >{{ message
          }}<small v-if="loading && !session.requested">Нажмите для автозапуска</small></span
        >
      </button>
      <p class="note">
        Реконструкция по спутниковой карте и панорамам июля 2021 года. Здания, фасады и расстояния
        приблизительны.
      </p>
      <div id="err" role="alert">{{ session.notice }}</div>
    </div>
  </div>
</template>
