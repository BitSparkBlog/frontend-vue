import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { revealDirective } from './directives/reveal';
import { useConfigStore } from './stores/config';
import { loadBase, siteData } from './stores/siteState';
import AppIcon from './components/common/AppIcon.vue';

import 'remixicon/fonts/remixicon.css';
import './styles/tailwind.css';
import './styles/global.scss';
import './styles/index.scss';
// HUD 设计系统最后加载：规范 token 与硬边规则优先于旧主题样式
import './styles/hud.scss';
// superadmin 后台通用原子类（限定 .admin-shell 作用域）
import './styles/admin.scss';

const app = createApp(App);

app.use(createPinia());
app.use(router);
app.directive('reveal', revealDirective);
app.component('AppIcon', AppIcon);

// 应用持久化的主题
const config = useConfigStore();
config.applyTheme();

// 启动只加载全站公共数据；各页面挂载时单独请求自己的 section
// 接口不可用或返回空时保持空状态，不使用虚拟数据兜底
// 使用 async IIFE 而非顶层 await，保证默认浏览器构建目标下可正常打包
(async () => {
  await loadBase();

  // 后端「显示设置」作为首次访问默认值；用户本地已切换的偏好保持优先
  config.applyServerDefaults(siteData.theme);

  app.mount('#app');
})();
