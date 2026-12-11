<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { Comment } from '@/types';
import { commentList as seedComments } from '@/data';
import { emojiBag } from '@/data';
import { useVisitor } from '@/composables/useVisitor';
import { useAdminAuth } from '@/composables/useAdminAuth';
import { getRelativeTimeLabel } from '@/utils/dayFormat';
import { submitCommentRequest } from '@/api/site';
import { fetchCaptcha } from '@/api/auth';
import { loadSection } from '@/stores/siteState';
import Pagination from '../common/Pagination.vue';
import EmptyState from '../common/EmptyState.vue';

const props = defineProps<{ articleId: string }>();

/* 只展示当前文章的评论，避免每篇文章都显示同一批全站评论 */
const allComments = computed(() =>
  seedComments.filter((item) => String(item.articleId ?? '') === props.articleId),
);

const PAGE_SIZE = 8;
const page = ref(1);
const pagedComments = computed(() => {
  const start = (page.value - 1) * PAGE_SIZE;
  return allComments.value.slice(start, start + PAGE_SIZE);
});

/* ---------------- 表单 ---------------- */
const form = ref({ email: '', content: '' });
const emojiOpen = ref(false);
const submitting = ref(false);
const replyTo = ref<Comment | null>(null);
const submitNotice = ref('');
const captcha = ref('');
const captchaId = ref('');
const captchaImage = ref('');
const { profile: visitor, openGate, load } = useVisitor();
const { currentUser } = useAdminAuth();

interface PosterIdentity {
  name: string;
  avatar: string;
  kind: 'visitor' | 'admin';
}

/** 管理员身份优先于残留访客档案；头像昵称由身份自动带出并锁定 */
const identity = computed<PosterIdentity | null>(() => {
  const admin = currentUser.value;
  if (admin) {
    return { name: admin.nickname || admin.username, avatar: admin.avatar || '', kind: 'admin' };
  }
  if (visitor.value) {
    return { name: visitor.value.nickname, avatar: visitor.value.avatar || '', kind: 'visitor' };
  }
  return null;
});

/** 图片验证码：与留言页、后台登录复用同一套接口 */
async function refreshCaptcha() {
  try {
    const data = await fetchCaptcha();
    captchaId.value = data.id;
    captchaImage.value = data.image;
  } catch {
    submitNotice.value = '[ ! ] 验证码加载失败';
  }
  captcha.value = '';
}

onMounted(() => {
  void load();
  void refreshCaptcha();
  void loadSection('site', 'emojiBag');
});

function insertEmoji(emoji: string) {
  form.value.content += emoji;
}

async function submit() {
  if (!identity.value) {
    submitNotice.value = '[ ! ] 请先登记访客身份';
    openGate();
    return;
  }
  if (!form.value.content.trim()) {
    submitNotice.value = '[ ! ] 请填写评论内容';
    return;
  }
  if (!captcha.value.trim()) {
    submitNotice.value = '[ ! ] 请输入验证码';
    return;
  }
  submitting.value = true;
  submitNotice.value = '';
  try {
    const result = await submitCommentRequest({
      articleId: props.articleId,
      nickname: identity.value.name,
      email: form.value.email.trim(),
      content: replyTo.value
        ? `@${replyTo.value.nickname} ${form.value.content.trim()}`
        : form.value.content.trim(),
      avatar: identity.value.avatar || undefined,
      parentId: replyTo.value?.id ?? null,
      captchaId: captchaId.value,
      captcha: captcha.value.trim(),
    });
    form.value.content = '';
    replyTo.value = null;
    page.value = 1;
    if (result.status === 'approved') {
      submitNotice.value = '[ OK ] 评论已发布';
      await loadSection('site', 'commentList');
    } else if (result.status === 'pending') {
      submitNotice.value = '[ OK ] 评论已提交，审核通过后将显示';
    } else {
      submitNotice.value = '[ ! ] 内容未通过检测，请检查后重试';
    }
  } catch (error) {
    submitNotice.value = `[ ! ] ${error instanceof Error ? error.message : '提交失败'}`;
  } finally {
    submitting.value = false;
    // 验证码一次性使用：无论提交成功失败都换一张
    void refreshCaptcha();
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

      <div class="comment-identity">
        <span class="comment-identity__label">IDENTITY / {{ identity?.kind === 'admin' ? '管理员' : '访客身份' }}</span>
        <template v-if="identity">
          <img
            v-if="identity.avatar"
            :src="identity.avatar"
            alt="当前身份头像"
            class="comment-identity__avatar"
          />
          <span v-else class="comment-identity__avatar comment-identity__avatar--text">
            {{ identity.name.slice(0, 1).toUpperCase() }}
          </span>
          <span class="comment-identity__name">{{ identity.name }}</span>
          <button
            v-if="identity.kind === 'visitor'"
            type="button"
            class="comment-identity__change"
            @click="openGate"
          >
            [ 更换身份 ]
          </button>
        </template>
        <button v-else type="button" class="comment-identity__change" @click="openGate">
          [ 未登记 · 点击登记身份 ]
        </button>
      </div>

      <div class="comment-captcha">
        <input
          v-model="captcha"
          class="mini-input"
          type="text"
          autocomplete="off"
          maxlength="4"
          placeholder="输入图片验证码"
          @input="submitNotice = ''"
        />
        <button
          type="button"
          class="comment-captcha__img"
          title="点击刷新验证码"
          :disabled="!captchaImage"
          @click="refreshCaptcha"
        >
          <img v-if="captchaImage" :src="captchaImage" alt="图片验证码" />
        </button>
      </div>

      <div class="comment-controls">
        <input v-model="form.email" class="mini-input" placeholder="邮箱（可选）" />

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

/* 身份块：头像昵称由访客档案 / 管理员身份自动带出并锁定 */
.comment-identity {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
  padding: 6px 8px;
  border: 1px solid var(--hud-line-2);
  background: var(--hud-panel-2);
  font-family: 'SFMono-Regular', Consolas, monospace;
  font-size: 10px;
  color: var(--hud-sub);

  &__avatar {
    flex: none;
    width: 30px;
    height: 30px;
    padding: 2px;
    border: 1px solid var(--hud-line);
    object-fit: cover;
    background: var(--hud-panel);

    &--text {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: var(--hud-red);
      color: #fff;
      font-size: 12px;
      font-weight: 700;
    }
  }

  &__name {
    font-family: var(--hud-font);
    font-size: 13px;
    font-weight: 600;
    color: var(--hud-white);
  }

  &__change {
    margin-left: auto;
    padding: 2px 4px;
    border: 1px solid var(--hud-line);
    font-family: inherit;
    font-size: 10px;
    color: var(--hud-sub);
    cursor: pointer;

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      color: var(--hud-red);
      outline: none;
    }
  }
}

/* 验证码：输入框 + 图片，点击图片刷新 */
.comment-captcha {
  display: flex;
  gap: 8px;
  margin-top: 8px;

  .mini-input {
    flex: 1;
    width: auto;
    min-width: 0;
  }

  &__img {
    flex: 0 0 132px;
    width: 132px;
    height: var(--control-h);
    padding: 0;
    overflow: hidden;
    border: 1px solid var(--hud-line);
    background: var(--hud-panel);
    cursor: pointer;

    img {
      display: block;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    &:hover,
    &:focus-visible {
      border-color: var(--hud-red);
      outline: none;
    }

    &:disabled {
      cursor: not-allowed;
    }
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
