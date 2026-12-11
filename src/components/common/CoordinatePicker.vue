<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref, watch } from 'vue';
import AppIcon from '@/components/common/AppIcon.vue';
import AdminModal from '@/components/admin/AdminModal.vue';

/**
 * 坐标拾取组件
 * - 合规地图服务商：腾讯位置服务（GCJ-02）
 * - Key 只从 VITE_TMAP_KEY 读取，源码内不内置任何可用密钥
 * - 未配置 Key 时仍可手动输入经纬度，地图区给出配置提示
 *
 * 输出格式：地址（可选） + 英文括号包裹的 `经度,纬度`，例如：
 *   广东省深圳市南山区 (114.057900,22.543100)
 *   114.057900,22.543100
 */
const props = withDefaults(
  defineProps<{
    modelValue?: string;
    placeholder?: string;
  }>(),
  { modelValue: '', placeholder: '点击拾取坐标或直接输入 经度,纬度' }
);
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>();

/* -------------------- 腾讯地图 SDK 最小类型 -------------------- */
type LatLngLike = { lat: number; lng: number };
interface TMapLike {
  LatLng: new (lat: number, lng: number) => LatLngLike;
  Map: new (
    container: HTMLElement,
    options: { center: LatLngLike; zoom: number }
  ) => {
    on: (event: string, handler: (evt: { latLng?: LatLngLike }) => void) => void;
    setCenter: (position: LatLngLike) => void;
    destroy?: () => void;
  };
  MultiMarker: new (options: unknown) => {
    setGeometries: (geometries: unknown[]) => void;
  };
  MarkerStyle: new (options: unknown) => unknown;
  service?: {
    Geocoder?: new () => {
      getAddress: (options: { location: LatLngLike }) => Promise<{
        result?: {
          address?: string;
          formatted_addresses?: { recommend?: string };
        };
      }>;
    };
  };
}
declare global {
  interface Window {
    TMap?: TMapLike;
    __tmapLoader?: Promise<TMapLike>;
  }
}

/** 源码里只保留占位符，真实 Key 由部署方在 .env.local 配置 */
const TMAP_KEY_PLACEHOLDER = '请到腾讯位置服务开放平台申请自己的 Key 并替换此占位符';
const CHINA_CENTER = { lng: 104.195397, lat: 35.86166 };

/** 红点标记：内联 SVG，不引用官方 demo 图片 */
const PIN_SVG = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="20" height="28" viewBox="0 0 20 28"><path fill="#e63946" stroke="#ffffff" stroke-width="1.5" d="M10 1C5.3 1 1.5 4.8 1.5 9.5c0 6 8.5 17 8.5 17s8.5-11 8.5-17C18.5 4.8 14.7 1 10 1z"/><circle cx="10" cy="9.5" r="3.2" fill="#ffffff"/></svg>'
)}`;

const mapOpen = ref(false);
const mapContainer = ref<HTMLElement | null>(null);
const loadError = ref('');
const mapLoading = ref(false);
const lngInput = ref('');
const latInput = ref('');
const pickedText = ref('');

let map: InstanceType<TMapLike['Map']> | null = null;
let markerLayer: InstanceType<TMapLike['MultiMarker']> | null = null;
let currentTMap: TMapLike | null = null;

/** 从已有文本中提取 `经度,纬度`，兼容中英文逗号与括号写法 */
function parseCoordinate(value: string): LatLngLike | null {
  const match = value.match(/(-?\d+(?:\.\d+)?)\s*[,，]\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;
  const lng = Number(match[1]);
  const lat = Number(match[2]);
  if (!Number.isFinite(lng) || !Number.isFinite(lat)) return null;
  if (lng < -180 || lng > 180 || lat < -90 || lat > 90) return null;
  return { lat, lng };
}

function formatValue(lng: number, lat: number, address = ''): string {
  const coord = `${lng.toFixed(6)},${lat.toFixed(6)}`;
  return address ? `${address} (${coord})` : coord;
}

function commit(lng: number, lat: number, address = '') {
  pickedText.value = formatValue(lng, lat, address);
  emit('update:modelValue', pickedText.value);
}

function loadTMap(): Promise<TMapLike> {
  if (window.TMap) return Promise.resolve(window.TMap);
  if (window.__tmapLoader) return window.__tmapLoader;

  const key = (import.meta.env.VITE_TMAP_KEY ?? '').trim() || TMAP_KEY_PLACEHOLDER;
  if (key === TMAP_KEY_PLACEHOLDER) {
    return Promise.reject(new Error('尚未配置地图 Key：请在前端 .env.local 设置 VITE_TMAP_KEY'));
  }

  window.__tmapLoader = new Promise<TMapLike>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://map.qq.com/api/gljs?v=1.exp&libraries=service&key=${encodeURIComponent(key)}`;
    script.async = true;
    script.onload = () => (window.TMap ? resolve(window.TMap) : reject(new Error('地图 SDK 未就绪')));
    script.onerror = () => reject(new Error('地图 SDK 加载失败，请检查网络、Key 与域名白名单'));
    document.head.appendChild(script);
  });
  return window.__tmapLoader;
}

