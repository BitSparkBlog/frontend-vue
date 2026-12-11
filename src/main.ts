import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from './App.vue';
import router from './router';
import { revealDirective } from './directives/reveal';
import { useConfigStore } from './stores/config';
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

// 应用立即挂载；全站配置、主题与各页面数据均由使用方单独请求
app.mount('#app');
