import { test } from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown, inline, slug } from '../src/markdown.js';

test('inline: code, bold, italic, links, and escaping', () => {
  assert.equal(inline('a **b** *c* `<d>` [e](https://x.y)'), 'a <strong>b</strong> <em>c</em> <code>&lt;d&gt;</code> <a href="https://x.y" target="_blank" rel="noopener">e</a>');
  assert.equal(inline('<script>'), '&lt;script&gt;');
  assert.equal(inline('[x](javascript:alert(1))').includes('javascript'), false);
});

test('renderMarkdown: headings with ids, nested lists, tables and code', () => {
  const { html, headings } = renderMarkdown('# T\n\n## Sections A–D\n- one\n  - sub\n    more\n- two\n\n| a | b |\n| --- | --- |\n| 1 | 2 |\n\n```\nx < y\n```\ntext\nmore');
  assert.deepEqual(headings.map((h) => h.id), ['t', 'sections-a-d']);
  assert.ok(html.replace(/\n/g, '').includes('<ul><li>one<ul><li>sub more</li></ul></li><li>two</li></ul>'), html);
  assert.ok(html.includes('<td>1</td><td>2</td>'));
  assert.ok(html.includes('<pre><code>x &lt; y</code></pre>'));
  assert.ok(html.includes('<p>text more</p>'));
  assert.equal(slug('Synth modules (Synth 1–5)'), 'synth-modules-synth-1-5');
});