function setMarker(lng: number, lat: number) {
  if (!currentTMap || !markerLayer) return;
  markerLayer.setGeometries([
    {
      id: 'picked',
      styleId: 'pin',
      position: new currentTMap.LatLng(lat, lng),
    },
  ]);
}

/** 点击地图或手动定位：落点 + 尽力逆地理编码，失败时只保存坐标 */
async function pick(lng: number, lat: number) {
  lngInput.value = lng.toFixed(6);
  latInput.value = lat.toFixed(6);
  setMarker(lng, lat);
  map?.setCenter(new currentTMap!.LatLng(lat, lng));
  commit(lng, lat);

  const geocoder = currentTMap?.service?.Geocoder;
  if (!geocoder) return;
  try {
    const result = await new geocoder().getAddress({ location: new currentTMap!.LatLng(lat, lng) });
    const address = result.result?.address || result.result?.formatted_addresses?.recommend || '';
    if (address) commit(lng, lat, address);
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
  pickedText.value = props.modelValue ?? '';
  const parsed = parseCoordinate(pickedText.value);
  lngInput.value = parsed ? parsed.lng.toFixed(6) : String(CHINA_CENTER.lng);
  latInput.value = parsed ? parsed.lat.toFixed(6) : String(CHINA_CENTER.lat);
  await nextTick();
  if (!mapContainer.value) return;

  mapLoading.value = true;
  try {
    const TMap = await loadTMap();
    currentTMap = TMap;
    const center = parsed ?? CHINA_CENTER;
    map = new TMap.Map(mapContainer.value, {
      center: new TMap.LatLng(center.lat, center.lng),
      zoom: parsed ? 14 : 4,
    });
    markerLayer = new TMap.MultiMarker({
      map,
      styles: {
        pin: new TMap.MarkerStyle({ width: 20, height: 28, anchor: { x: 10, y: 28 }, src: PIN_SVG }),
      },
      geometries: [],
    });
    map.on('click', (evt) => {
      if (!evt.latLng) return;
      void pick(evt.latLng.lng, evt.latLng.lat);
    });
    if (parsed) setMarker(parsed.lng, parsed.lat);
  } catch (error) {
    loadError.value = error instanceof Error ? error.message : '地图初始化失败';
    window.__tmapLoader = undefined;
  } finally {
    mapLoading.value = false;
  }
}

function closeMap() {
  mapOpen.value = false;
  map = null;
  markerLayer = null;
  currentTMap = null;
}

watch(mapOpen, (open) => {
  if (!open) {
    map = null;
    markerLayer = null;
    currentTMap = null;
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
        :value="modelValue"
        class="admin-input coord-picker__input"
        :placeholder="placeholder"
        readonly
      />
      <button type="button" class="admin-btn admin-btn--sm coord-picker__open" @click="openMap">
        <AppIcon name="location-dot" :size="13" /> 拾取坐标
      </button>
    </div>
    <span class="coord-picker__hint">// 腾讯地图 GCJ-02；点击拾取或手动输入「经度,纬度」</span>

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
        <button type="button" class="admin-btn admin-btn--sm" @click="locateManual">定位</button>
      </div>

      <div class="coord-picker__map-wrap">
        <div ref="mapContainer" class="coord-picker__map" role="application" aria-label="坐标拾取地图" />
        <div v-if="mapLoading" class="coord-picker__overlay">// 地图加载中…</div>
        <div v-if="loadError" class="coord-picker__overlay coord-picker__overlay--error">
          <span>// {{ loadError }}</span>
          <span>// 申请地址：https://lbs.qq.com/dev/console/key/manage</span>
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

  &__map-wrap {
    position: relative;
    border: 1px solid var(--hud-line-2);
    background: var(--hud-panel-2);
  }

  /* 地图容器必须有固定高度，否则 GL SDK 无法渲染 */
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
