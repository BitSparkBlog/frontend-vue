<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { Comment } from '@/types';
import { commentList as seedComments } from '@/data';
import { emojiBag } from '@/data';
import { useVisitor } from '@/composables/useVisitor';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import { submitCommentRequest } from '@/api/site';
import { loadSection } from '@/stores/siteState';
import Pagination from '../common/Pagination.vue';
import EmptyState from '../common/EmptyState.vue';

const props = defineProps<{ articleId: string }>();

const allComments = computed(() => seedComments);

const PAGE_SIZE = 8;
const page = ref(1);
const pagedComments = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return allComments.value.slice(start, start + PAGE_SIZE);
});

/* ---------------- 表单 ---------------- */
const form = ref({ nickname: '', email: '', content: '' });
const emojiOpen = ref(false);
const submitting = ref(false);
const replyTo = ref<Comment | null>(null);
const submitNotice = ref('');
const { profile: visitor, openGate } = useVisitor();
/** 访客身份就绪后预填昵称；用户可在表单内临时改写 */
watch(
  visitor,
  (value) => {
    if (value && !form.value.nickname) form.value.nickname = value.nickname;
  },
  { immediate: true }
);

function insertEmoji(emoji: string) {
  form.value.content += emoji;
}

/** QQ 邮箱取头像 */
function avatarOf(email: string, fallback?: string) {
  const qq = /^(\d{5,12})@qq\.com$/i.exec(email || '');
  if (qq) return `https://q1.qlogo.cn/g?b=qq&nk=${qq[1]}&s=100`;
  return fallback || `https://picsum.photos/seed/guest-${encodeURIComponent(email || 'anon')}/100/100`;
}

async function submit() {
  if (!form.value.nickname.trim() || !form.value.content.trim()) {
    submitNotice.value = '[ ! ] 请填写昵称和评论内容';
    return;
  }
  submitting.value = true;
  submitNotice.value = '';
  try {
    const result = await submitCommentRequest({
      articleId: props.articleId,
      nickname: form.value.nickname.trim(),
      email: form.value.email.trim(),
      content: replyTo.value ? `@${replyTo.value.nickname} ${form.value.content}` : form.value.content,
      avatar: visitor.value?.avatar || avatarOf(form.value.email),
      parentId: replyTo.value?.id ?? null,
    });
    form.value.content = '';
    replyTo.value = null;
    page.value = 1;
    if (result.status === 'approved') {
      submitNotice.value = '[ OK ] 评论已发布';
      await loadSection('site', 'article');
    } else if (result.status === 'pending') {
      submitNotice.value = '[ OK ] 评论已提交，审核通过后将显示';
    } else {
      submitNotice.value = '[ ! ] 内容未通过检测，请检查后重试';
    }
  } catch (error) {
    submitNotice.value = `[ ! ] ${error instanceof Error ? error.message : '提交失败'}`;
  } finally {
    submitting.value = false;
  }
}

