import {test,expect} from './fixtures.mjs';
import {createServer} from 'node:http';
import {readFileSync} from 'node:fs';

test('installed old address worker upgrades without losing other tools or favorites', async ({page,context}) => {
  const scope = '/usa/nyc-attractions/';
  const oldWorker = "self.addEventListener('install',e=>e.waitUntil(caches.open('openaa-nyc-attractions-old')));self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));";
  let upgraded = false;
  const server = createServer((req,res) => {
    const path = req.url.split('?')[0];
    res.setHeader('Cache-Control','no-store');
    if (path === scope+'sw.js') {
      res.setHeader('Content-Type','application/javascript');
      res.end(upgraded ? readFileSync('dist'+scope+'sw.js') : oldWorker);
    } else {
      res.setHeader('Content-Type','text/html; charset=utf-8');
      res.end(upgraded && path===scope ? readFileSync('dist'+scope+'index.html') : '<title>旧版实例</title>');
    }
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin = 'http://127.0.0.1:'+server.address().port;
  try {
    await page.goto(origin+scope);
    await page.evaluate(async () => {
      await navigator.serviceWorker.register('./sw.js');
      await navigator.serviceWorker.ready;
      for(const id of ['life-ledger','expense-record','usd-rmb']) await caches.open('openaa-'+id+'-keep');
      localStorage.setItem('openaa_tools_fav_v1','["brand-stores"]');
      localStorage.setItem('openaa_tools_recent_v1','["nyc-attractions"]');
    });
    upgraded=true;
    await page.evaluate(async () => {const reg=await navigator.serviceWorker.ready; await reg.update();});
    await expect.poll(()=>page.evaluate(()=>caches.has('openaa-nyc-attractions-old'))).toBe(false);
    await context.setOffline(true);
    await page.reload();
    await expect(page.getByText(/当前离线/)).toBeVisible();
    await page.route('https://nav.openaa.com/**',route=>route.fulfill({contentType:'text/html',body:'<h1>Nav</h1>'}));
    await context.setOffline(false);
    await expect(page).toHaveURL(/https:\/\/nav\.openaa\.com\/category\/nyc-address\//);
    await page.goto(origin+'/inspect');
    const state=await page.evaluate(async()=>({keys:await caches.keys(),fav:localStorage.getItem('openaa_tools_fav_v1'),recent:localStorage.getItem('openaa_tools_recent_v1')}));
    expect(state.keys.sort()).toEqual(['openaa-expense-record-keep','openaa-life-ledger-keep','openaa-usd-rmb-keep']);
    expect(state.fav).toBe('["brand-stores"]');
    expect(state.recent).toBe('["nyc-attractions"]');
  } finally {
    await context.setOffline(false);
    server.closeAllConnections();server.close();
  }
});
