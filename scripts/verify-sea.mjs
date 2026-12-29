import assert from 'node:assert/strict';

export async function verifySea(browser,base) {
  const page=await browser.newPage({viewport:{width:1280,height:850},hasTouch:true,colorScheme:'light'});
  page.setDefaultTimeout(6000);
  await page.goto(base);
  if (!await page.locator('[data-sea]').count()) {
    await page.close();
    return;
  }
  const scene=page.locator('[data-sea]');
  const canvas=scene.locator('canvas');
  const toggle=scene.locator('.motion');
  const fingerprint=()=>canvas.evaluate(source=>{
    const sample=document.createElement('canvas');
    sample.width=140;sample.height=50;
    sample.getContext('2d').drawImage(source,0,0,140,50);
    return sample.toDataURL();
  });
  const aim=async(x,y,touch=false)=>{
    const rect=await canvas.boundingBox();
    const left=rect.x+rect.width*x/1086;
    const top=rect.y+rect.height*y/362;
    if(touch) await page.touchscreen.tap(left,top);
    else await page.mouse.move(left,top);
    await page.waitForFunction(({x,y})=>{
      const canvas=document.querySelector('[data-sea] canvas');
      const ctx=canvas.getContext('2d');
      // Measure the warm light on the ray from the lantern to the pointer.
      const u=(830.5+(x-830.5)*.43)*canvas.width/1086;
      const v=(40.5+(y-40.5)*.43)*canvas.height/362;
      const [r,g,b,a]=ctx.getImageData(u,v,1,1).data;
      return a>46 && r>220 && g>130 && b<170;
    },{x,y});
  };
  await page.waitForSelector('[data-sea][data-drawn]');
  const start=await fingerprint();
  await page.waitForTimeout(330);
  assert.notEqual(await fingerprint(),start,'Automatic sea motion');
  await aim(600,105);
  await aim(973,127);
  await toggle.click();
  assert(await scene.evaluate(el=>el.hasAttribute('data-paused')));
  const still=await fingerprint();
  await page.mouse.move(600,260);
  await page.waitForTimeout(290);
  assert.equal(await fingerprint(),still,'Pause freezes the scene');
  await canvas.evaluate(el=>{
    el.dispatchEvent(new Event('contextlost'));
    el.getContext('2d').clearRect(0,0,el.width,el.height);
  });
  assert(!(await scene.evaluate(el=>el.hasAttribute('data-drawn'))),'Print fallback during reset');
  await canvas.evaluate(el=>el.dispatchEvent(new Event('contextrestored')));
  assert.equal(await fingerprint(),still,'Redraw paused scene after context restoration');
  await page.reload();
  await page.waitForSelector('[data-paused][data-drawn]');
  await toggle.focus();
  await page.keyboard.press('Enter');
  await page.setViewportSize({width:390,height:844});
  await aim(535,105,true);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.waitForSelector('[data-paused]');
  const reduced=await fingerprint();
  await page.waitForTimeout(240);
  assert.equal(await fingerprint(),reduced,'Reduced motion');
  await page.close();
  const fallback=await browser.newPage({javaScriptEnabled:false});
  await fallback.goto(base);
  assert(await fallback.locator('[data-sea] img').evaluate(img=>img.naturalWidth>0));
  assert(await fallback.locator('.motion').isHidden());
  await fallback.close();
  console.log('Sea motion, beam tracking, pause, keyboard, touch, reduced motion and static fallback OK');
}
