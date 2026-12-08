// A small Markdown renderer for the README shown on the page (Read me): headings, paragraphs,
// nested lists, tables, fenced code, and inline code, bold, italic and links. Pure.

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A heading's anchor: lower case, letters and digits joined by dashes. */
export function slug(text) {
  return text.toLowerCase().replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
}

/** Inline Markdown → HTML (escaped). */
export function inline(text) {
  const codes = [];
  let s = text.replace(/`([^`]+)`/g, (_, c) => { codes.push(`<code>${esc(c)}</code>`); return `\u0000${codes.length - 1}\u0000`; });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, t, u) => {
    const safe = /^(https?:|#|mailto:)/i.test(u) ? u : '#';
    const ext = /^https?:/i.test(u) ? ' target="_blank" rel="noopener"' : '';
    return `<a href="${safe}"${ext}>${t}</a>`;
  });
  s = s.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  s = s.replace(/(^|[^*\w])\*(?!\s)([^*]+?)\*(?!\w)/g, '$1<em>$2</em>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => codes[Number(i)]);
}

const ITEM = /^(\s*)([-*+]|\d+\.)\s+(.*)$/;
const cells = (line) => line.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

/** Markdown → HTML. Returns {html, headings: [{level, text, id}]}. */
export function renderMarkdown(src) {
  const lines = src.replace(/\r\n?/g, '\n').split('\n');
  const out = [];
  const headings = [];
  const used = new Map();
  let para = [];
  let lists = []; // open lists: {indent, tag}
  let item = null; // the open list item's text lines

  const flushPara = () => { if (para.length) { out.push(`<p>${inline(para.join(' '))}</p>`); para = []; } };
  const flushItem = () => { if (item !== null) { out.push(inline(item.join(' '))); item = null; } };
  const closeLists = (toIndent = -1) => {
    flushItem();
    while (lists.length && lists[lists.length - 1].indent > toIndent) out.push(`</li></${lists.pop().tag}>`);
  };

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^```/.test(line)) {
      flushPara(); closeLists();
      const code = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]); i++) code.push(lines[i]);
      out.push(`<pre><code>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    if (h) {
      flushPara(); closeLists();
      const level = h[1].length;
      const html = inline(h[2]);
      let id = slug(h[2]) || 'section';
      const n = used.get(id) || 0;
      used.set(id, n + 1);
      if (n) id = `${id}-${n}`;
      headings.push({ level, text: h[2].replace(/[*`]/g, ''), id });
      out.push(`<h${level} id="${id}">${html}</h${level}>`);
      continue;
    }
    if (/^\s*\|/.test(line) && /^\s*\|?\s*:?-{3,}/.test(lines[i + 1] || '')) {
      flushPara(); closeLists();
      const head = cells(line);
      const rows = [];
      for (i += 2; i < lines.length && /^\s*\|/.test(lines[i]); i++) rows.push(cells(lines[i]));
      i--;
      out.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${
        rows.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`);
      continue;
    }
    const m = ITEM.exec(line);
    if (m) {
      flushPara();
      const indent = m[1].length;
      const tag = /\d/.test(m[2]) ? 'ol' : 'ul';
      const top = lists[lists.length - 1];
      if (!top || indent > top.indent) {
        flushItem();
        lists.push({ indent, tag });
        out.push(`<${tag}><li>`);
      } else {
        closeLists(indent);
        flushItem();
        const cur = lists[lists.length - 1];
        if (cur && cur.indent === indent) out.push('</li><li>');
        else { lists.push({ indent, tag }); out.push(`<${tag}><li>`); }
      }
      item = [m[3]];
      continue;
    }
    if (!line.trim()) { flushPara(); flushItem(); continue; }
    // Text: carries on a list item when indented under one, else a paragraph.
    if (lists.length && (item !== null || /^\s+/.test(line))) {
      if (item === null) item = [];
      item.push(line.trim());
      continue;
    }
    closeLists();
    para.push(line.trim());
  }
  flushPara();
  closeLists();
  return { html: out.join('\n'), headings };
}
