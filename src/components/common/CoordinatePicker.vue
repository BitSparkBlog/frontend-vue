<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminModal from '@/components/admin/AdminModal.vue';
import { siteData } from '@/stores/siteState';

/**
 * 坐标拾取组件
 * - 合规地图服务商：高德地图 JSAPI 2.0（GCJ-02）
 * - Key 优先取后台「系统设置 → 高德地图」的 JSAPI Key，源码内不内置任何可用密钥
 * - 未配置 Key 时仍可手动输入经纬度，地图区给出配置提示
 *
 * 两种用法：
 * - 单字段（闪念 LOCATION）：v-model 写入 `地址 (经度,纬度)` 文本
 * - 分离字段（家的坐标 / 足迹）：传 longitude/latitude 数值，分别 emit update:longitude / update:latitude
 *
 * 单字段输出格式：地址（可选） + 英文括号包裹的 `经度,纬度`，例如：
 *   广东省深圳市南山区 (114.057900,22.543100)
 *   114.057900,22.543100
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string;
    placeholder?: string;
    /** 分离字段模式：传入任一值时启用（可为 null/空串，表示尚未设置） */
    longitude?: number | string | null;
    latitude?: number | string | null;
  }>(),
  { modelValue: '', placeholder: '点击拾取坐标或直接输入 经度,纬度' }
);
const emit = defineEmits<{
  (e: 'update:modelValue', value: string): void;
  (e: 'update:longitude', value: number | null): void;
  (e: 'update:latitude', value: number | null): void;
}>();

/** 是否使用分离经纬度字段（设置页家的坐标 / 足迹记录） */
const splitMode = computed(() => props.longitude !== undefined || props.latitude !== undefined);

