import assert from 'node:assert/strict';
import { test } from 'node:test';
import { safeHref, safeSrc, stableJson } from './urls';

test('links: web, mail, phone and page links pass; script links do not', () => {
  assert.equal(safeHref('https://facebook.com/rosy'), 'https://facebook.com/rosy');
  assert.equal(safeHref('mailto:a@b.vn'), 'mailto:a@b.vn');
  assert.equal(safeHref('tel:0912345678'), 'tel:0912345678');
  assert.equal(safeHref('facebook.com/rosy'), 'https://facebook.com/rosy');
  assert.equal(safeHref('#lien-he'), '#lien-he');
  assert.equal(safeHref('javascript:alert(1)'), '');
  assert.equal(safeHref(' JavaScript:alert(1)'), '');
  assert.equal(safeHref('data:text/html,<script>'), '');
});

test('images: only uploads and web images', () => {
  assert.equal(safeSrc('/api/site/assets/abc'), '/api/site/assets/abc');
  assert.equal(safeSrc('https://cdn.example.com/a.png'), 'https://cdn.example.com/a.png');
  assert.equal(safeSrc('javascript:alert(1)'), '');
  assert.equal(safeSrc('data:image/svg+xml,<svg onload=1>'), '');
});

test('content compares equal whatever the key order', () => {
  assert.equal(stableJson({ b: 1, a: [{ y: 2, x: 1 }] }), stableJson({ a: [{ x: 1, y: 2 }], b: 1 }));
  assert.notEqual(stableJson([1, 2]), stableJson([2, 1]));
});
