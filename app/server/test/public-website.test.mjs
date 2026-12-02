import assert from 'node:assert/strict';
import test from 'node:test';
import { publicSiteUrl, resolvePublicAddress, extractPublicPage, importPublicWebsite } from '../src/public-website.mjs';

test('website references accept public HTTP URLs and reject local names, credentials and non-web ports', () => {
  assert.equal(publicSiteUrl('https://shop.example/products/item#photos').href, 'https://shop.example/products/item');
  for (const value of ['file:///example', 'https://localhost', 'https://site.local', 'https://intranet', 'https://user:password@site.example', 'https://site.example:8443']) {
    assert.throws(() => publicSiteUrl(value));
  }
});

test('resolved website addresses must all be public', async () => {
  const target = publicSiteUrl('https://site.example');
  const external = { address: '93.184.216.34', family: 4 };
  assert.deepEqual(await resolvePublicAddress(target, undefined, async () => [external]), external);
  for (const address of ['127.0.0.1', '10.2.3.4', '169.254.169.254', '100.64.0.1', '::1', '::ffff:192.168.1.1', 'fd00::1']) {
    await assert.rejects(resolvePublicAddress(target, undefined, async () => [external, { address, family: address.includes(':') ? 6 : 4 }]));
  }
});

test('website preview reads visible text without executing or including scripts', () => {
  const preview = extractPublicPage(Buffer.from('<title>테스트 상점</title><nav>메뉴</nav><main><h1>상품 소개</h1><p>제품 설명</p><script>not page text</script></main>'));
  assert.equal(preview.name, '테스트 상점');
  assert.match(preview.text, /상품 소개\s+제품 설명/);
  assert.doesNotMatch(preview.text, /메뉴|not page text/);
});

test('a website that declines to serve its body can still be attached as a link', async () => {
  const result = await importPublicWebsite('https://shop.example/products/item', async () => null);
  assert.deepEqual(result, { name: 'shop.example', text: '', source: 'web', url: 'https://shop.example/products/item' });
});
