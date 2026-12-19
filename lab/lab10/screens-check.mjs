import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { readFile } from 'node:fs/promises';
import { preview } from 'vite';
const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_CORE_MODULE).href);
const server = await preview({ preview:{host:'127.0.0.1',port:0},logLevel:'error' });
const base='http://127.0.0.1:'+server.httpServer.address().port+'/';
const release=JSON.parse(await readFile('public/data/routes.v1.json','utf8'));
async function priceFixtures(page) {
  const values=[[400,250],[0,0],[400,null],[0,null],[null,null],[400,0,0]];
  const totals=['650 ₽','Бесплатно','400 ₽','0 ₽','Общие расходы неизвестны','400 ₽'];
  const doc=structuredClone(release);
  const proof=new Map();
  for(const [i,prices] of values.entries()) {
    const id='P0'+(i+1), route=doc.routes[i];
    route.id=id;route.title='Проверка '+id;route.durationMinutes=60;route.distanceMeters=1000;route.topics=['museums'];
    route.stops=prices.map((rub,j)=>{
      const placeId=id+'-'+(j+1);
      const sourceUrl='https://fixtures.example/fixtures/prices/'+id+'/'+(j+1);
      doc.places.push({...doc.places[0],id:placeId,name:'Остановка '+placeId,address:'Тестовый адрес '+placeId});
      if(rub!==null) proof.set(sourceUrl,rub+' ₽ · 01.11.2026');
      return {...route.stops[0],placeId,description:'Синтетическая остановка для проверки расходов',
        price:rub===null?{kind:'unknown'}:{kind:'known',rub,checkedOn:'2026-11-01',sourceUrl}};
    });
  }
  await page.context().route('https://fixtures.example/**', req=>req.fulfill({contentType:'text/plain; charset=utf-8',body:proof.get(req.request().url()),status:proof.has(req.request().url())?200:404}));
  await page.route('**/data/routes.v1.json',req=>req.fulfill({json:doc}));
  for(const [i,prices] of values.entries()) {
    await page.goto(base+'#route/P0'+(i+1));
    const area=page.getByRole('region',{name:'Расходы на одного человека'});
    await area.getByText(totals[i],{exact:true}).waitFor();
    assert.equal((await area.innerText()).includes('часть цен неизвестна'),i===2||i===3);
    const rows=page.locator('article li');
    assert.equal(await rows.count(),prices.length);
    for(const [j,rub] of prices.entries()) {
      const row=rows.nth(j);
      const anchor=row.getByRole('link',{name:'Источник цены'});
      assert.equal(await anchor.count(),rub===null?0:1);
      if(rub!==null){
        const [tab]=await Promise.all([page.waitForEvent('popup'),anchor.click()]);
        await tab.waitForLoadState();
        assert.equal(await tab.locator('body').innerText(),rub+' ₽ · 01.11.2026');
        await tab.close();
      }
    }
  }
}

async function accessibility(page) {
  await page.goto(base);
  await page.locator('.route-card').first().waitFor();
  await page.locator('.save-walk').first().click();
  const id=release.routes[0].id;
  let smallest=Infinity, minimumRatio=Infinity;
  for(const [fragment,ready] of [['#catalog','.route-card'],['#route/'+id,'article ol li'],['#favorites','#walk-screen .route-card']]) {
    await page.goto(base+fragment);
    await page.locator(ready).first().waitFor();
    for(const width of [360,375,390,500,639,640,641,768,900,1024,1200,1366,1600,1920]) {
      await page.setViewportSize({width,height:width===360?800:width===390?844:width===768?1024:width===1366?768:1080});
      const result=await page.evaluate(()=>{
        const root=document.documentElement;
        const visible=node=>node.getClientRects().length>0;
        const controls=[...document.querySelectorAll('nav a,.topic,.show-all,.sort-control,.save-walk,.place-links a')].filter(visible);
        const sizes=controls.map(n=>Math.min(n.getBoundingClientRect().width,n.getBoundingClientRect().height));
        const colors=s=>s.match(/[\d.]+/g).map(Number);
        const luminance=rgb=>rgb.slice(0,3).map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4).reduce((sum,n,i)=>sum+n*[.2126,.7152,.0722][i],0);
        const ratios=[];
        for(const n of document.querySelectorAll('body *')) {
          if(!visible(n)||![...n.childNodes].some(c=>c.nodeType===3&&c.textContent.trim())) continue;
          let background=[255,255,255];
          for(let p=n;p;p=p.parentElement) {
            const rgba=colors(getComputedStyle(p).backgroundColor);
            if(rgba.length===3||rgba[3]===1){background=rgba;break;}
          }
          const a=luminance(colors(getComputedStyle(n).color)),b=luminance(background);
          ratios.push((Math.max(a,b)+.05)/(Math.min(a,b)+.05));
        }
        return {overflow:root.scrollWidth-innerWidth,min:Math.min(...sizes),contrast:Math.min(...ratios)};
      });
      assert(result.overflow<=0,fragment+' width '+width);
      minimumRatio=Math.min(minimumRatio,result.contrast);
      if(width<=390) smallest=Math.min(smallest,result.min);
    }
    await page.setViewportSize({width:1366,height:768});
    await page.evaluate(()=>document.body.style.zoom='200%');
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'CSS zoom overflow '+fragment);
    await page.evaluate(()=>document.body.style.zoom='');
  }
  assert(smallest>=44 && minimumRatio>=4.5,JSON.stringify({smallest,minimumRatio}));
  console.log('Widths 360–1920, CSS zoom 200%, min touch px',smallest,'min text contrast',minimumRatio.toFixed(2));
  // Drive the normal keyboard sequence; focus is reached by Tab, never set by the test.
  async function tabTo(selector) {
    for(let i=0;i<200;i++){
      await page.keyboard.press('Tab');
      if(await page.evaluate(s=>document.activeElement?.matches(s),selector)){
        assert(await page.evaluate(()=>getComputedStyle(document.activeElement).outlineStyle!=='none'));
        return;
      }
    }
    throw Error('Unreachable by Tab: '+selector);
  }
  await page.goto(base); await page.locator('.route-card').first().waitFor();
  await tabTo('.topic'); await page.keyboard.press('Space');
  await tabTo('select'); await page.keyboard.press('End');
  await tabTo('.show-all'); await page.keyboard.press('Enter');
  await tabTo('.route-card h3 a'); await page.keyboard.press('Enter');
  await page.locator('article').waitFor();
  await tabTo('article .save-walk'); await page.keyboard.press('Space');
  await tabTo('.place-links a'); await page.keyboard.press('Shift+Tab');
  await tabTo('nav a[href="#favorites"]'); await page.keyboard.press('Enter');
  await page.getByRole('heading',{name:'Избранное',level:1}).waitFor();
}
try{
  for(const channel of ['chrome','msedge']){
    const browser=await chromium.launch({channel});
    try{
      for(const check of [priceFixtures,accessibility]){
        const page=await browser.newPage();
        try {await check(page);console.log('PASS',channel,check.name);}
        finally {await page.context().close();}
      }
    }finally{await browser.close();}
  }
}finally{await server.close();}
