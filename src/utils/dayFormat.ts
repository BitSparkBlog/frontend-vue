import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import relativeTime from 'dayjs/plugin/relativeTime';

dayjs.extend(relativeTime);
dayjs.locale('zh-cn');

/** 格式化日期 */
export function dayFormat(date?: string | number | Date, format = 'YYYY-MM-DD'): string {
  if (!date) return '';
  return dayjs(date).format(format);
}

/** 日期 + 时间 */
export function dayTime(date?: string | number | Date): string {
  return dayFormat(date, 'YYYY-MM-DD HH:mm:ss');
}

/** 相对时间标签 */
export function getRelativeTimeLabel(date?: string | number | Date): string {
  if (!date) return '';
  const target = dayjs(date);
  const now = dayjs();
  const diffMinutes = now.diff(target, 'minute');
  if (diffMinutes < 1) return '刚刚';
  if (diffMinutes < 60) return `${diffMinutes} 分钟前`;
  const diffHours = now.diff(target, 'hour');
  if (diffHours < 24) return `${diffHours} 小时前`;
  const diffDays = now.diff(target, 'day');
  if (diffDays < 30) return `${diffDays} 天前`;
  return target.format('YYYY-MM-DD');
}

/** 运行时长（起始日期 → 现在） */
export function getRunTime(startDate: string) {
  const start = dayjs(startDate);
  const now = dayjs();
  const totalDays = now.diff(start, 'day');
  const years = now.diff(start, 'year');
  const months = now.diff(start.add(years, 'year'), 'month');
  const days = now.diff(start.add(years, 'year').add(months, 'month'), 'day');
  const hours = now.hour();
  const minutes = now.minute();
  const seconds = now.second();
  return { years, months, days, hours, minutes, seconds, totalDays };
}

export default dayjs;
