import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { sanitizeSafeHttpsUrl } from './security.ts';

describe('sanitizeSafeHttpsUrl', () => {
  it('accepts valid HTTPS profile image URLs', () => {
    const url = 'https://lh3.googleusercontent.com/a/ACg8ocL_avatar=s96-c';
    assert.equal(sanitizeSafeHttpsUrl(url), url);
    assert.equal(sanitizeSafeHttpsUrl(`  ${url}  `), url);
  });

  it('rejects javascript:, data:, and plain http: URLs', () => {
    assert.equal(sanitizeSafeHttpsUrl('javascript:alert(1)'), undefined);
    assert.equal(sanitizeSafeHttpsUrl('JAVASCRIPT:alert(1)'), undefined);
    assert.equal(sanitizeSafeHttpsUrl('data:text/html,<script>alert(1)</script>'), undefined);
    assert.equal(sanitizeSafeHttpsUrl('http://example.com/avatar.png'), undefined);
    assert.equal(sanitizeSafeHttpsUrl('file:///etc/passwd'), undefined);
  });

  it('rejects empty, non-string, control-character, and oversized inputs', () => {
    assert.equal(sanitizeSafeHttpsUrl(undefined), undefined);
    assert.equal(sanitizeSafeHttpsUrl(null), undefined);
    assert.equal(sanitizeSafeHttpsUrl(12345), undefined);
    assert.equal(sanitizeSafeHttpsUrl('   '), undefined);
    assert.equal(sanitizeSafeHttpsUrl('https://example.com/\nfoo.png'), undefined);
    const oversized = `https://example.com/${'a'.repeat(490)}`;
    assert.equal(sanitizeSafeHttpsUrl(oversized), undefined);
  });
});
