import assert from 'node:assert/strict';

export async function verifyArchive(page,base,screen=async()=>{}){
  const entries=page.locator('.archive-entries article:visible');
  const count=()=>entries.count();
  const desktop=async(width=1366)=>page.setViewportSize({width,height:940});
  const deskFilter=(key,value)=>page.locator('[data-filter-key="'+key+'"] button[data-value="'+value+'"]');
  await desktop();
  await page.goto(base+'archive/');
  await page.waitForSelector('.calendar');
  await page.evaluate(()=>document.fonts.ready);
  const personal=await page.locator('.archive-entries [data-sample=false]').count();
  const examples=await page.locator('.archive-entries [data-sample=true]').count();
  assert.equal(await count(),personal);
  assert.equal(await page.locator('article[data-sample=true]:visible').count(),0);
  await screen('desktop');
  await deskFilter('topic','海岸与波浪').click();
  const sections=await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.section));
  assert(sections.includes('blog')&&sections.includes('research'));
  await page.click('#archive-reset');
  const topic='Water Wave Mechanics';
  const expected=await entries.evaluateAll((nodes,name)=>nodes.filter(e=>JSON.parse(e.dataset.topics).includes(name)).length,topic);
  assert(expected>=2);
  await deskFilter('topic',topic).click();
  assert.equal(await count(),expected);
  await deskFilter('year','2026').click();
  await page.click('.calendar:visible [data-month="12"]');
  const subset=await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.day));
  assert(subset.length&&subset.every(date=>date.startsWith('2026-12')));
  await page.click('#archive-brief');
  assert.equal(await page.locator('.archive-details:visible').count(),subset.length);
  await page.reload();
  await page.waitForSelector('.archive-details:visible');
  assert.equal(await count(),subset.length);
  assert.equal(new URL(page.url()).searchParams.get('topic'),topic);
  await screen('topic');
  await page.click('#archive-reset');
  assert.equal(await count(),personal);
  await page.goBack();
  await page.waitForSelector('[data-month="12"][aria-pressed=true]');
  assert.equal(await count(),subset.length);
  await page.click('#archive-reset');
  await page.click('#archive-order');
  const dates=await entries.evaluateAll(nodes=>nodes.map(n=>n.dataset.day));
  assert.deepEqual(dates,dates.slice().sort());
  if(examples){
    await page.check('#archive-samples');
    assert.equal(await count(),personal+examples);
    assert.equal(await page.locator('article[data-sample=true]:visible h3 small').count(),examples);
    await page.uncheck('#archive-samples');
  }
  await page.goto(base+'archive/');
  await page.waitForSelector('.calendar');
  for(const width of [1100,1024,920,901,900,800,768,600,430,390,360,320]){
    await desktop(width);
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
    assert(overflow<=1,'Archive overflows at '+width);
    assert(await page.locator('.brand').evaluate(b=>b.scrollWidth<=b.clientWidth+1),'Brand clipped '+width);
  }
  await page.setViewportSize({width:390,height:844});
  await page.evaluate(()=>scrollTo(0,0));
  await screen('phone');
  await page.selectOption('[data-filter-key=year] select','2025');
  assert(await entries.evaluateAll(nodes=>nodes.every(n=>n.dataset.day.startsWith('2025'))));
  await page.selectOption('[data-filter-key=year] select','');
  await page.selectOption('[data-filter-key=topic] select',topic);
  assert.equal(await count(),expected);
  await page.click('[data-theme-toggle]');
  await page.click('#archive-brief');
  await page.evaluate(()=>scrollTo(0,0));
  await screen('night');
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await page.click('[data-theme-toggle]');
  await page.click('.archive-copy a[href$="/blog/water-wave-mechanics/"]');
  await page.waitForSelector('.sheet .prose');
  console.log('Archive verified across '+personal+' personal entries, '+examples+' samples, years, topics, months, summaries, shared links and mobile navigation');
}
