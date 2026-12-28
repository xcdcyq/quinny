import { chromium } from 'playwright-core';
import { mkdir } from 'node:fs/promises';
import { join } from 'node:path';
const url = process.env.PREVIEW_URL || 'http://127.0.0.1:4321/';
const browser = await chromium.launch({ channel:process.env.BROWSER_CHANNEL || 'chrome' });
await mkdir('review',{recursive:true});
try {
  for (const width of (process.env.WIDTHS || '1440,390').split(',').map(Number)){
    const page = await browser.newPage({ viewport: { width, height:width===390?844:980 }, deviceScaleFactor:1, colorScheme:'light' });
    page.on('pageerror', console.error);
    page.on('console', message => { if(message.type()==='error') console.error(message.text().slice(0,180)) });
    for (const path of process.argv.slice(2)) {
      const [slug,theme] = path.split(':');
      const file = slug.replaceAll('/','-') + (theme ? '-' + theme : '') + '-' + width + '.png';
      const response = await page.goto(url+(slug === 'home' ? '' : slug+'/'));
      console.log(file,response.status(),await page.title());
      await page.evaluate(async (theme) => {
        document.documentElement.dataset.theme = theme || 'light';
        await document.fonts.ready;
        await Promise.all([...document.images].filter(img => img.src).map(async img => { img.loading='eager'; await img.decode(); }));
      },theme);
      await page.screenshot({path:join('review',file),fullPage:true,animations:'disabled'});
    }
  }
} finally { await browser.close(); }
