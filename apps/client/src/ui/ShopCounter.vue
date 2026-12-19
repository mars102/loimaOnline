<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { bottlePrice, canPrice, wardrobe, type Garment } from '../systems/Hunt'
const props = defineProps<{
  game: Pick<typeof import('../core/Game'), 'shopStock' | 'purchase' | 'dress' | 'closeCounter'>
}>()
const stock = ref(props.game.shopStock())
const greeting = ref(
  stock.value.market ? 'Зимняя одежда · Покупка сразу надевается' : 'Здравствуйте! Что вам дать?',
)
function dress(name: Garment) {
  const ok = props.game.dress(name)
  stock.value = props.game.shopStock()
  greeting.value = ok
    ? (stock.value.worn.includes(name) ? 'Надето · ' : 'Снято · ') + name
    : 'Недостаточно денег'
}
const dialog = ref<{ showModal(): void }>()
onMounted(() => dialog.value?.showModal())
function buy(product: 'can' | 'bottle' | 'sell') {
  const ok = props.game.purchase(product)
  stock.value = props.game.shopStock()
  greeting.value = ok
    ? product === 'sell'
      ? 'Добычу приняла, деньги у тебя.'
      : product === 'can'
        ? 'Вот ваша тушёнка!'
        : 'Держите «Талку» для обмена на манок.'
    : 'На покупку не хватает денег.'
}
</script>
<template>
  <dialog
    ref="dialog"
    :aria-label="stock.market ? 'Зимняя одежда' : 'Магазин-лавка'"
    @cancel.prevent="game.closeCounter()"
  >
    <div class="checkout">
      <strong aria-live="polite">{{ greeting }}</strong>
      <template v-if="stock.market">
        <p>В кошельке {{ stock.balance }} ₽</p>
        <div class="goods">
          <button
            v-for="c in wardrobe"
            :key="c.name"
            :disabled="
              !stock.owned.includes(c.name) &&
              stock.balance < c.price + (stock.item === 'empty' ? bottlePrice : 0)
            "
            @click="dress(c.name)"
          >
            {{ c.name }}<br />{{
              stock.worn.includes(c.name)
                ? 'Снять'
                : stock.owned.includes(c.name)
                  ? 'Надеть'
                  : c.price + ' ₽ · Купить'
            }}
          </button>
        </div>
        <small>Чтобы заработать, продайте добычу в лавке.</small>
      </template>
      <template v-else>
        <p>
          {{ stock.balance }} ₽ · В рюкзаке — консервы × {{ stock.cans
          }}{{ stock.item === 'bottle' ? ' · Талка' : stock.item === 'call' ? ' · Манок' : '' }}
        </p>
        <button v-if="stock.payout" @click="buy('sell')">
          Продать всю добычу · {{ stock.payout }} ₽
        </button>
        <div class="goods">
          <button :disabled="stock.item !== 'empty'" @click="buy('bottle')">
            Водка «Талка»<br />{{
              stock.item === 'empty'
                ? 'Купить · ' + bottlePrice + ' ₽'
                : stock.item === 'call'
                  ? 'Обменяли на манок'
                  : 'В рюкзаке'
            }}
          </button>
          <button
            :disabled="stock.balance < canPrice + (stock.item === 'empty' ? bottlePrice : 0)"
            @click="buy('can')"
          >
            Консервы<br />{{
              stock.balance < canPrice + (stock.item === 'empty' ? bottlePrice : 0)
                ? 'Лимит на прогулку'
                : 'Купить · ' + canPrice + ' ₽'
            }}
          </button>
        </div>
      </template>
      <small v-if="stock.item === 'empty'"
        >{{ bottlePrice }} ₽ отложено на «Талку» для обмена на манок</small
      >
    </div>
    <button @click="game.closeCounter()">Отойти от прилавка</button>
  </dialog>
</template>
<style scoped>
dialog {
  position: fixed;
  inset: auto 0 max(10px, env(safe-area-inset-bottom));
  margin: auto;
  padding: 10px;
  width: min(96%, 510px);
  max-width: 100%;
  max-height: 86dvh;
  border: 1px solid #fff3;
  border-radius: 18px;
  background: #172e29f5;
  color: #fff4da;
  text-align: center;
}
dialog::backdrop {
  background: #0002;
}
.goods {
  display: flex;
  gap: 8px;
}
p,
small {
  display: block;
  font-size: 14px;
  margin: 9px 0;
  color: #e5d7bd;
}
.goods button {
  flex: 1;
  background: #f7d893;
  color: #312213;
  font-weight: bold;
  line-height: 1.45;
  padding: 9px 3px;
}
.goods button:disabled {
  opacity: 0.55;
}
@media (max-height: 500px) {
  .checkout {
    padding: 4px;
  }
  p,
  small {
    margin: 2px;
  }
  .goods button {
    padding: 3px;
  }
}
</style>
