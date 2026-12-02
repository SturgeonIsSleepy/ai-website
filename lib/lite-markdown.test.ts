import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseInlineMarkdown,
  parseMarkdownBlocks,
  sanitizeHref,
} from './lite-markdown';

test('parseMarkdownBlocks parses headings, lists, code blocks, blockquotes, and GFM tables', () => {
  const md = [
    '## 架构概览',
    '',
    '支持 **加粗** 与 `inline_code`。',
    '',
    '| 城市 | 气温 |',
    '| --- | --- |',
    '| 北京 | **4°C** |',
    '',
    '> 温差结论：相差 7°C',
    '',
    '```ts',
    'const x = 1;',
    '```',
  ].join('\n');

  const blocks = parseMarkdownBlocks(md);
  assert.equal(blocks[0].type, 'heading');
  assert.equal(blocks[1].type, 'paragraph');
  assert.equal(blocks[2].type, 'table');
  assert.equal(blocks[3].type, 'blockquote');
  assert.equal(blocks[4].type, 'code');
  if (blocks[2].type === 'table') {
    assert.equal(blocks[2].headers.length, 2);
    assert.equal(blocks[2].rows.length, 1);
  }
});

test('sanitizeHref rejects javascript: URLs and preserves https links', () => {
  assert.equal(sanitizeHref('https://example.com/docs'), 'https://example.com/docs');
  assert.equal(sanitizeHref('javascript:alert(1)'), null);
  const nodes = parseInlineMarkdown('[click](javascript:alert(1))');
  assert.equal(nodes[0].type, 'text');
});
