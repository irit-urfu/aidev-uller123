import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import os from 'node:os';
import { setTimeout as delay } from 'node:timers/promises';
import { preview } from 'vite';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE_MODULE).href);
const server = await preview({ build: {outDir: process.argv[2]}, preview: { host: '127.0.0.1', port: 0 }, logLevel: 'error' });
const base = 'http://127.0.0.1:' + server.httpServer.address().port + '/';
const browser = await chromium.launch({channel: 'chrome'});
console.log(process.version, os.release(), os.cpus()[0].model, 'Chrome', browser.version());
try {
  if (process.argv[3] === 'load') {
    const pages = await Promise.all(Array.from({length: 20}, () => browser.newPage()));
    let responses = 0, errors = 0;
    const failures = new Map();
    function record(reason, url) {
      errors++;
      const key = reason + ' ' + new URL(url).pathname;
      failures.set(key, (failures.get(key) ?? 0) + 1);
    }
    for (const page of pages) {
      page.on('response', r => { responses++; if (r.status() >= 400) record(r.status(), r.url()); });
      page.on('requestfailed', request => { responses++; record(request.failure()?.errorText, request.url()); });
    }
    const start = Date.now();
    for (let tick = 0; tick < 60; tick++) {
      await delay(Math.max(0, start + tick * 10000 - Date.now()));
      await Promise.all(pages.map(async page => {
        await page.goto(base + '?open=' + tick + (tick % 2 ? '#route/BENCH-21' : ''));
        await page.locator(tick % 2 ? 'article ol li:nth-child(10)' : '.route-card').first().waitFor();
        await page.waitForLoadState('networkidle');
      }));
    }
    await delay(Math.max(0, start + 600000 - Date.now()));
    console.log(JSON.stringify({users:20, openings:1200, seconds:(Date.now()-start)/1000, responses, errors}));
    console.log('Failures:', JSON.stringify([...failures]));
    assert(errors / responses <= .01);
  } else {
    for (const screen of ['catalog', 'route/BENCH-21']) {
      const lcp = [];
      for (let i=0; i<10; i++) {
        const page = await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:2});
        const client = await page.context().newCDPSession(page);
        await client.send('Network.enable');
        await client.send('Network.setCacheDisabled', {cacheDisabled:true});
        await client.send('Network.emulateNetworkConditions', {offline:false,latency:100,downloadThroughput:1250000,uploadThroughput:1250000});
        await client.send('Emulation.setCPUThrottlingRate',{rate:4});
        await page.addInitScript(() => { new PerformanceObserver(list => { window.benchLCP = list.getEntries().at(-1).startTime; }).observe({type:'largest-contentful-paint', buffered:true}); });
        await page.goto(base+'#'+screen);
        await page.locator(screen==='catalog'?'.route-card':'article ol li:nth-child(10)').first().waitFor();
        await page.waitForLoadState('networkidle');
        await page.waitForFunction(()=>window.benchLCP>0);
        lcp.push(await page.evaluate(()=>window.benchLCP));
        if (screen==='catalog' && i===9) {
          const timings = await page.evaluate(async () => {
            const values={};
            for (const [name, selector] of Object.entries({filter:'.topic',sort:'select',favorite:'.save-walk'})) {
              values[name]=[];
              for (let n=0;n<20;n++) {
                const node=document.querySelector(selector);
                const start=performance.now();
                if (name==='sort') {node.selectedIndex=1-node.selectedIndex;node.dispatchEvent(new Event('change'));}
                else node.click();
                await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
                values[name].push(Math.round(performance.now()-start));
              }
            }
            return values;
          });
          console.log('Actions ms',JSON.stringify(timings));
          if (!Object.values(timings).every(arr=>arr.filter(n=>n<=500).length>=19)) process.exitCode=1;
        }
        await page.context().close();
      }
      console.log('LCP ms',screen,JSON.stringify(lcp));
      if (lcp.filter(n=>n<=3000).length<9) process.exitCode=1;
    }
  }
} finally { await browser.close(); await server.close(); }
