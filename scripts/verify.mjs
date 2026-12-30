import { chromium } from 'playwright-core';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, sep } from 'node:path';
import assert from 'node:assert/strict';
import { verifySea } from './verify-sea.mjs';

const files = (await readdir('dist', {recursive:true})).map(file => file.split(sep).join('/'));
const pages = files.filter(file => file.endsWith('index.html')).map(file => file.slice(0,-10));
const prefix = (process.env.SITE_BASE || '/').replace(/\/?$/, '/');
const mime = {
  '.css':'text/css', '.html':'text/html;charset=utf-8', '.js':'text/javascript', '.mjs':'text/javascript', '.pdf':'application/pdf', '.wasm':'application/wasm',
  '.webp':'image/webp', '.svg':'image/svg+xml', '.woff2':'font/woff2', '.json':'application/json',
};
const server = createServer(async (req,res) => {
  const path = decodeURI(new URL(req.url,'http://localhost').pathname);
  const file = path.slice(prefix.length) + (path.endsWith('/') ? 'index.html' : '');
  if (!path.startsWith(prefix) || !files.includes(file) || !extname(file)) {
    res.writeHead(404).end(); return;
  }
  res.setHeader('Content-Type',mime[extname(file)] || 'application/octet-stream');
  res.end(await readFile('dist/' + file));
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const base = 'http://127.0.0.1:' + server.address().port + prefix;
const browser = await chromium.launch({channel:process.env.BROWSER_CHANNEL || 'chrome'});
const errors=[];
try {
  const page=await browser.newPage({colorScheme:'light'});
  page.setDefaultTimeout(6000);
  page.on('console',message=>{
    if(/failed to initialize|Unable to decode image|Ensure that the .* API parameter is provided|Dependent image isn't ready/i.test(message.text()))errors.push(message.text());
  });
  page.on('pageerror', e=>errors.push(e.message));
  page.on('response', r=>{ if (r.status()>=400) errors.push(r.url()+' '+r.status()); });
  const go = async path => {
    const response=await page.goto(base+path);
    assert.equal(response.status(),200,path);
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.images].filter(i=>i.src).map(async i => { i.loading='eager'; await i.decode(); }));
    });
  };
  const widths=[1440,1024,768,390,320];
  for (const slug of pages) {
    await go(slug);
    const links=await page.locator('a[href]').evaluateAll(links=>links.map(a=>a.href));
    for(const link of links) {
      const url=new URL(link);
      if (url.origin!==new URL(base).origin) continue;
      const target=url.pathname.slice(prefix.length);
      assert(url.pathname.startsWith(prefix)&&(pages.includes(target)||files.includes(target)),slug+' -> '+link);
      if (url.hash && url.pathname===new URL(page.url()).pathname) {
        assert(await page.evaluate(id=>!!document.getElementById(id),decodeURIComponent(url.hash.slice(1))),link);
      }
    }
    for (const width of widths) {
      await page.setViewportSize({width,height:width<700 ? 844 : 900});
      const overflow=await page.evaluate(async ()=>{
        await document.fonts.ready;
        return document.documentElement.scrollWidth - innerWidth;
      });
      assert(overflow<=1,slug+' overflows by '+overflow+'px at '+width);
      if(slug==='blog/water-wave-mechanics/'){
        const metrics=await page.evaluate(()=>{
          const boxes=[...document.querySelectorAll('.prose .fbox')];
          const tags=[...document.querySelectorAll('.prose .katex-display .katex-html > .tag')];
          return {
            boxes:boxes.filter(e=>e.offsetWidth>40&&parseFloat(getComputedStyle(e).borderWidth)>0).length,
            overlapping:tags.filter(t=>t.previousElementSibling?.getBoundingClientRect().right>t.getBoundingClientRect().left+1).length,
            errors:document.querySelectorAll('.prose .katex-error').length
          };
        });
        assert.deepEqual(metrics,{boxes:9,overlapping:0,errors:0},'Water Wave formulas at '+width+'px '+JSON.stringify(metrics));
      }
      if (!slug) {
        const valid=await page.evaluate(()=>{
          const portrait=document.querySelector('.author .portrait');
          const name=document.querySelector('.author h1');
          const image=portrait.getBoundingClientRect();
          const intro=document.querySelector('.author .bio p').getBoundingClientRect();
          const title=name.getBoundingClientRect();
          return portrait.naturalWidth>0 && getComputedStyle(portrait).borderRadius==='50%'
            && image.width>0 && Math.abs(image.width-image.height)<1
            && image.right<=title.left && image.right<=intro.left && title.bottom<=intro.top
            && parseFloat(getComputedStyle(name).fontSize)<=52;
        });
        assert(valid,'Home avatar, title and intro at '+width);
      }
    }
  }
  console.log(pages.length+' pages x '+widths.length+' widths, local links, anchors & images OK');
  await verifySea(browser,base);
  await go('');
  await page.click('.menu-mobile');
  await page.click('#navigation a[href$="blog/"]');
  const category='读书笔记';
  const expected=await page.locator('article[data-category="'+category+'"]').count();
  assert(expected>0);
  await page.getByRole('button',{name:category,exact:true}).click();
  assert.equal(await page.locator('article:visible').count(),expected);
  await page.selectOption('select','Water Wave Mechanics');
  assert.equal(await page.locator('article:visible a[href$="/blog/water-wave-mechanics/"]').count(),1);
  await page.click('[data-theme-toggle]');
  await page.reload();
  assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
  await page.click('[data-search]');
  await page.fill('input[type="search"]','不可压缩流体的质量守恒方程');
  await page.click('#results a[href$="/blog/water-wave-mechanics/"]');
  assert(page.url().endsWith('/blog/water-wave-mechanics/'));
  await page.click('details summary');
  await page.click('details a');
  assert(page.url().includes('#'));
  await go('research/');
  assert.equal(await page.locator('#papers h2').textContent(),'论文');
  const papers=await page.locator('#papers a[href$="#pdf"]').evaluateAll(links=>links.map(a=>a.href));
  for(const href of papers){
    await page.goto(href);
    const reader=page.locator('#pdf');
    if(!(await reader.locator('a').getAttribute('href')).startsWith(prefix))continue;
    await reader.scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>document.querySelector('#pdf [data-count]').textContent.startsWith('1 / '),null,{timeout:20000});
  }
  console.log('Mobile menu, filters, theme persistence, body search, TOC, KaTeX and local paper readers OK');
  await go('literature/letter/');
  await page.click('#larger');
  await page.click('#paper');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'light');
  await page.click('#paper');
  assert.equal(await page.locator('html').getAttribute('data-theme'),'sepia');
  assert.equal(await page.locator('#immersive svg:visible').count(),1);
  await page.click('#immersive');
  assert.equal(await page.locator('#immersive svg:visible').count(),1);
  assert(!(await page.locator('.mast').isVisible()));
  await page.keyboard.press('Escape');
  assert(await page.locator('.mast').isVisible());
  await page.evaluate(()=>scrollTo(0,600));
  await page.waitForFunction(()=>Number(localStorage.getItem('position.letter'))>0);
  await go('literature/');
  await page.click('.resume');
  await page.waitForFunction(()=>scrollY>400);
  assert.equal(await page.locator('article').evaluate(a=>getComputedStyle(a).fontSize),'19px');
  await page.click('[rel="next"]');
  assert(page.url().endsWith('crossing/'));
  await page.click('[rel="prev"]');
  assert(page.url().endsWith('letter/'));
  await go('photography/');
  await page.locator('.gallery button').first().click();
  await page.keyboard.press('ArrowRight');
  assert((await page.locator('#viewer span').textContent()).startsWith('2 /'));
  await page.keyboard.press('Escape');
  assert(!(await page.locator('#viewer').isVisible()));
  console.log('Reader font, paper, immersive mode, resume, chapters & photo viewer OK');
  assert.deepEqual([...new Set(errors)],[]);
} finally {
  await browser.close();
  server.close();
}
