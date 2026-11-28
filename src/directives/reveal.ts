import type { Directive } from 'vue';

/**
 * v-reveal —— 元素进入视口时播放淡入上移动画
 * 用法：v-reveal 或 v-reveal="{ delay: 120, threshold: 0.15 }"
 */
interface RevealOptions {
  delay?: number;
  threshold?: number;
  once?: boolean;
}

export const revealDirective: Directive<HTMLElement, RevealOptions | undefined> = {
  mounted(el, binding) {
    const { delay = 0, threshold = 0.12, once = true } = binding.value ?? {};
    el.classList.add('reveal-init');
    if (delay) el.style.transitionDelay = `${delay}ms`;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            el.classList.add('reveal-in');
            if (once) observer.unobserve(el);
          } else if (!once) {
            el.classList.remove('reveal-in');
          }
        });
      },
      { threshold }
    );

    observer.observe(el);
    (el as HTMLElement & { __revealObserver?: IntersectionObserver }).__revealObserver = observer;
  },
  unmounted(el) {
    (el as HTMLElement & { __revealObserver?: IntersectionObserver }).__revealObserver?.disconnect();
  },
};
