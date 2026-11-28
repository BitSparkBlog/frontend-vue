import { ref } from 'vue';

/**
 * 全屏加载页的全局状态（模块级单例）。
 *
 * 首屏启动与路由切换共用同一遮罩：
 * - start() 把进度设为 8 并缓慢逼近 90；
 * - done() 直接拉满 100，短暂停留后隐藏。
 *
 * 进度只是视觉反馈（项目数据均为本地静态），不反映真实网络进度。
 */
const visible = ref(false);
const progress = ref(0);
const status = ref('booting system…');
const title = ref('BitSpark');

let rampTimer: ReturnType<typeof setInterval> | null = null;
let doneTimer: ReturnType<typeof setTimeout> | null = null;

/** 加载完成后延迟多久关闭遮罩 */
const CLOSE_DELAY = 1000;

function clearTimers() {
  if (rampTimer) clearInterval(rampTimer);
  if (doneTimer) clearTimeout(doneTimer);
  rampTimer = null;
  doneTimer = null;
}

/** 开始一次加载：可重复调用，重置进度与文案 */
function start(nextStatus = 'loading…') {
  clearTimers();
  visible.value = true;
  progress.value = 8;
  status.value = nextStatus;
  rampTimer = setInterval(() => {
    progress.value = Math.min(90, progress.value + Math.max(0.5, (90 - progress.value) * 0.12));
  }, 120);
}

/** 结束加载：拉满进度，延迟 1 秒后隐藏遮罩 */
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
  clearTimers();
  visible.value = false;
}

export function usePageLoader() {
  return { visible, progress, status, title, start, done, hide };
}
