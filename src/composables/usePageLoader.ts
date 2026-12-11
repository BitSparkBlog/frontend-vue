import { nextTick, ref } from 'vue';

/**
 * 全屏加载页的全局状态（模块级单例）。
 *
 * 采用「页面加载事务」模型：
 * - start() 开启一次事务，点亮遮罩并重置进度；
 * - 页面加载期间发出的每个数据请求通过 track() 自动登记；
 * - settle() 在页面组件挂载后调用，等待这批请求全部返回再关闭遮罩。
 *
 * 这样加载页关闭时机由真实请求决定，而不是路由切换的瞬间；
 * 进度数值只是视觉反馈，不代表真实网络进度。
 */
const visible = ref(false);
const progress = ref(0);
const status = ref('booting system…');
const title = ref('BitSpark');

let rampTimer: ReturnType<typeof setInterval> | null = null;
let doneTimer: ReturnType<typeof setTimeout> | null = null;

/** 加载完成后延迟多久关闭遮罩 */
const CLOSE_DELAY = 1000;

/** 当前事务代次：切页时递增，让上一页未完成的结算自动失效 */
let generation = 0;
/** 事务是否已结算：结算后发出的请求不再登记，避免交互请求拖住已经关闭的遮罩 */
let settled = true;
/** 事务内登记的请求 */
const pending = new Set<Promise<unknown>>();

function clearTimers() {
  if (rampTimer) clearInterval(rampTimer);
  if (doneTimer) clearTimeout(doneTimer);
  rampTimer = null;
  doneTimer = null;
}

/** 开启一次加载事务：可重复调用，重置进度、文案与登记集合 */
function start(nextStatus = 'loading…') {
  generation += 1;
  settled = false;
  pending.clear();
  clearTimers();
  visible.value = true;
  progress.value = 8;
  status.value = nextStatus;
  rampTimer = setInterval(() => {
    progress.value = Math.min(90, progress.value + Math.max(0.5, (90 - progress.value) * 0.12));
  }, 120);
}

/**
 * 登记一个页面加载期请求。仅当事务进行中时登记，返回的仍是原 Promise，
 * 不改变调用方的错误处理；请求结束后从集合移除。
 */
function track<T>(promise: Promise<T>): Promise<T> {
  if (settled || !visible.value) return promise;
  const gen = generation;
  pending.add(promise);
  const cleanup = () => {
    if (gen === generation) pending.delete(promise);
  };
  // 用 then(onOk, onErr) 而非 finally：请求失败时避免产生未处理的 rejection
  promise.then(cleanup, cleanup);
  return promise;
}

/**
 * 页面组件挂载完成：等待本页登记的请求全部返回后再关闭遮罩。
 *
 * 用 quiet 计数等待「连续两次检查都没有待处理请求」，覆盖请求返回后
 * 由响应式 watch 触发的连锁请求（如 webConfig → 分页条数 → 文章列表）。
 * generation 保证期间发生切页时旧结算立即放弃，不误关新页遮罩。
 */
async function settle(nextStatus = 'ready.') {
  const gen = generation;
  // 让 setup / onMounted 里同步发出的请求先登记进来
  await nextTick();
  await nextTick();
  if (gen !== generation) return;

  let quiet = 0;
  let rounds = 0;
  while (quiet < 2 && rounds < 30) {
    rounds += 1;
    if (pending.size > 0) {
      await Promise.allSettled([...pending]);
      if (gen !== generation) return;
      quiet = 0;
    } else {
      quiet += 1;
    }
    // 一个宏任务窗口，给连锁 watch 发出的新请求留出登记时间
    await new Promise<void>((resolve) => setTimeout(resolve, 0));
    if (gen !== generation) return;
  }
  settled = true;
  done(nextStatus);
}

/** 结束加载：拉满进度，延迟 CLOSE_DELAY 后隐藏遮罩 */
function done(nextStatus = 'ready.') {
  if (rampTimer) clearInterval(rampTimer);
  rampTimer = null;
  progress.value = 100;
  status.value = nextStatus;
  if (doneTimer) clearTimeout(doneTimer);
  doneTimer = setTimeout(() => {
    visible.value = false;
  }, CLOSE_DELAY);
}

/** 立即隐藏（用于异常或取消场景） */
function hide() {
  generation += 1;
  settled = true;
  pending.clear();
  clearTimers();
  visible.value = false;
}

export function usePageLoader() {
  return { visible, progress, status, title, start, track, settle, done, hide };
}