function reply(comment: Comment) {
  replyTo.value = comment;
  document.getElementById('comment-form')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
</script>

<template>
  <section id="article-comment" class="mt-10">
    <h3 class="comment-title">
      <span class="comment-title__square" aria-hidden="true" />
      评论
      <span class="comment-title__en">// COMMENTS</span>
      <span class="comment-title__count">{{ allComments.length }} 条</span>
    </h3>

    <!-- 表单 -->
    <div id="comment-form" class="comment-form">
      <p v-if="replyTo" class="comment-reply">
        &gt; 正在回复 @{{ replyTo.nickname }}
        <button aria-label="取消回复" @click="replyTo = null">
          <AppIcon name="xmark" />
        </button>
      </p>

      <textarea
        v-model="form.content"
        rows="4"
        placeholder="留下你的想法吧…（支持 Emoji）"
        class="comment-textarea"
      />

      <div class="comment-controls">
        <input v-model="form.nickname" class="mini-input" placeholder="昵称 *" />
        <input v-model="form.email" class="mini-input" placeholder="邮箱（可选）" />

        <button
          v-if="visitor?.avatar"
          class="guest-avatar"
          type="button"
          title="更换访客身份（头像与昵称）"
          @click="openGate"
        >
          <img :src="visitor.avatar" alt="当前访客头像" />
          <AppIcon name="ri-refresh-line" :size="11" />
        </button>

        <div class="comment-actions">
          <button class="emoji-btn" title="表情" @click="emojiOpen = !emojiOpen">
            <AppIcon name="face-smile" />
          </button>
          <Transition name="fade">
            <div v-if="emojiOpen" class="emoji-panel">
              <button v-for="e in emojiBag" :key="e" class="emoji-item" @click="insertEmoji(e)">
                {{ e }}
              </button>
            </div>
          </Transition>

          <button class="submit-btn" :disabled="submitting" @click="submit">
            <AppIcon :name="submitting ? 'spinner' : 'paper-plane'" :spin="submitting" />
            发表
          </button>
        </div>
      </div>

      <p v-if="submitNotice" class="submit-notice" role="status">{{ submitNotice }}</p>

      <p class="comment-hint">
        <AppIcon name="shield-halved" />
        即使匿名也要保证发布内容合法合规
      </p>
    </div>

    <!-- 列表 -->
    <div v-if="pagedComments.length" class="comment-list">
      <article v-for="(item, index) in pagedComments" :key="item.id" class="comment-item">
        <div class="comment-item__avatar-wrap">
          <img :src="item.avatar" alt="" class="comment-avatar" />
        </div>

        <div class="comment-item__body">
          <header class="comment-item__head">
            <span class="comment-item__no">{{ String(index + 1).padStart(2, '0') }}</span>
            <span class="comment-item__name">{{ item.nickname }}</span>
            <span v-if="item.address" class="comment-address">{{ item.address }}</span>
            <span class="comment-item__time">{{ getRelativeTimeLabel(item.createTime) }}</span>
          </header>

          <p class="comment-item__content">{{ item.content }}</p>

          <footer class="comment-item__meta">
            <span v-if="item.browser" class="comment-item__device">
              <AppIcon name="desktop" />
              {{ item.browser }} · {{ item.system }}
            </span>
            <button class="comment-reply-btn" @click="reply(item)">
              <AppIcon name="reply" /> 回复
            </button>
            <span class="comment-item__like">
              <AppIcon name="heart" /> {{ item.likeCount ?? 0 }}
            </span>
          </footer>

          <!-- 子评论 -->
          <div v-if="item.children?.length" class="comment-children">
            <div v-for="child in item.children" :key="child.id" class="comment-child">
              <img :src="child.avatar" alt="" class="comment-child__avatar" />
              <div class="comment-child__body">
                <div class="comment-child__head">
                  <span class="comment-child__name">{{ child.nickname }}</span>
                  <span class="comment-child__time">{{ getRelativeTimeLabel(child.createTime) }}</span>
                </div>
                <p class="comment-child__content">{{ child.content }}</p>
              </div>
            </div>
          </div>
        </div>
      </article>

      <Pagination :current="page" :total="allComments.length" :page-size="PAGE_SIZE" @change="(p) => (page = p)" />
    </div>

    <EmptyState v-else text="还没有评论，来抢沙发吧～" />
  </section>
</template>

<style scoped lang="scss">
.comment-title {
  display: flex;
  align-items: center;
  gap: 9px;
  margin-bottom: 1rem;
  font-family: var(--hud-font);
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 0.04em;
  color: var(--hud-white);

  &__square {
    flex: none;
    width: 10px;
    height: 10px;
    background: var(--hud-red);
  }

  &__en {
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }

  &__count {
    margin-left: auto;
    font-size: 12px;
    font-weight: 400;
    color: var(--hud-sub);
  }
}

.comment-form {
  /* 表单行所有控件共用一个高度，保证输入框 / 表情 / 发布同一基线 */
  --control-h: 34px;

  padding: 14px 16px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  font-family: var(--hud-font);
}

.comment-controls {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}

/* 访客随机头像：与输入控件同高的硬边方块，可点击换一张 */
.guest-avatar {
  position: relative;
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: var(--control-h);
  height: var(--control-h);
  padding: 2px;
  border: 1px solid var(--hud-line);
  background: transparent;
  cursor: pointer;

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  svg {
    position: absolute;
    right: -5px;
    bottom: -5px;
    padding: 1px;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
    color: var(--hud-red);
  }

  &:disabled {
    cursor: default;
  }

  &:hover:not(:disabled),
  &:focus-visible {
    border-color: var(--hud-red);
  }

  &:focus-visible {
    outline: 1px solid var(--hud-red);
    outline-offset: 2px;
  }
}

.comment-actions {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

.comment-reply {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--hud-red);

  button {
    color: var(--hud-sub);
    &:hover { color: var(--hud-red); }
  }
}

.comment-textarea {
  width: 100%;
  resize: none;
  font-size: 13px;
  color: var(--hud-text);
  background: transparent;
  outline: none;

  &::placeholder {
    color: var(--hud-sub);
  }
}

.comment-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  font-size: 11px;
  color: var(--hud-sub);
}

