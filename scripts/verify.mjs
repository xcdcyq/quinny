import { chromium } from 'playwright-core';
import { readdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, sep } from 'node:path';
import assert from 'node:assert/strict';
import { verifyArchive } from './verify-archive.mjs';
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
        assert(await page.locator('.columns .copy p').evaluateAll(nodes=>nodes.every(p=>
          p.offsetHeight<=Math.ceil(3*parseFloat(getComputedStyle(p).lineHeight))+1)),'Recent summaries at '+width);
      }
    }
  }
  console.log(pages.length+' pages x '+widths.length+' widths, local links, anchors & images OK');
  await verifySea(browser,base);
  await verifySea(browser,base+'archive/');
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
  await page.waitForSelector('#read-index');
  await page.click('#read-index');
  await page.locator('#read-outline a').filter({hasText:'5.3.1 Continuity Equation'}).click();
  await page.waitForSelector('#read-outline:not([open])',{state:'attached'});
  await page.waitForFunction(()=>document.querySelector('aside [aria-current]')?.textContent.includes('5.3.1'));
  const savedY=await page.evaluate(()=>scrollY);
  assert(savedY>1200);
  await page.waitForTimeout(480);
  await go('');
  assert.match(await page.innerText('#continue-link'),/Water Wave/);
  await page.click('#continue-link');
  await page.waitForFunction(y=>Math.abs(scrollY-y)<150,savedY);
  await page.setViewportSize({width:1440,height:900});
  await page.waitForSelector('aside nav [aria-current]');
  await page.keyboard.press('/');
  await page.fill('#search input','Water 不可压缩流体');
  await page.waitForSelector('#results a mark');
  assert((await page.locator('#results a').first().getAttribute('href')).endsWith('water-wave-mechanics/'));
  assert((await page.locator('#results a span').first().textContent()).includes('不可压缩流体'));
  assert(!(await page.locator('#results a span').first().textContent()).includes('\\frac'));
  await page.click('#search button[data-group="research"]');
  assert.equal(await page.locator('#results a[href$="water-wave-mechanics/"]').count(),0);
  await page.click('#search button[data-group="blog"]');
  await page.focus('#search input');
  await page.keyboard.press('ArrowDown');
  await page.waitForSelector('#results a[data-active]');
  await page.keyboard.press('Enter');
  await page.waitForSelector('#resume-article');
  await page.setViewportSize({width:320,height:844});
  console.log('Deep TOC, current section, resume link, search filters, highlighting and keyboard OK');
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
  await go('blog/frames/');
  const snow=await page.locator('.prose img').first().getAttribute('src');
  await go('photography/');
  const pictures=page.locator('.gallery figure');
  const snowPhoto=pictures.filter({has:page.locator('img[src="'+snow+'"]')});
  assert.equal(await snowPhoto.count(),1);
  assert.equal(await snowPhoto.locator('a').getAttribute('href'),prefix+'blog/frames/');
  assert(!(await page.textContent('.gallery')).includes('示例'));
  assert(!await page.locator('.gallery a[href$="/blog/trip-tokyo1/"]').count());
  await page.locator('.gallery button').first().click();
  const total=await pictures.count();
  assert(await page.isVisible('#viewer'));
  await page.keyboard.press('ArrowRight');
  if(total>1)assert((await page.locator('#viewer span').textContent()).startsWith('2 /'));
  else{
    assert.equal(await page.locator('#viewer img').evaluate(img=>img.src),new URL(snow,base).href);
    assert(await page.isHidden('#viewer button[aria-label="下一张"]'));
  }
  await page.keyboard.press('Escape');
  assert(!(await page.locator('#viewer').isVisible()));
  await snowPhoto.locator('a').click();
  await page.waitForURL('**/blog/frames/');
  console.log('Reader, photo journal, sample suppression, post link and photo viewer OK');
  await verifyArchive(page,base);
  await go('bookshelf/');
  assert.equal(await page.locator('.book-info:visible .linked-notes a').count(),5);
  await page.click('[data-state="读过"]');
  assert.equal(await page.locator('.book:visible').count(),2);
  await page.click('[data-state=""]');
  await page.fill('#find-book','偏微分');
  await page.click('[data-book-id="pde"]');
  assert.equal(await page.locator('.book-info:visible h2').textContent(),'偏微分方程导论');
  await page.fill('#find-book','无此书籍');
  assert(await page.isVisible('#no-books'));
  await go('travel/');
  await page.waitForSelector('[data-pin="tokyo"]');
  assert.equal(await page.evaluate(()=>scrollY),0);
  await page.waitForFunction(()=>document.querySelector('[data-land]').getBBox().width>30000);
  await page.click('[data-visit-year="2026"]');
  assert(await page.isHidden('[data-stop="tokyo"]'));
  await page.click('[data-stop="wuyi"]');
  assert.match(await page.textContent('.postcards article:visible .coordinates'),/27.6556.+117.9484/);
  await page.click('[data-stop="vancouver"]');
  assert(await page.isVisible('[data-pin="vancouver"]'));
  await page.click('[data-zoom="fit"]');
  assert(await page.isVisible('[data-pin="wuyi"]'));
  await page.click('[data-visit-year="2025"]');
  await page.click('[data-pin="tokyo"]');
  assert((await page.getAttribute('.postcards article:visible a','href')).endsWith('/blog/trip-tokyo1/'));
  await page.click('#add-stop');
  await page.click('.map-surface',{position:{x:150,y:160}});
  assert.match(await page.getAttribute('#continue-place','href'),/admin\/#new-place=-?[\d.]+,-?[\d.]+$/);
  await page.click('#add-stop');
  assert(await page.isVisible('[data-pin="tokyo"]'));
  await go('travel/');
  await page.click('[data-search]');
  await page.fill('#search input','武夷山');
  await page.click('#search [data-group="travel"]');
  await page.click('#results a[href$="#place-wuyi"]');
  await page.waitForSelector('[data-place="wuyi"]:visible');
  assert(!await page.isVisible('#search'));
  await page.click('[data-place="wuyi"] .linked-notes a');
  await page.waitForSelector('.destinations a[href$="#place-wuyi"]');
  console.log('Book search, reading states, base map, year filters, links and coordinate handoff OK');
  await go('archive/2026/');
  assert(await page.isVisible('#reading .annual-books a[href$="#book-water-wave-mechanics"]'));
  assert(await page.isVisible('#places a[href$="#place-vancouver"]'));
  assert(!await page.isVisible('#places a[href$="#place-quzhou"]'));
  assert(await page.isVisible('#pictures img'));
  assert.equal(await page.locator('#pictures img[src="'+snow+'"]').count(),1);
  await page.click('.twelve a[href="#month-11"]');
  assert(await page.isVisible('#month-11'));
  await go('bookshelf/');
  assert.match(await page.textContent('#book-water-wave-mechanics'),/第 8 章/);
  const longLink=await page.locator('#book-water-wave-mechanics .long-toc a').filter({hasText:'Long Waves'}).first().getAttribute('href');
  await page.goto(new URL(longLink,base).href);
  assert(await page.evaluate(()=>!!document.getElementById(decodeURIComponent(location.hash.slice(1)))));
  await go('bookshelf/');
  await page.click('#book-water-wave-mechanics a[href$="/reading-2026-11-04/"]');
  await page.waitForSelector('.note-connections a[href$="/reading-2026-11-03/"]');
  await page.clock.setFixedTime(new Date(2028,6,28,12));
  await go('');
  await page.waitForSelector('#today-memory');
  assert.match(await page.textContent('#today-memory time'),/2 年前的今天/);
  assert.match(await page.getAttribute('#today-memory a','href'),/reading-2026-07-28/);
  await page.clock.setFixedTime(new Date(2028,6,29,12));
  await go('');
  assert.match(await page.textContent('#today-memory time'),/往年这几天/);
  await page.clock.setFixedTime(new Date(2010,6,28,12));
  await go('');
  assert(await page.isHidden('#today-memory'));
  console.log('Annual review, correct visit years, chapter navigation, exact/nearby/empty anniversaries OK');
  assert.deepEqual([...new Set(errors)],[]);
} finally {
  await browser.close();
  server.close();
}
