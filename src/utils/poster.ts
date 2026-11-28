/**
 * 生成文章分享海报
 *
 * 纯 Canvas 绘制，不依赖第三方库。输出 750×1120 的 PNG dataURL。
 *
 * 封面图大多在第三方图床，带 CORS 头时可以直接画；不带时
 * `crossOrigin="anonymous"` 会加载失败，canvas 一旦被污染
 * `toDataURL` 直接抛错。所以这里走两遍：先尝试带封面绘制，
 * 失败则回退到纯渐变背景，保证「生成海报」这个动作永远有结果。
 */

export interface PosterOptions {
  title: string;
  description: string;
  cover?: string;
  siteName: string;
  siteUrl: string;
  authorName?: string;
  createTime?: string;
  view?: number;
  likeCount?: number;
}

const W = 750;
const H = 1120;
const COVER_H = 480;
const PAD = 56;
const DPR = 2;

const COLOR = {
  title: '#1e293b',
  body: '#64748b',
  faint: '#94a3b8',
  line: '#e2e8f0',
  primary: '#e63946',
  white: '#ffffff',
};

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image load failed'));
    img.src = src;
  });
}

/** 等比裁切填充，模拟 background-size: cover */
function drawCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
) {
  const scale = Math.max(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
  ctx.restore();
}

/** 按宽度折行，返回实际绘制行数 */
function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number,
): number {
  const chars = [...text];
  let line = '';
  let lines = 0;
  let cursorY = y;

  for (let i = 0; i < chars.length; i++) {
    const test = line + chars[i];
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, cursorY);
      lines++;
      cursorY += lineHeight;
      line = chars[i];
      if (lines >= maxLines) return lines;
    } else {
      line = test;
    }
  }

  if (line && lines < maxLines) {
    ctx.fillText(line, x, cursorY);
    lines++;
  }
  return lines;
}

function drawBase(ctx: CanvasRenderingContext2D, o: PosterOptions, coverImg?: HTMLImageElement) {
  ctx.fillStyle = COLOR.white;
  ctx.fillRect(0, 0, W, H);

  if (coverImg) {
    // 先铺白底再画封面，否则 fillRect 会把封面盖掉
    drawCover(ctx, coverImg, 0, 0, W, COVER_H);

    const fade = ctx.createLinearGradient(0, COVER_H - 170, 0, COVER_H);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(1, COLOR.white);
    ctx.fillStyle = fade;
    ctx.fillRect(0, COVER_H - 170, W, 170);
  } else {
    // 无封面：主色渐变块 + 底部淡出，视觉上不至于空
    const g = ctx.createLinearGradient(0, 0, W, COVER_H);
    g.addColorStop(0, '#e63946');
    g.addColorStop(1, '#9e1b22');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, COVER_H);

    const fade = ctx.createLinearGradient(0, COVER_H - 200, 0, COVER_H);
    fade.addColorStop(0, 'rgba(255,255,255,0)');
    fade.addColorStop(1, COLOR.white);
    ctx.fillStyle = fade;
    ctx.fillRect(0, COVER_H - 200, W, 200);

    // 站点名作为无封面时的主体
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.font = '600 44px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(o.siteName, W / 2, COVER_H - 120);
    ctx.textAlign = 'left';
  }

  let y = COVER_H + 26;

  // 标题
  ctx.fillStyle = COLOR.title;
  ctx.font = '700 34px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
  const titleLines = wrapText(ctx, o.title, PAD, y, W - PAD * 2, 48, 2);
  y += titleLines * 48 + 12;

  // 描述
  if (o.description) {
    ctx.fillStyle = COLOR.body;
    ctx.font = '400 18px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
    const descLines = wrapText(ctx, o.description, PAD, y, W - PAD * 2, 32, 3);
    y += descLines * 32;
  }

  // 分隔线
  const lineY = H - 210;
  ctx.strokeStyle = COLOR.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PAD, lineY);
  ctx.lineTo(W - PAD, lineY);
  ctx.stroke();

  // 元信息
  ctx.fillStyle = COLOR.faint;
  ctx.font = '400 17px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
  const metas: string[] = [];
  if (o.authorName) metas.push(o.authorName);
  if (o.createTime) metas.push(o.createTime);
  if (typeof o.view === 'number') metas.push(`${o.view} 阅读`);
  if (typeof o.likeCount === 'number') metas.push(`${o.likeCount} 点赞`);
  ctx.fillText(metas.join('   ·   '), PAD, lineY + 46);

  // 页脚
  ctx.fillStyle = COLOR.primary;
  ctx.font = '600 22px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(o.siteName, PAD, H - 96);

  ctx.fillStyle = COLOR.faint;
  ctx.font = '400 15px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillText(o.siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, ''), PAD, H - 66);

  // 右下角主色圆点装饰
  ctx.fillStyle = 'rgba(230,57,70,0.12)';
  ctx.beginPath();
  ctx.arc(W - 78, H - 88, 46, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = COLOR.primary;
  ctx.font = '600 20px "PingFang", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('阅', W - 78, H - 81);
  ctx.textAlign = 'left';
}

export async function generateArticlePoster(o: PosterOptions): Promise<string> {
  // Canvas 不等 @font-face：字体没就绪时 ctx.font 会静默回退到系统字体，
  // 于是海报上的字和页面不是同一套。这里先把用到的字重显式加载一遍。
  if (typeof document.fonts?.load === 'function') {
    try {
      await Promise.all([
        document.fonts.load('400 16px "PingFang"', o.title),
        document.fonts.load('700 16px "PingFang"', o.title),
      ]);
    } catch {
      // 加载失败就按回退字体继续画，不阻塞海报生成
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = W * DPR;
  canvas.height = H * DPR;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas 2d context unavailable');
  ctx.scale(DPR, DPR);

  // 第一遍：带封面
  if (o.cover) {
    try {
      const img = await loadImage(o.cover);
      drawBase(ctx, o, img);
      return canvas.toDataURL('image/png');
    } catch {
      // 跨域 / 加载失败 → 重画一遍不带封面的
      ctx.clearRect(0, 0, W, H);
    }
  }

  drawBase(ctx, o);
  return canvas.toDataURL('image/png');
}