.submit-notice {
  margin-top: 8px;
  padding: 6px 8px;
  border: 1px solid var(--hud-red);
  font-size: 11px;
  color: var(--hud-red);
}

.mini-input {
  box-sizing: border-box;
  width: 130px;
  height: var(--control-h);
  padding: 0 10px;
  border: 1px solid var(--hud-line);
  font-size: 12.5px;
  outline: none;
  background-color: transparent;
  color: var(--hud-text);
  transition: border-color 0.2s;

  &::placeholder {
    color: var(--hud-sub);
  }

  &:focus {
    border-color: var(--hud-red);
  }
}

.emoji-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--control-h);
  height: var(--control-h);
  border: 1px solid var(--hud-line);
  color: var(--hud-sub);

  &:hover {
    color: var(--hud-red);
    border-color: var(--hud-red);
  }
}

.emoji-panel {
  position: absolute;
  bottom: 44px;
  right: 0;
  display: grid;
  grid-template-columns: repeat(8, 1fr);
  gap: 2px;
  width: 288px;
  max-height: 190px;
  overflow-y: auto;
  padding: 8px;
  border: 1px solid var(--hud-line);
  background-color: var(--hud-panel);
  z-index: 20;
}

.emoji-item {
  padding: 3px;
  font-size: 16px;
  line-height: 1;
  transition: background-color 0.2s;

  &:hover {
    background-color: rgb(230 57 70 / 12%);
  }
}

.submit-btn {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  height: var(--control-h);
  padding: 0 14px;
  border: 1px solid var(--hud-red);
  font-size: 12px;
  font-weight: 500;
  line-height: 1;
  color: #fff;
  background-color: var(--hud-red);
  transition: color 0.2s, background-color 0.2s;

  &:hover:not(:disabled) {
    color: var(--hud-red);
    background-color: transparent;
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
}

.comment-address {
  padding: 2px 7px;
  border: 1px solid var(--hud-line-2);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  letter-spacing: 0.04em;
  color: var(--hud-sub);
}

.comment-reply-btn {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--hud-sub);
  transition: color 0.2s;

  &:hover {
    color: var(--hud-red);
  }
}

/* ---------------- 评论列表 ---------------- */
.comment-list {
  display: flex;
  flex-direction: column;
  margin-top: 1.5rem;
}

.comment-item {
  display: flex;
  gap: 14px;
  padding: 18px 0;
  border-top: 1px solid var(--hud-line);

  &:last-of-type {
    border-bottom: 1px solid var(--hud-line);
  }

  /* 头像位统一方形槽，头像本身保留圆形（语义允许） */
  &__avatar-wrap {
    flex: none;
    width: 46px;
    height: 46px;
    border: 1px solid var(--hud-red);
    background-color: var(--hud-panel-2);
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    min-height: 20px;
  }

  &__no {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    font-weight: 600;
    color: var(--hud-red);
  }

  &__name {
    font-size: 13px;
    font-weight: 700;
    letter-spacing: 0.02em;
    color: var(--hud-white);
  }

  &__time {
    margin-left: auto;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__content {
    margin: 6px 0 0;
    font-size: 13px;
    line-height: 1.7;
    color: var(--hud-text);
    overflow-wrap: anywhere;
  }

  &__meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 16px;
    margin-top: 8px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-sub);
  }

  &__device {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }

  &__like {
    display: inline-flex;
    align-items: center;
    gap: 5px;
  }
}

.comment-avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

/* ---------------- 子评论 ---------------- */
.comment-children {
  display: flex;
  flex-direction: column;
  gap: 10px;
  margin-top: 12px;
  padding-left: 14px;
  border-left: 1px solid var(--hud-line-2);
}

.comment-child {
  display: flex;
  gap: 10px;

  &__avatar {
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    object-fit: cover;
  }

  &__body {
    flex: 1;
    min-width: 0;
  }

  &__head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }

  &__name {
    font-size: 12px;
    font-weight: 600;
    color: var(--hud-white);
  }

  &__time {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__content {
    margin: 3px 0 0;
    font-size: 12px;
    line-height: 1.6;
    color: var(--hud-text);
    overflow-wrap: anywhere;
  }
}

.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.2s;
}
.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}
</style>
