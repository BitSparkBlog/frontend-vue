import { ref, toValue, watch, type MaybeRefOrGetter, type Ref } from 'vue';

/**
 * 后台列表的本地可编辑副本。
 *
 * section 数据在 onMounted 由 useSection 异步拉取，组件 setup 时源数组往往还是空的，
 * 若直接 `ref([...source])` 做一次性拷贝，接口数据随后 splice 进源数组时副本不会更新，
 * 列表就会一直空白。这里在源数组到位后再把数据补进本地副本。
 *
 * 复制策略交给 clone：不传则只复制数组（元素共享，与原 `[...source]` 一致）；
 * 传入则逐项复制（与原 `source.map(clone)` 一致）。
 * 补入仅在本地副本为空时进行，不覆盖用户在页面上的本地增删改。
 */
export function useSyncedRows<T>(
  source: MaybeRefOrGetter<T[]>,
  clone: ((item: T) => T) | null = null,
): Ref<T[]> {
  const copy = (list: T[]): T[] => (clone ? list.map(clone) : [...list]);
  const rows = ref<T[]>(copy(toValue(source))) as Ref<T[]>;

  watch(
    () => toValue(source),
    (list) => {
      if (list?.length && rows.value.length === 0) {
        rows.value.splice(0, 0, ...copy(list));
      }
    },
    { deep: true, immediate: true }
  );

  return rows;
}
