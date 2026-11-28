<template>
  <div class="copyright">
    <div class="copyright__inner">
      <div class="copyright__line">
        <span class="copyright__square" aria-hidden="true" />
        <span>除特别声明外，版权均属作者所有</span>
      </div>
      <p class="copyright__en">// REPRINT PLEASE INDICATE SOURCE</p>
    </div>
  </div>
</template>

<style scoped lang="scss">
.copyright {
  width: 100%;
  margin: 2.5rem 0;
  user-select: none;
  font-family: var(--hud-font);

  &__inner {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 10px;
    padding-top: 1.5rem;
    border-top: 1px solid var(--hud-line);
  }

  &__line {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-size: 14px;
    color: var(--hud-text);
  }

  &__square {
    flex: none;
    width: 8px;
    height: 8px;
    background: var(--hud-red);
  }

  &__en {
    margin: 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--hud-sub);
  }
}
</style>
