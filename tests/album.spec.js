const { test, expect } = require('@playwright/test');

test('album shows dated visits once, changes age, plays and links back to the map', async ({page}) => {
  await page.clock.install();
  await page.setViewportSize({width:320,height:568});
  const photo = 'assets/visits/disney-20260912.jpg';
  await page.route('**/public-places.json', route => route.fulfill({json:{places:[{
    provider:'tencent',poiId:'test',name:'测试地点',lat:31,lng:121,photo,visitedOn:'2026-09-12',
    visits:[{photo,visitedOn:'2025-01-01'},{photo,visitedOn:'2026-09-12'},{visitedOn:'2025-02-02'}]
  }]}}));
  await page.goto('/album.html');
  const front = page.locator('.print:not([data-side])');
  await expect(front).toContainText('0岁6个月');
  await expect(page.locator('#count')).toHaveText('01 / 02');
  await page.getByRole('button',{name:'下一张',exact:true}).click();
  await expect(front).toContainText('2岁3个月');
  await page.keyboard.press('ArrowLeft');
  await expect(front.locator('time')).toHaveText('2025.01.01');
  await page.getByRole('button',{name:'播放胶卷'}).click();
  await front.focus();
  await expect(page.getByRole('button',{name:'播放胶卷'})).toBeVisible();
  await page.getByRole('button',{name:'播放胶卷'}).click();
  await page.clock.runFor(3900);
  await expect(front.locator('time')).toHaveText('2026.09.12');
  await expect(page.getByRole('button',{name:'播放胶卷'})).toBeVisible();
  await expect(page.getByRole('link',{name:'打开足迹地图'})).toHaveAttribute('href','index.html#poi=test&date=2026-09-12');
});

test('album stays usable when the public file is unavailable', async ({page}) => {
  await page.route('**/public-places.json', route => route.abort());
  await page.goto('/album.html');
  await expect(page.locator('#message')).toContainText('无法加载');
  await expect(page.locator('#play')).toBeDisabled();
  await expect(page.locator('nav a')).toBeVisible();
});
