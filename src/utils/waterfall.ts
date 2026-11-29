/**
 * 小红书式瀑布流：封面比例池
 *
 * 同一列里卡片高度必须有差，瀑布流才有错落感；但不能太跳，
 * 所以以 3:4 竖图为主，穿插 1:1 和 4:3，偶尔 4:5。
 * 用文章 id 取模保证同一条数据每次渲染比例一致（不会刷新就变）。
 */
const RATIOS = [0.75, 1, 0.75, 4 / 3, 1, 0.8];

/** 封面宽高比（w / h） */
export function coverRatio(id: string | number): number {
  const seed = typeof id === 'number' ? Math.abs(id) : [...id].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  return RATIOS[seed % RATIOS.length];
}

/** 卡片图片以外的文字区高度（标题固定两行 + 底部一行），用于 JS 分列时估算总高 */
export const WATERFALL_TEXT_H = 78;

/** 卡片在指定列宽下的预估总高：图高（列宽 / 宽高比）+ 文字区 */
export function estimateCardHeight(id: string | number, colWidth: number): number {
  return colWidth / coverRatio(id) + WATERFALL_TEXT_H;
}
