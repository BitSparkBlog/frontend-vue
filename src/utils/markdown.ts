import MarkdownIt from 'markdown-it';
// 仅引入常用语言，显著减小打包体积
import hljs from 'highlight.js/lib/common';
import DOMPurify from 'dompurify';
/* 不引入 highlight.js 自带主题：其固定暗色 + 彩虹 token 与 HUD 明暗 token 冲突。
   语法配色统一在 styles/hud.scss 的 .code-block code.hljs 规则里。 */

const md = new MarkdownIt({
  html: true,
  linkify: true,
  breaks: true,
});

/**
 * 代码块整块自行输出。
 * 不能走 markdown-it 默认的 fence + highlight：当 highlight 返回值不以 <pre 开头时，
 * 它会再包一层 <pre><code>；<div> 嵌在 <code> 内是非法 HTML，
 * 浏览器 / DOMPurify 修正后会留下一个空 pre，表现为代码块上下各一大块空白。
 */
function renderCodeBlock(str: string, lang: string): string {
  const language = lang && hljs.getLanguage(lang) ? lang : 'plaintext';
  const highlighted = (() => {
    try {
      return hljs.highlight(str, { language }).value;
    } catch {
      return md.utils.escapeHtml(str);
    }
  })();

  const label = language === 'plaintext' ? 'TEXT' : language.toUpperCase();

  // 逐行包一层，左侧渲染行号（对齐源站的 with-line-number）
  const lines = highlighted.replace(/\n$/, '').split('\n');
  const lineCount = lines.length;
  const body = lines
    .map(
      (line, i) =>
        `<span class="code-line"><span class="code-line__no">${i + 1}</span>` +
        `<span class="code-line__content">${line || ' '}</span></span>`,
    )
    .join('');

  // 超过 10 行先折叠，点击展开（源站同款行为）
  const isLong = lineCount > 10;

  return `<div class="code-block${isLong ? ' is-collapsed' : ''}" data-lang="${label}" data-lines="${lineCount}">
  <div class="code-block__bar">
    <span class="code-block__dots" aria-hidden="true"></span>
    <span class="code-block__lang">${label}</span>
    <button class="code-block__copy" data-code="${encodeURIComponent(str)}">
      <i class="ri-file-copy-line" aria-hidden="true"></i><span>复制</span>
    </button>
  </div>
  <pre class="code-block__pre"><code class="hljs language-${language}">${body}</code></pre>
  ${isLong ? `<button class="code-block__toggle">展开代码 (${lineCount} 行)</button>` : ''}
</div>`;
}

md.renderer.rules.fence = (tokens, idx) => {
  const token = tokens[idx];
  const lang = (token.info || '').trim().split(/\s+/)[0] || '';
  return renderCodeBlock(token.content, lang);
};

/**
 * 表格：整块套一层 HUD 终端框架（网格底 + 四角角标 + 读数 bar）。
 * 扫描到 table_close 统计数据行 / 列，输出 [ N × M ] 读数，与文末板块语言一致。
 */
md.renderer.rules.table_open = (tokens, idx) => {
  let rows = 0;
  let cols = 0;
  let inBody = false;
  for (let i = idx + 1; i < tokens.length; i++) {
    const token = tokens[i];
    if (token.type === 'table_close') break;
    if (token.type === 'thead_open') inBody = false;
    if (token.type === 'tbody_open') inBody = true;
    if (token.type === 'th_open' && !inBody) cols++;
    if (token.type === 'tr_open' && inBody) rows++;
  }
  const meta = `[ ${String(rows).padStart(2, '0')} × ${String(cols).padStart(2, '0')} ]`;
  return (
    '<div class="md-table hud-frame">' +
    '<div class="md-table__bar">' +
    '<span class="md-table__square" aria-hidden="true"></span>' +
    '<span class="md-table__cn">数据表</span>' +
    '<span class="md-table__en">// DATA_TABLE</span>' +
    `<span class="md-table__meta">${meta}</span>` +
    '</div>' +
    '<div class="md-table__scroll"><table>'
  );
};

md.renderer.rules.table_close = () => '</table></div></div>';

/** 处理标题锚点 id */
md.renderer.rules.heading_open = (tokens, idx, options, _env, self) => {
  const token = tokens[idx];
  const inline = tokens[idx + 1];
  if (inline && inline.type === 'inline') {
    const text = inline.content;
    const slug = slugify(text);
    token.attrSet('id', slug);
    token.attrJoin('class', 'md-heading');
  }
  return self.renderToken(tokens, idx, options);
};

/** 图片增加懒加载 + 包裹 */
md.renderer.rules.image = (tokens, idx, options, env, self) => {
  const token = tokens[idx];
  token.attrSet('loading', 'lazy');
  token.attrJoin('class', 'md-image');
  return self.renderToken(tokens, idx, options);
};

/** 链接新窗口打开 */
md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
  tokens[idx].attrSet('target', '_blank');
  tokens[idx].attrSet('rel', 'noopener noreferrer');
  return self.renderToken(tokens, idx, options);
};

export function slugify(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\s]+/g, '-')
    .replace(/[^\w\u4e00-\u9fa5-]/g, '');
}

export interface Heading {
  level: number;
  text: string;
  slug: string;
}

/** 提取正文第一张图片，兼容 Markdown 语法与 HTML img 标签 */
export function extractFirstImage(markdown = ''): string {
  const find = (tokens: ReturnType<typeof md.parse>): string => {
    for (const token of tokens) {
      if (token.type === 'image') {
        const src = token.attrGet('src') ?? '';
        if (src) return src;
      }
      if (token.type === 'html_inline' || token.type === 'html_block') {
        const match = /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(token.content);
        const src = match?.[1] ?? match?.[2] ?? match?.[3] ?? '';
        if (src) return src;
      }
      if (token.children) {
        const src = find(token.children);
        if (src) return src;
      }
    }
    return '';
  };
  return find(md.parse(markdown, {}));
}

/** 从 Markdown 中提取标题（用于 TOC） */
export function extractArticleHeadings(markdown = ''): Heading[] {
  const headings: Heading[] = [];
  const lines = markdown.split('\n');
  let inCode = false;
  for (const line of lines) {
    if (line.trim().startsWith('```')) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const match = /^(#{1,4})\s+(.*)$/.exec(line.trim());
    if (match) {
      const level = match[1].length;
      const text = match[2].replace(/[*`_]/g, '').trim();
      headings.push({ level, text, slug: slugify(text) });
    }
  }
  return headings;
}

/** 渲染 Markdown → 安全的 HTML */
export function renderMarkdown(source = ''): string {
  const raw = md.render(source);
  return DOMPurify.sanitize(raw, {
    ADD_ATTR: ['target', 'loading', 'data-code', 'data-lang', 'data-lines', 'id'],
  });
}

export default md;