function normalizeCoord(value: number | string | null | undefined): number | null {
  if (value === undefined || value === null || value === '') return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

/* -------------------- 高德 JSAPI 最小类型 -------------------- */
type LngLatTuple = [number, number];
interface AMapLngLatLike {
  getLng: () => number;
  getLat: () => number;
}
interface AMapMapLike {
  on: (event: string, handler: (evt: { lnglat?: AMapLngLatLike }) => void) => void;
  setCenter: (position: LngLatTuple) => void;
  destroy?: () => void;
}
interface AMapMarkerLike {
  setPosition: (position: LngLatTuple) => void;
  setMap: (map: AMapMapLike | null) => void;
}
interface AMapGeocoderResult {
  regeocode?: { formattedAddress?: string };
}
interface AMapLike {
  Map: new (container: HTMLElement, options: { zoom: number; center: LngLatTuple }) => AMapMapLike;
  Marker: new (options: { position: LngLatTuple; map: AMapMapLike }) => AMapMarkerLike;
  Geocoder?: new (options?: Record<string, unknown>) => {
    getAddress: (
      position: LngLatTuple,
      callback: (status: string, result: AMapGeocoderResult) => void
    ) => void;
  };
}
declare global {
  interface Window {
    AMap?: AMapLike;
    _AMapSecurityConfig?: { securityJsCode: string };
    __amapLoader?: Promise<AMapLike>;
  }
}

/** 源码里只保留占位符，真实 Key 由后台系统设置（或部署方 .env.local）提供 */
const AMAP_KEY_PLACEHOLDER = '请到高德开放平台申请自己的 Key 并替换此占位符';
const AMAP_KEY_URL = 'https://console.amap.com/dev/key/app';
const CHINA_CENTER: LngLatTuple = [104.195397, 35.86166];

const mapOpen = ref(false);
const mapContainer = ref<HTMLElement | null>(null);
const loadError = ref('');
const mapLoading = ref(false);
const lngInput = ref('');
const latInput = ref('');
const pickedText = ref('');

let map: AMapMapLike | null = null;
let marker: AMapMarkerLike | null = null;
let currentAMap: AMapLike | null = null;

/** 从已有文本中提取 `经度,纬度`，兼容中英文逗号与括号写法 */
function parseCoordinate(value: string): LngLatTuple | null {
  const match = value.match(/(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lng = Number(match[1]);
  const lat = Number(match[2]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return [lng, lat];
}

function formatValue(lng: number, lat: number, address = ''): string {
  const coord = `${lng.toFixed(6)},${lat.toFixed(6)}`;
  return address ? `${address} (${coord})` : coord;
}

function commit(lng: number, lat: number, address = '') {
  pickedText.value = formatValue(lng, lat, address);
  if (splitMode.value) {
    emit('update:longitude', lng);
    emit('update:latitude', lat);
    return;
  }
  emit('update:modelValue', pickedText.value);
}

/** 分离字段模式下的只读展示值；单字段模式沿用 modelValue */
const displayValue = computed(() => {
  if (!splitMode.value) return props.modelValue ?? '';
  const lng = normalizeCoord(props.longitude);
  const lat = normalizeCoord(props.latitude);
  if (lng === null || lat === null) return '';
  return formatValue(lng, lat);
});

/** 弹窗打开时的初始坐标：分离字段优先，否则从文本解析 */
function initialCoordinate(): LngLatTuple | null {
  if (splitMode.value) {
    const lng = normalizeCoord(props.longitude);
    const lat = normalizeCoord(props.latitude);
    return lng !== null && lat !== null ? [lng, lat] : null;
  }
  return parseCoordinate(pickedText.value);
}

/** Key 来源：后台系统设置优先，环境变量兜底；安全密钥同理 */
function resolveCredentials(): { key: string; securityCode: string } {
  const configured = siteData.admin.amapSettings ?? {};
  const key =
    (configured.jsapiKey ?? '').trim() ||
    (import.meta.env.VITE_AMAP_KEY ?? '').trim() ||
    AMAP_KEY_PLACEHOLDER;
  const securityCode =
    (configured.securityJsCode ?? '').trim() ||
    (import.meta.env.VITE_AMAP_SECURITY_CODE ?? '').trim();
  return { key, securityCode };
}

function loadAMap(): Promise<AMapLike> {
  if (window.AMap) return Promise.resolve(window.AMap);
  if (window.__amapLoader) return window.__amapLoader;

  const { key, securityCode } = resolveCredentials();
  if (key === AMAP_KEY_PLACEHOLDER) {
    return Promise.reject(
      new Error('尚未配置高德 JSAPI Key：请在后台「系统设置 → 高德地图」填写浏览器端 JSAPI Key')
    );
  }

  window.__amapLoader = new Promise<AMapLike>((resolve, reject) => {
    // 安全密钥必须在 SDK 加载前配置，否则 JSAPI 2.0 会拒绝服务
    if (securityCode) {
      window._AMapSecurityConfig = { securityJsCode: securityCode };
    }
    const script = document.createElement('script');
    script.src = `https://webapi.amap.com/maps?v=2.0&key=${encodeURIComponent(key)}&plugin=AMap.Geocoder`;
    script.async = true;
    script.onload = () => (window.AMap ? resolve(window.AMap) : reject(new Error('地图 SDK 未就绪')));
    script.onerror = () => reject(new Error('地图 SDK 加载失败，请检查网络、Key 与域名白名单'));
    document.head.appendChild(script);
  });
  return window.__amapLoader;
}

function setMarker(lng: number, lat: number) {
  if (!currentAMap || !map) return;
  const position: LngLatTuple = [lng, lat];
  if (marker) {
    marker.setPosition(position);
    return;
  }
  marker = new currentAMap.Marker({ position, map });
}

/** 点击地图或手动定位：落点 + 尽力逆地理编码，失败时只保存坐标 */
async function pick(lng: number, lat: number) {
  lngInput.value = lng.toFixed(6);
  latInput.value = lat.toFixed(6);
  setMarker(lng, lat);
  map?.setCenter([lng, lat]);
  commit(lng, lat);

  const Geocoder = currentAMap?.Geocoder;
  if (!Geocoder) return;
  try {
    await new Promise<void>((resolve) => {
      new Geocoder().getAddress([lng, lat], (status, result) => {
        const address = status === 'complete' ? result.regeocode?.formattedAddress ?? '' : '';
        if (address) commit(lng, lat, address);
        resolve();
      });
    });
  } catch {
    // 逆地理编码失败不影响坐标保存
  }
}

function locateManual() {
  const lng = Number(lngInput.value);
  const lat = Number(latInput.value);
  if (!Number.isFinite(lng) || !Number.isFinite(lat) || lng < -180 || lng > 180 || lat < -90 || lat > 90) {
    loadError.value = '请输入有效坐标：经度 -180~180，纬度 -90~90';
    return;
  }
  loadError.value = '';
  void pick(lng, lat);
}

async function openMap() {
  mapOpen.value = true;
  loadError.value = '';
  pickedText.value = displayValue.value;
  const parsed = initialCoordinate();
  lngInput.value = parsed ? String(parsed[0]) : String(CHINA_CENTER[0]);
  latInput.value = parsed ? String(parsed[1]) : String(CHINA_CENTER[1]);
  await nextTick();
  if (!mapContainer.value) return;

  mapLoading.value = true;
  try {
    const AMap = await loadAMap();
    currentAMap = AMap;
    const center = parsed ?? CHINA_CENTER;
    map = new AMap.Map(mapContainer.value, {
      zoom: parsed ? 14 : 4,
      center,
    });
    map.on('click', (evt) => {
      if (!evt.lnglat) return;
      void pick(evt.lnglat.getLng(), evt.lnglat.getLat());
    });
    if (parsed) setMarker(parsed[0], parsed[1]);
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '地图初始化失败';
    window.__amapLoader = undefined;
  } finally {
    mapLoading.value = false;
  }
}

function closeMap() {
  mapOpen.value = false;
}

watch(mapOpen, (open) => {
  if (!open) {
    map?.destroy?.();
    map = null;
    marker = null;
    currentAMap = null;
  }
});
onBeforeUnmount(() => {
  map?.destroy?.();
  map = null;
});
</script>

<template>
  <div class="coord-picker">
    <div class="coord-picker__bar">
      <input
        :value="displayValue"
        class="admin-input coord-picker__input"
        :placeholder="placeholder"
        readonly
      />
      <button type="button" class="admin-btn admin-btn--sm coord-picker__open" @click="openMap">
        <AppIcon name="location-dot" :size="13" /> 拾取坐标
      </button>
    </div>
    <span class="coord-picker__hint">// 高德地图 GCJ-02；点击拾取或手动输入「经度,纬度」</span>

    <AdminModal v-model="mapOpen" title="坐标拾取" en="COORD_PICKER" width="720px">
      <div class="coord-picker__manual">
        <label class="coord-picker__axis">
          <span>经度 LNG</span>
          <input v-model="lngInput" class="admin-input" type="number" step="0.000001" min="-180" max="180" />
        </label>
        <label class="coord-picker__axis">
          <span>纬度 LAT</span>
          <input v-model="latInput" class="admin-input" type="number" step="0.000001" min="-90" max="90" />
        </label>
        <button type="button" class="admin-btn admin-btn--sm coord-picker__locate" @click="locateManual">定位</button>
      </div>

      <div class="coord-picker__map-wrap">
        <div ref="mapContainer" class="coord-picker__map" role="application" aria-label="坐标拾取地图" />
        <div v-if="mapLoading" class="coord-picker__overlay">// 地图加载中…</div>
        <div v-if="loadError" class="coord-picker__overlay coord-picker__overlay--error">
          <span>// {{ loadError }}</span>
          <span>// 申请地址：{{ AMAP_KEY_URL }}</span>
        </div>
      </div>

      <p v-if="pickedText" class="coord-picker__result">已选：{{ pickedText }}</p>
      <template #footer>
        <button type="button" class="admin-btn admin-btn--primary" @click="closeMap">[ 完成 ]</button>
      </template>
    </AdminModal>
  </div>
</template>

<style scoped lang="scss">
.coord-picker {
  display: flex;
  flex-direction: column;
  gap: 6px;
  min-width: 0;

  &__bar {
    display: flex;
    gap: 8px;
    min-width: 0;
  }

  &__input {
    flex: 1;
    min-width: 0;
    cursor: default;
  }

  &__open {
    flex: none;
  }

  &__hint {
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  &__manual {
    display: flex;
    align-items: flex-end;
    gap: 10px;
    margin-bottom: 12px;
  }

  &__axis {
    display: flex;
    flex: 1;
    flex-direction: column;
    gap: 4px;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 10px;
    color: var(--hud-sub);
  }

  /* 输入框有 8px 上下 padding，实际高于按钮的 min-height:30px，统一锁成同一高度 */
  &__manual {
    .admin-input,
    .coord-picker__locate {
      box-sizing: border-box;
      height: 36px;
      min-height: 36px;
    }
  }

  &__map-wrap {
    position: relative;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
  }

  /* 地图容器必须有固定高度，否则 SDK 无法渲染 */
  &__map {
    width: 100%;
    height: 420px;
  }

  &__overlay {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 8px;
    background: rgb(0 0 0 / 55%);
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-white);
    text-align: center;

    &--error {
      color: var(--hud-red);
    }
  }

  &__result {
    margin: 10px 0 0;
    font-family: 'SFMono-Regular', Consolas, monospace;
    font-size: 11px;
    color: var(--hud-red);
    word-break: break-all;
  }
}

@media (max-width: 640px) {
  .coord-picker {
    &__bar {
      flex-direction: column;
    }

    &__map {
      height: 320px;
    }
  }
}
</style>
