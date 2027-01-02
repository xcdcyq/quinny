import assert from 'node:assert/strict';

export async function verifySea(browser,base) {
  const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true,colorScheme:'light'});
  page.setDefaultTimeout(6000);
  await page.clock.setFixedTime(new Date(2026,3,8,6));
  await page.goto(base);
  if (!await page.locator('[data-sea]').count()) {
    await page.close();
    assert(!base.endsWith('/archive/'),'Archive must include the animated lighthouse');
    return;
  }
  const scene=page.locator('[data-sea]');
  const canvas=scene.locator('.effects');
  const toggle=scene.locator('.motion');
  const fingerprint=()=>canvas.evaluate(source=>{
    const sample=document.createElement('canvas');
    sample.width=140;sample.height=50;
    const ctx=sample.getContext('2d');
    const backdrop=source.parentNode.querySelector('.landscape');
    if(!backdrop.hidden)ctx.drawImage(backdrop,0,0,140,50);
    ctx.drawImage(source,0,0,140,50);
    return sample.toDataURL();
  });
  const checkRay=async(x,y)=>{
    await page.waitForFunction(({x,y})=>{
      const canvas=document.querySelector('[data-sea] .effects');
      const ctx=canvas.getContext('2d');
      // Measure the light along the ray to a viewport point, even outside the picture.
      const rect=canvas.getBoundingClientRect();
      const dx=(x-rect.left)*887/rect.width-639;
      const dy=(y-rect.top)*443.5/rect.height-77;
      const scale=Math.min(.45,68/Math.hypot(dx,dy));
      const u=(639+dx*scale)*canvas.width/887;
      const v=(77+dy*scale)*canvas.height/443.5;
      const [r,g,b,a]=ctx.getImageData(u,v,1,1).data;
      return a>50 && r>220 && g>170 && b<190;
    },{x,y});
  };
  const aim=async(x,y,touch=false)=>{
    if(touch) await page.touchscreen.tap(x,y);
    else await page.mouse.move(x,y);
    await checkRay(x,y);
  };
  await page.waitForSelector('[data-sea][data-drawn]');
  assert.equal(await scene.getAttribute('data-season'),'spring');
  assert.equal(await scene.getAttribute('data-phase'),'dawn');
  const start=await fingerprint();
  await page.waitForTimeout(330);
  assert.notEqual(await fingerprint(),start,'Automatic sea motion');
  // The first move starts below the hero. Never hover the tower first.
  await aim(1190,740);
  await aim(1140,24);
  await aim(122,257);
  await aim(710,743);
  await page.waitForTimeout(3050);
  await checkRay(710,743);
  await page.evaluate(()=>window.scrollTo(0,107));
  await checkRay(710,743);
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.click('[data-theme-toggle]:visible');
  await page.waitForSelector('[data-sea] .evening');
  await page.locator('[data-sea] .evening').evaluate(img=>img.decode());
  await aim(1113,715);
  await toggle.click();
  assert.equal(await scene.getAttribute('data-mode'),'sweep');
  const still=await fingerprint();
  await page.mouse.move(600,260);
  await page.waitForTimeout(290);
  assert.notEqual(await fingerprint(),still,'Automatic sweep keeps moving');
  await canvas.evaluate(el=>{
    el.dispatchEvent(new Event('contextlost'));
    el.getContext('2d').clearRect(0,0,el.width,el.height);
  });
  assert(!(await scene.evaluate(el=>el.hasAttribute('data-drawn'))),'Print fallback during reset');
  await canvas.evaluate(el=>el.dispatchEvent(new Event('contextrestored')));
  await page.waitForSelector('[data-drawn]');
  await page.reload();
  await page.waitForSelector('[data-mode="sweep"][data-drawn]');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('[data-mode="follow"]');
  await page.setViewportSize({width:390,height:844});
  const mobile=await canvas.boundingBox();
  await aim(85,Math.round(mobile.y+mobile.height*.77),true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForSelector('[data-reduced]');
  const reduced=await fingerprint();
  await page.waitForTimeout(240);
  assert.equal(await fingerprint(),reduced,'Reduced motion');
  await scene.locator('.climate').click();
  const panel=scene.locator('.climate-panel');
  const samples=new Set();
  for(const season of ['spring','summer','autumn','winter']){
    await panel.locator('[data-season-choice="'+season+'"]').click();
    for(const phase of ['day','dawn','dusk','night']){
      await panel.locator('[data-phase-choice="'+phase+'"]').click();
      assert.equal(await scene.getAttribute('data-season'),season);
      assert.equal(await scene.getAttribute('data-phase'),phase);
      samples.add(await fingerprint());
    }
  }
  assert.equal(samples.size,16);
  await page.reload();
  await page.waitForSelector('[data-season="winter"][data-phase="night"][data-drawn]');
  await scene.locator('.climate').click();
  await panel.locator('[data-reset]').click();
  assert.equal(await scene.getAttribute('data-phase'),'dawn');
  await page.keyboard.press('Escape');
  await page.clock.setFixedTime(new Date(2026,8,20,18));
  await page.evaluate(()=>window.dispatchEvent(new Event('pageshow')));
  assert.equal(await scene.getAttribute('data-season'),'autumn');
  assert.equal(await scene.getAttribute('data-phase'),'dusk');
  await page.close();
  const fallback=await browser.newPage({javaScriptEnabled:false});
  await fallback.goto(base);
  assert(await fallback.locator('[data-sea] img:visible').evaluate(img=>img.naturalWidth>0));
  assert(await fallback.locator('.motion').isHidden());
  await fallback.close();
  console.log(new URL(base).pathname,'Sea, page-wide tracking, scroll, night, sweep, keyboard, touch, reduced motion and static fallback OK');
}
