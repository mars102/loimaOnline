<script setup lang="ts">
defineProps<{ name: string }>()
</script>
<template>
  <svg
    viewBox="0 0 80 64"
    aria-hidden="true"
    fill="#68847d"
    stroke="#d7ddc9"
    stroke-width="1.5"
    stroke-linejoin="round"
  >
    <g v-if="name === 'Шуба'">
      <path fill="#915538" d="M27 8 8 19 3 48 16 51 24 31 20 57H60L56 31 64 51 77 48 72 19 53 8Z" />
      <path fill="#e1c89b" d="M26 7 32 4H48L54 7 40 27Z M21 51H59V57H21Z" />
      <path d="M40 27V51 M23 39l11 4 M57 39l-11 4" />
    </g>
    <g v-else-if="name === 'Варежки'" fill="#b64635">
      <path
        d="M14 54 8 22Q9 5 25 10L32 27Q43 18 37 37L31 49Z M66 54 72 22Q71 5 55 10L48 27Q37 18 43 37L49 49Z"
      />
      <path stroke-width="6" d="M13 51 32 46M67 51 48 46" />
    </g>
    <g v-else-if="name === 'Носки'">
      <path
        v-for="i in [0, 22]"
        :key="i"
        :transform="'translate(' + i + ' 0)'"
        fill="#994638"
        d="M25 8H45V43L23 56Q9 60 8 47L25 34Z M25 13H45V20H25Z"
      />
    </g>
    <g v-else-if="name.startsWith('Водка')">
      <path d="M35 5H45V19L53 27V58H27V27L35 19Z" />
      <path fill="#c6bf99" d="M27 32H53V48H27Z" />
      <path d="M35 10H45M30 38H50" />
    </g>
    <g v-else-if="name === 'Консервы'">
      <path d="M19 18H61V50Q40 60 19 50Z" />
      <ellipse cx="40" cy="18" rx="21" ry="6" />
      <path fill="#ae4a34" d="M19 26Q40 32 61 26V43Q40 50 19 43Z" />
      <path d="M30 36H50" />
    </g>
    <path
      v-else-if="name === 'Мясо'"
      fill="#bc5447"
      d="M12 37Q8 9 44 12Q74 16 67 33Q59 51 35 53Q18 53 12 37ZM24 27Q26 16 36 25Q39 36 24 27Z"
    />
    <path
      v-else-if="name === 'Шкуры'"
      fill="#915538"
      d="M14 14 26 7Q40 18 54 7L66 14Q46 31 68 51L55 57Q40 46 25 57L12 51Q34 31 14 14Z"
    />
    <g v-else-if="name === 'Дрова' || name === 'Манок'" fill="#ae7646">
      <g
        v-for="i in name === 'Дрова' ? [0, 14] : [7]"
        :key="i"
        :transform="'translate(0 ' + i + ') rotate(-23 40 24)'"
      >
        <path d="M14 16H64V30H14Z" />
        <ellipse cx="64" cy="23" rx="5" ry="7" fill="#d2af77" />
      </g>
    </g>
    <g v-else-if="name === 'Чай'">
      <path d="M29 12H51V57H29Z" />
      <path fill="#b9c9c5" d="M29 5H51V17H29Z M29 51H51V57H29Z" />
    </g>
    <g v-else>
      <path d="M5 34Q33 5 59 28L75 18 72 43 58 35Q32 57 5 34Z" />
      <circle cx="18" cy="31" r="2" />
      <path d="M24 23Q30 34 24 42M32 22 37 31M42 22 46 31" />
    </g>
  </svg>
</template>
