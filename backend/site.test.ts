import assert from 'node:assert/strict';
import { test } from 'node:test';
import { slugify } from './site/site.service';

test('blog addresses from Vietnamese titles', () => {
  assert.equal(slugify('Gặp gỡ cô Rosy – Nguyễn Thị Tuyết Nhung'), 'gap-go-co-rosy-nguyen-thi-tuyet-nhung');
  assert.equal(slugify('Đề thi IELTS 8.0!'), 'de-thi-ielts-8-0');
  assert.equal(slugify('!!!'), 'bai-viet');
});
