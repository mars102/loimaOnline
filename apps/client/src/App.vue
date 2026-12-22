<script setup lang="ts">
import { onMounted, shallowRef } from 'vue'
import { profile, restoreProfile } from './stores/profile'
import LoadingScreen from './ui/LoadingScreen.vue'
import ShopCounter from './ui/ShopCounter.vue'
import Phone from './ui/Phone.vue'
import WinterHud from './ui/WinterHud.vue'
import { displaySettings } from './stores/display'
import { useSession } from './stores/session'
import { unlockMovement } from './systems/MovementAudio'
import { loadGame } from './core/AssetManager'
const session = useSession()
const phone = shallowRef<InstanceType<typeof Phone>>()
displaySettings(session)
const game = shallowRef<Awaited<ReturnType<typeof loadGame>>>()
function play() {
  unlockMovement()
  if (session.stage === 'failed') return location.reload()
  if (!game.value) {
    session.requested = true
    return
  }
  game.value.start()
  session.stage = 'playing'
}
onMounted(async () => {
  try {
    await restoreProfile()
    game.value = await loadGame()
    session.stage = 'ready'
    if (session.requested && (!profile.vk || profile.nickname)) play()
  } catch (error) {
    console.error(error)
    session.stage = 'failed'
    session.notice = 'Не удалось загрузить игру. Проверьте соединение и повторите попытку.'
  }
})
</script>
<template>
  <div id="world" aria-label="Трёхмерная прогулка по Лойме"></div>
  <output v-if="session.monitor && session.stage === 'playing'" id="perf">{{
    session.metrics
  }}</output>
  <div class="vignette"></div>
  <header>
    <div class="brand">
      <div class="mark">Л</div>
      <div>
        <h1>ЛОЙМА <span>3D</span></h1>
        <p>Республика Коми · Прилузский район</p>
      </div>
    </div>
    <div class="tools">
      <Phone
        ref="phone"
        v-if="session.stage === 'playing' && profile.visible && profile.name"
        :key="profile.room"
        @open="game?.releaseControls()"
      />
      <button
        v-if="!session.forest"
        id="villageBag"
        title="Рюкзак · I"
        aria-label="Рюкзак"
        @click="game?.backpack()"
      >
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.7"
        >
          <path d="M9 5V3h6v2M5 10a7 6 0 0 1 14 0v11H5zM8 21v-8h8v8M8 16h8M3 12v7m18-7v7" /></svg
        ><span>Рюкзак · I</span>
      </button>
      <button
        v-if="session.riding"
        id="viewMode"
        type="button"
        :aria-pressed="session.thirdPerson"
        title="Сменить вид (V)"
        @click="game?.toggleCamera()"
      >
        {{ session.thirdPerson ? '1-е' : '3-е' }}<span> лицо</span>
      </button>
      <button
        id="torch"
        type="button"
        aria-label="Фонарик"
        :aria-pressed="session.torch"
        :title="session.torch ? 'Выключить фонарик (L)' : 'Включить фонарик (L)'"
        @click="session.torch = !session.torch"
      >
        <svg
          width="23"
          height="23"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.8"
          stroke-linecap="round"
          stroke-linejoin="round"
          aria-hidden="true"
        >
          <path d="M3 17 10 10 11 6 18 13 14 14 7 21Z M9 11 13 15 M12 7 17 12" />
          <path v-if="session.torch" d="M16 5 17 2 M19 7 22 4 M20 10 23 9" /></svg
        ><span>Фонарик · L</span>
      </button>
      <button id="places" aria-expanded="false">Места</button
      ><button id="info" title="О проекте">ⓘ <span>О проекте</span></button
      ><button id="full" title="Полноэкранный режим">⛶</button>
    </div>
  </header>
  <button
    v-if="session.stage === 'playing' && session.purchase"
    id="purchase"
    :disabled="!session.purchase.startsWith('F')"
    @click="game?.huntAction()"
  >
    {{ session.purchase }}
  </button>
  <output id="marketSpeech" aria-live="polite"></output>
  <ShopCounter v-if="session.shopping && game" :game="game" />
  <WinterHud
    @phone="phone?.show()"
    @bag="game?.backpack($event)"
    @wear="game?.wear($event)"
    @aim="game?.aim($event)"
    @hunt="game?.huntAction()"
    @weapon="game?.weapon($event)"
    @fire="game?.fire()"
    @interact="game?.interact()"
    @tow="game?.tow($event)"
    @replay="game?.replay()"
    @leave="game?.leaveForest()"
  />
  <div id="crosshair"></div>
  <div class="map-panel">
    <div class="map-head">
      <span>Центр села</span><button id="mapToggle" title="Скрыть карту">−</button>
    </div>
    <div id="mapWrap">
      <canvas id="map" width="260" height="260" aria-label="Схема участка"></canvas>
      <div class="map-foot"><span>↑ С · 200 × 200 м</span><span>Схема</span></div>
    </div>
  </div>
  <div class="location">
    <span class="dot"></span>
    <div>
      <b id="location">Улица На Лальск</b><small id="coords">60.54948° N · 48.80998° E</small>
    </div>
  </div>
  <div class="controlbar">
    <span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> Ходьба</span
    ><span><kbd>Shift</kbd> Бег</span><span><kbd>Space</kbd> Прыжок</span
    ><span><kbd>Мышь</kbd> Обзор</span><button id="streetView">← От лавки</button
    ><button id="rightView">От лавки →</button><button id="junctionView">Перекрёсток</button
    ><button id="hollowView">Низина</button><button id="schoolView">Школа</button
    ><button id="bankView">Сбербанк</button><button id="memorialView">Мемориал</button
    ><button id="stopView">Остановка</button><button id="reset">↺ К магазину</button>
  </div>
  <div id="touch">
    <div id="stick" aria-label="Джойстик движения"><i></i></div>
    <div class="actions">
      <button data-key="ShiftLeft">Бег</button><button data-key="Space">Прыжок</button>
    </div>
  </div>
  <LoadingScreen
    v-show="session.stage !== 'playing'"
    :class="{ hidden: session.stage === 'playing' }"
    @start="play"
  />
  <div id="about" class="overlay hidden">
    <section class="about-box">
      <button id="close" class="close">×</button>
      <div class="eyebrow">О ПРОЕКТЕ</div>
      <h2>Лойма · Настройки</h2>
      <div class="display-settings">
        <label
          >Время суток<select v-model="session.period">
            <option value="auto">Смена дня и ночи</option>
            <option value="day">День</option>
            <option value="night">Ночь</option>
          </select></label
        >
        <label
          >Погода<select v-model="session.forecast">
            <option value="auto">Переменная</option>
            <option value="clear">Ясно</option>
            <option value="storm">Метель</option>
            <option value="fog">Туман</option>
          </select></label
        >
        <label
          >Графика<select v-model="session.quality">
            <option value="auto">Авто</option>
            <option value="low">Экономная</option>
            <option value="normal">Средняя</option>
            <option value="high">Высокая</option>
            <option value="ultra">Ультра</option>
          </select></label
        >
        <label>Статистика · F3<input type="checkbox" v-model="session.monitor" /></label
        ><label>Фонарик · L<input v-model="session.torch" type="checkbox" /></label>
      </div>
      <p>
        Участок 200 × 200 м вокруг 60.5494782, 48.8099753. Схема дороги и характер построек основаны
        на просмотренной спутниковой карте и Google Street View (июль 2021).
      </p>
      <p>
        <strong>Что приблизительно:</strong> габариты, фасады, растительность, точное расположение
        магазина, мелкие объекты и рельеф. Фасад магазина-лавки воссоздан по панораме июля 2021
        года. Размеры и текст табличек приблизительны.
      </p>
      <p>Справа от лесной будки ищи на снегу следы медведя.</p>
      <a
        href="https://www.google.com/maps/@60.5494782,48.8099753,265m/data=!3m1!1e3"
        target="_blank"
        rel="noopener"
        >Открыть исходную карту</a
      ><a href="./licenses/LeePerrySmith.txt" target="_blank" rel="noopener"
        >3D-скан лица · Lee Perry-Smith (CC BY 3.0)</a
      ><button id="resume" class="primary">Вернуться к прогулке</button>
    </section>
  </div>
</template>

<style scoped>
:global(body.on-bus .controlbar),
:global(body.indoors #viewMode) {
  display: none;
}
@media (max-width: 820px) {
  #viewMode {
    position: fixed;
    left: 12px;
    top: 76px;
    padding: 0;
  }
}
#marketSpeech:not(:empty) {
  position: fixed;
  top: 24%;
  left: 50%;
  transform: translateX(-50%);
  width: max-content;
  max-width: min(90vw, 540px);
  background: #11201bea;
  color: #fff5da;
  border-radius: 12px;
  padding: 9px 14px;
  font-size: clamp(14px, 2vw, 18px);
  text-align: center;
  z-index: 12;
  pointer-events: none;
}
@media (pointer: coarse), (max-width: 820px), (max-height: 520px) {
  #viewMode {
    font-size: 15px;
    white-space: nowrap;
  }
  #marketSpeech:not(:empty) {
    top: calc(126px + env(safe-area-inset-top));
    max-width: 80vw;
  }
}
@media (max-height: 520px) and (orientation: landscape) {
  #marketSpeech:not(:empty) {
    top: auto;
    bottom: calc(10px + env(safe-area-inset-bottom));
    max-width: 50vw;
    font-size: 13px;
  }
}
</style>
