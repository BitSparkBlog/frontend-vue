<script setup lang="ts">
import { computed, ref } from 'vue';
import { sponsorTiers, sponsorRecords, brandPartners, webConfig } from '@/mock';
import PageHeroHeader from '@/components/common/PageHeroHeader.vue';
import FaIcon from '@/components/common/FaIcon.vue';

const totalAmount = computed(() => sponsorRecords.reduce((sum, r) => sum + r.amount, 0));
const activeTier = ref(4);

const selectedTier = computed(() => sponsorTiers.find((t) => t.id === activeTier.value));
</script>

<template>
  <div>
    <PageHeroHeader title="赞助支持" subtitle="你的支持是我持续创作的动力" />

    <div class="container-page">
      <div class="page-content page-content--narrow">
        <!-- 环形头像 + 总览 -->
        <section class="mb-12 flex flex-col items-center gap-6 md:flex-row md:justify-center">
          <div class="sponsor-ring">
            <span class="sponsor-ring__glow" />
            <img :src="webConfig.avatar" alt="avatar" class="sponsor-ring__avatar" />
            <span class="sponsor-ring__badge"><FaIcon name="heart" /></span>
          </div>

          <div class="flex flex-col gap-3 px-4 text-center md:px-0 md:text-left">
            <h2 class="text-xl font-bold text-[var(--hud-white)]">感谢每一位赞助者</h2>
            <p class="max-w-md text-sm leading-relaxed text-[var(--hud-sub)]">
              本站所有内容均免费开放。如果你觉得我的文章对你有帮助，可以考虑请我喝杯咖啡 ☕️
            </p>
            <div class="flex justify-center gap-6 md:justify-start">
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">¥ {{ totalAmount.toFixed(0) }}</p>
                <p class="text-xs text-[var(--hud-sub)]">累计赞助</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">{{ sponsorRecords.length }}</p>
                <p class="text-xs text-[var(--hud-sub)]">赞助人数</p>
              </div>
              <div>
                <p class="text-2xl font-bold text-[var(--hud-red)]">{{ brandPartners.length }}</p>
                <p class="text-xs text-[var(--hud-sub)]">品牌伙伴</p>
              </div>
            </div>
          </div>
        </section>

        <!-- 赞助档位 -->
        <section class="mb-12">
          <h2 class="section-title"><FaIcon name="layer-group" class="text-[var(--hud-red)]" /> 赞助档位</h2>
          <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <button
              v-for="(tier, index) in sponsorTiers"
              :key="tier.id"
              v-reveal="{ delay: (index % 4) * 70 }"
              class="tier-card"
              :class="{ 'tier-card--active': activeTier === tier.id }"
              :style="{ '--c': tier.color }"
              @click="activeTier = tier.id"
            >
              <span v-if="tier.hot" class="tier-card__hot">热门</span>
              <span class="tier-card__icon"><FaIcon :name="tier.icon" /></span>
              <p class="tier-card__name">{{ tier.name }}</p>
              <p class="tier-card__price">{{ tier.price }}</p>
              <p class="tier-card__desc">{{ tier.desc }}</p>
              <ul class="tier-card__rights">
                <li v-for="r in tier.rights" :key="r">
                  <FaIcon name="check" size="11px" /> {{ r }}
                </li>
              </ul>
            </button>
          </div>

          <div v-if="selectedTier" class="mt-5 flex flex-wrap items-center justify-center gap-3 bg-[var(--hud-panel-2)] p-4 text-sm">
            <span class="text-[var(--hud-sub)]">已选择：</span>
            <span class="font-semibold" :style="{ color: selectedTier.color }">{{ selectedTier.name }} · {{ selectedTier.price }}</span>
            <button class="bg-[var(--hud-red)] px-5 py-1.5 text-xs text-white">立即赞助</button>
          </div>
        </section>

        <!-- 品牌伙伴 -->
        <section class="mb-12">
          <h2 class="section-title"><FaIcon name="handshake" class="text-[var(--hud-red)]" /> 品牌伙伴</h2>
          <div class="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <a
              v-for="brand in brandPartners"
              :key="brand.id"
              :href="brand.url"
              target="_blank"
              rel="noopener noreferrer"
              class="brand-card"
            >
              <img :src="brand.logo" :alt="brand.name" class="brand-card__logo" />
              <span class="brand-card__name">{{ brand.name }}</span>
            </a>
          </div>
        </section>

        <!-- 赞助名单 -->
        <section class="mb-12">
          <h2 class="section-title"><FaIcon name="list" class="text-[var(--hud-red)]" /> 赞助名单</h2>
          <div class="overflow-hidden border border-[var(--hud-line)] ">
            <div
              v-for="(record, index) in sponsorRecords"
              :key="record.id"
              class="ledger-row"
              :style="{ animationDelay: `${index * 60}ms` }"
            >
              <img :src="record.avatar" alt="" class="h-9 w-9 object-cover" />
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium text-[var(--hud-white)]">{{ record.name }}</p>
                <p class="text-[11px] text-[var(--hud-sub)]">
                  {{ record.time }}
                  <span v-if="record.message" class="ml-2 text-[var(--hud-sub)]">「{{ record.message }}」</span>
                </p>
              </div>
              <span class="bg-[var(--hud-panel-2)] px-3 py-1 text-xs text-[var(--hud-red)]">{{ record.tier }}</span>
              <span class="w-16 text-right text-sm font-bold text-[var(--hud-red)]">¥{{ record.amount }}</span>
            </div>
          </div>
        </section>

        <!-- CTA -->
        <section class="cta-panel">
          <FaIcon name="mug-hot" class="text-3xl text-white/90" />
          <h3 class="mt-3 text-xl font-bold text-white">成为赞助者</h3>
          <p class="mt-2 max-w-md text-center text-sm text-white/80">
            每一份支持都会被认真对待，也会成为我继续写下去的理由。
          </p>
          <button class="mt-5 border border-[var(--hud-red)] bg-[var(--hud-red)] px-8 py-2.5 font-semibold text-white transition-colors hover:bg-[var(--hud-red)]">
            请我喝杯咖啡
          </button>
        </section>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.section-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 18px;
  color: var(--hud-white);
}

