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

const photo = 'assets/visits/disney-20260912.jpg';
const sample = {provider:'tencent',poiId:'test',name:'公园',lat:31,lng:121,photo,visitedOn:'2025-01-01'};
async function openAlbum(page,places,query='') {
  await page.route('**/public-places.json',route=>route.fulfill({json:{places}}));
  await page.goto('/album.html'+query);
  await expect(page.locator('.print:not([data-side])')).toBeVisible();
}

test.describe('touch album',()=>{
  test.use({hasTouch:true});
  test('drag follows touch, rebounds, cancels and changes only once after reversal',async ({page})=>{
    await openAlbum(page,[sample,{...sample,poiId:'2',name:'乐园',visitedOn:'2026-09-12'},
      {...sample,poiId:'3',name:'博物馆',visitedOn:'2026-11-01'}],'?play=1');
    const front=page.locator('.print:not([data-side])');
    const client=await page.context().newCDPSession(page);
    const touch=(type,x)=>client.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y:400}]});
    const left=async()=>Math.round((await front.boundingBox()).x);
    const origin=await left();
    await touch('touchStart',180);
    await touch('touchMove',155);
    await expect.poll(left).toBeLessThan(origin-15);
    await touch('touchEnd');
    await expect.poll(left).toBe(origin);
    await expect(page.locator('#play')).toHaveAccessibleName('播放胶卷');
    await touch('touchStart',180);
    await touch('touchMove',10);
    await touch('touchCancel');
    await expect.poll(left).toBe(origin);
    await expect(page.locator('#count')).toHaveText('01 / 03');
    await page.emulateMedia({reducedMotion:'reduce'});
    await touch('touchStart',180);
    await touch('touchMove',290);
    await touch('touchMove',5);
    await touch('touchEnd');
    await page.setViewportSize({width:812,height:375});
    await expect(page.locator('#count')).toHaveText('02 / 03');
    await expect(front).toContainText('乐园2026.09.122岁3个月');
    await page.keyboard.press('ArrowRight');
    await expect(front).toContainText('博物馆');
  });
});

test('long names leave the date on a legible dark plate and controls reachable',async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await openAlbum(page,[{...sample,name:'很长的公园名称'.repeat(8)}, {...sample,poiId:'2'}]);
  for (const [width,height] of [[320,568],[1024,768],[844,390]]) {
    await page.setViewportSize({width,height});
    const date=page.locator('.print:not([data-side]) time');
    await expect(date).toBeInViewport({ratio:1});
    expect((await date.boundingBox()).y+(await date.boundingBox()).height).toBeLessThan((await page.locator('nav').boundingBox()).y);
    const contrast=await date.evaluate(el=>{
      function luminance(rgb) {
        const [r,g,b]=rgb.match(/[0-9.]+/g).map(n=>n/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return .2126*r+.7152*g+.0722*b;
      }
      const style=getComputedStyle(el);
      return (luminance(style.color)+.05)/(luminance(style.backgroundColor)+.05);
    });
    expect(contrast).toBeGreaterThanOrEqual(4.5);
    await page.locator('#prev').focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#play')).toBeFocused();
    await expect(page.locator('#play')).toHaveCSS('outline-style','solid');
  }
});

test('large album orders repeats and same-day visits, recovers a broken photo after reconnect',async ({page,context})=>{
  const places=Array.from({length:120},(_,i)=>({...sample,poiId:String(i),name:'长地名'.repeat(20)+i,
    photo:'assets/visits/sample-'+i+'.jpg'}));
  places[0].visits=[{...places[0]},{visitedOn:'2025-02-01'}, {...sample,visitedOn:'2024-12-01'}];
  places.push({...sample,poiId:'missing',photo:''});
  await page.route('**/visits/sample-*.jpg',route=>route.fulfill({path:photo}));
  await page.route('**/visits/sample-0.jpg',route=>route.abort(),{times:1});
  await openAlbum(page,places);
  const front=page.locator('.print:not([data-side])');
  await expect(page.locator('#count')).toHaveText('01 / 121');
  await expect(front.locator('time')).toHaveText('2024.12.01');
  await page.locator('#next').click();
  await expect(front).toContainText('重试');
  await context.setOffline(true);
  await context.setOffline(false);
  await expect(front).not.toContainText('重试');
  await front.locator('img').evaluate(img=>img.decode());
  await expect(page.locator('#count')).toHaveText('02 / 121');
  for(let i=0;i<20;i++) await page.keyboard.press('ArrowRight');
  await expect(front.locator('.place')).toHaveText(places[20].name);
  await expect(front.locator('img')).toHaveAttribute('src',places[20].photo);
  await front.locator('img').evaluate(img=>img.decode());
});

test('arrow keys keep focus on the visible print',async ({page})=>{
  await openAlbum(page,[sample,{...sample,poiId:'other'}]);
  const front=page.locator('.print:not([data-side])');
  await front.focus();
  await page.keyboard.press('ArrowRight');
  await expect(front).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(front).toBeFocused();
});

test('turning pages offline recovers the failed frame on reconnection',async ({page,context})=>{
  const photos=[photo,'assets/visits/bfc-20260919.jpg','assets/visits/bfc-20261129.jpg',
    'assets/visits/baiyulan-guangchang-20251206.jpg'];
  await openAlbum(page,photos.map((photo,i)=>({...sample,photo,poiId:String(i)})));
  const front=page.locator('.print:not([data-side])');
  await front.locator('img').evaluate(img=>img.decode());
  await context.setOffline(true);
  const failed=page.waitForEvent('requestfailed',r=>r.url().endsWith(photos[2]));
  await page.keyboard.press('ArrowRight');
  await failed;
  await page.keyboard.press('ArrowRight');
  await expect(front).toContainText('重试');
  await context.setOffline(false);
  await expect(front).not.toContainText('重试');
  await expect(front.locator('img')).toHaveAttribute('src',photos[2]);
  await front.locator('img').evaluate(img=>img.decode());
  await expect(page.locator('#count')).toHaveText('03 / 04');
});
