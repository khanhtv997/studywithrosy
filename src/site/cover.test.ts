import assert from 'node:assert/strict';
import { test } from 'node:test';
import { coverTopic } from './GeneratedCover';
import { blogPack } from '../../shared/blog-pack';

test('every ready-made post gets a fitting cover motif', () => {
  assert.equal(coverTopic('gap-go-co-rosy-nguyen-thi-tuyet-nhung', '').motif, 'Hello!');
  assert.equal(coverTopic('meo-lam-bai-thi-tieng-anh-vao-lop-10', '').motif, 'A+');
  assert.equal(coverTopic('cau-dieu-kien-loai-1-2-3', '').motif, 'If…');
  assert.equal(coverTopic('hien-tai-hoan-thanh-va-qua-khu-don', '').motif, 'have + V3');
  assert.equal(coverTopic('bai-viet-moi-abc123', 'Bài viết mới').motif, 'Aa');
  assert.equal(coverTopic('meo-luyen-nghe-ielts', '').motif, 'Listen');
  for (const post of blogPack()) assert.notEqual(coverTopic(post.slug, post.title).motif, 'Aa', post.slug);
});