.sponsor-ring {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 140px;
  height: 140px;

  /* HUD 硬边方框，替代旋转发光环 */
  &__glow {
    position: absolute;
    inset: 0;
    border: 1px solid var(--hud-red);
  }

  &__avatar {
    position: relative;
    z-index: 1;
    width: 118px;
    height: 118px;
    object-fit: cover;
    border: 1px solid var(--hud-red);
    background: var(--hud-panel);
  }

  &__badge {
    position: absolute;
    right: -1px;
    bottom: -1px;
    z-index: 2;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 34px;
    height: 34px;
    color: #fff;
    font-size: 14px;
    background-color: var(--hud-red);
  }
}

.tier-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 22px 16px;
  text-align: center;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease;

  &:hover,
  &--active {
    border-color: var(--c);
  }

  &__hot {
    position: absolute;
    top: -1px;
    right: -1px;
    padding: 2px 10px;
    font-size: 10px;
    color: #fff;
    background: var(--hud-red);
  }

  &__icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border: 1px solid var(--c);
    font-size: 19px;
    color: var(--c);
    background-color: color-mix(in srgb, var(--c) 10%, transparent);
  }

  &__name {
    margin-top: 10px;
    font-size: 15px;
    font-weight: 700;
    color: var(--hud-white);

    .dark & {
      color: #f1f3f5;
    }
  }

  &__price {
    margin-top: 4px;
    font-size: 19px;
    font-weight: 800;
    color: var(--c);
  }

  &__desc {
    margin-top: 6px;
    font-size: 12px;
    color: var(--hud-sub);
  }

  &__rights {
    margin-top: 12px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    width: 100%;
    padding-top: 12px;
    border-top: 1px dashed var(--hud-line);
    font-size: 11.5px;
    color: var(--hud-sub);

    li {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 5px;
      color: var(--hud-red);
    }

    .dark & {
      border-color: var(--hud-line);
      color: var(--hud-sub);
    }
  }
}

.brand-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 18px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  transition: border-color 0.2s ease;

  &:hover {
    border-color: var(--hud-red);
  }

  &__logo {
    height: 42px;
    width: auto;
    object-fit: contain;
    filter: grayscale(1);
    transition: filter 0.3s;
  }

  &:hover &__logo {
    filter: grayscale(0);
  }

  &__name {
    font-size: 12.5px;
    color: var(--hud-sub);
  }
}

.ledger-row {
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  border-left: 3px solid transparent;
  border-bottom: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  animation: ledgerIn 0.5s ease both;
  transition: all 0.25s;

  &:last-child {
    border-bottom: none;
  }

  &:hover {
    border-left-color: var(--hud-red);
    background-color: rgb(230 57 70 / 5%);
  }

  .dark & {
    border-color: var(--hud-line);
    background-color: var(--hud-panel);
  }
}

@keyframes ledgerIn {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

/* HUD 硬边：纯主红底 + 白字，去掉橙黄渐变与柔和阴影（渐变末端橙对白字对比度不足） */
.cta-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 24px;
  background: var(--hud-red);
}
</style>
