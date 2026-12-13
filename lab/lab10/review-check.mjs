import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFile, mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { preview } from 'vite';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE_MODULE).href);
const release = JSON.parse(await readFile('public/data/routes.v1.json','utf8'));
const server = await preview({ preview: { host: '127.0.0.1', port: 0 }, logLevel:'error' });
const base = 'http://127.0.0.1:'+server.httpServer.address().port+'/';
const byText = (page,text) => page.getByText(text,{exact:true});
const tempWarning='Избранное работает временно и не сохранится после перезагрузки или закрытия вкладки';
async function lateStorageFailure(page) {
  await page.addInitScript(()=>{ let reads=0; Storage.prototype.getItem=()=>{ if(++reads>=2) throw Error('unavailable'); return null; }; });
  await page.goto(base);
  await page.locator('.route-card').first().waitFor();
  await byText(page,tempWarning).waitFor();
}
async function loadingAndReturn(page) {
  const route = release.routes[0];
  let releaseRequest;
  const hold = new Promise(resolve=>{releaseRequest=resolve;});
  await page.route('**/data/routes.v1.json',async req=>{await hold; await req.fulfill({json:release});});
  try {
    await page.goto(base+'#route/'+route.id+'/favorites', {waitUntil:'domcontentloaded'});
    await page.getByRole('link',{name:'Вернуться в избранное'}).waitFor();
    assert(await page.locator('.route-skeleton:visible').count()>=2);
  } finally {releaseRequest();}
  await page.getByRole('heading',{name:route.title,level:1}).waitFor();
  const article=page.locator('article');
  assert.match(await article.innerText(),/типичн|типов/i);
  assert.match(await article.innerText(),new RegExp(route.stops.length+' останов'));
}
async function recover(page) {
  await page.goto(base);
  await page.getByRole('button',{name:'Музеи',exact:true}).click();
  await page.getByRole('combobox').selectOption('descending');
  await page.locator('.route-card').first().getByRole('button').click();
  await page.getByRole('link',{name:'Избранное',exact:true}).click();
  const chosen=structuredClone(release.routes[0]);
  chosen.id='now-available';
  let attempt=0;
  await page.route('**/data/routes.v1.json',req => ++attempt === 1 ? req.fulfill({status:503}) :
    req.fulfill({json:{...release,routes:[...release.routes,{...chosen,recommended:false}]}}));
  await page.goto(base+'#route/now-available/favorites');
  await byText(page,'Не удалось открыть маршрут').waitFor();
  const again=page.getByRole('button',{name:'Повторить'});
  await again.click();
  await byText(page,'Не удалось открыть маршрут').waitFor();
  await again.click();
  await page.getByRole('heading',{name:chosen.title,level:1}).waitFor();
  await page.getByRole('link',{name:'Вернуться в избранное'}).click();
  await page.getByRole('heading',{name:'Избранное',level:1}).waitFor();
  await page.getByRole('link',{name:'Каталог',exact:true}).click();
  await page.locator('.route-card:visible').first().waitFor();
  assert.equal(await page.getByRole('combobox').inputValue(),'descending');
  assert.equal(await page.getByRole('button',{name:'Музеи',exact:true}).getAttribute('aria-pressed'),'true');
}
async function persistence(channel) {
  const profile=await mkdtemp(join(tmpdir(),'ekb-test-'));
  async function visit(run) {
    const context=await chromium.launchPersistentContext(profile,{channel,headless:true});
    try {
      const page=context.pages()[0];
      await page.goto(base);
      await page.locator('.route-card').first().waitFor();
      await run(page);
    } finally {await context.close();}
  }
  for(let i=0;i<5;i++){
    await visit(async page=>{
      const save=page.locator('.route-card').first().getByRole('button');
      assert.equal(await save.getAttribute('aria-pressed'),'false');
      await save.click(); await page.reload(); await save.waitFor();
      assert.equal(await save.getAttribute('aria-pressed'),'true');
    });
    await visit(async page=>{
      const save=page.locator('.route-card').first().getByRole('button');
      assert.equal(await save.getAttribute('aria-pressed'),'true'); await save.click();
    });
  }
  await visit(async page=>assert.equal(await page.locator('.route-card').first().getByRole('button').getAttribute('aria-pressed'),'false'));
}
try {
  for(const channel of (process.argv[2]||'chrome,msedge').split(',')){
    const browser=await chromium.launch({channel});
    try {
      for(const check of [lateStorageFailure,loadingAndReturn,recover]){
        const page=await browser.newPage();
        page.setDefaultTimeout(2500);
        try {await check(page); console.log('PASS',channel,check.name);}
        catch(error){console.error('FAIL',channel,check.name,error.message);process.exitCode=1;}
        finally {await page.context().close();}
      }
    } finally {await browser.close();}
    if (!process.argv.includes('--short')) {await persistence(channel);console.log('PASS',channel,'5 persistent browser cycles');}
  }
} finally {await server.close();}

