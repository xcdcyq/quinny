import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
const base='https://xcdcyq.github.io/quinny/';
const contents={
  'src/profile.json':await readFile('src/profile.json','utf8'),
  'src/content/blog/tide-line.md':await readFile('src/content/blog/tide-line.md','utf8'),
};
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html;charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp'};
const results=[];
let owner=false;
let revision='before';
let committed=0;
const encoded=[];
const writes=[];
const errors=[];
const marker='github_pat_'+'simulated-only';

async function mockApi(url,req,route){
  const relative=url.pathname.replace('/repos/xcdcyq/quinny','');
  const body=req.postDataJSON();
  const headers={'access-control-allow-origin':new URL(base).origin,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, PATCH, OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  assert.equal(req.headers().authorization,'Bearer '+marker);
  const reply=json=>route.fulfill({headers,json});
  if(req.method()==='GET'){
    if(relative==='/user')return reply({id:owner?165023332:1,login:owner?'xcdcyq':'visitor'});
    if(relative==='')return reply({full_name:'xcdcyq/quinny',owner:{id:165023332},permissions:{push:true},default_branch:'main'});
    if(relative==='/git/ref/heads/main')return reply({object:{sha:revision}});
    if(relative==='/git/commits/'+revision)return reply({tree:{sha:'current'}});
    if(relative==='/git/trees/current')return reply({tree:Object.keys(contents).map((path,i)=>({path,type:'blob',sha:'item'+i}))});
    if(relative.startsWith('/git/blobs/item')){
      const key=Number(relative.split('item')[1]);
      return reply({encoding:'base64',content:Buffer.from(Object.values(contents)[key]).toString('base64')});
    }
  }
  if(req.method()==='POST'){
    if(relative==='/git/blobs'){encoded.push(body);return reply({sha:'blob'+encoded.length})}
    if(relative==='/git/trees'){
      assert(body.base_tree);
      writes.push(body.tree);
      return reply({sha:'tree'+writes.length});
    }
    if(relative==='/git/commits'){
      assert.deepEqual(body.parents,[revision]);
      return reply({sha:'update'+writes.length});
    }
  }
  if(req.method()==='PATCH'&&relative==='/git/refs/heads/main'){
    assert.equal(body.force,false);
    revision=body.sha;
    committed++;
    return reply({});
  }
  throw Error('Unexpected request '+relative);
}
try {
  const page=await browser.newPage({viewport:{width:1440,height:940},serviceWorkers:'block'});
  page.setDefaultTimeout(9000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request();
    const url=new URL(req.url());
    try {
      if(url.origin==='https://api.github.com')return await mockApi(url,req,route);
      assert(req.url().startsWith(base));
      assert(!req.headers().authorization);
      const file=url.pathname.slice('/quinny/'.length)+(url.pathname.endsWith('/')?'index.html':'');
      const bytes=await readFile('dist/'+file);
      return await route.fulfill({body:bytes,contentType:types[extname(file)]});
    } catch(e){ errors.push(String(e));await route.abort() }
  });
  async function screen(id){
    for(const width of [320,390,768,1440]){
      await page.setViewportSize({width,height:width<700?845:940});
      await page.evaluate(()=>document.fonts.ready);
      const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert(overflow<=1,id+' overflow at '+width);
    }
    results.push(id);
  }
  const login=async()=>{
    await page.fill('#credential',marker);
    await page.click('#sign');
  };
  await page.goto(base+'admin/');
  await screen('login');
  await login();
  await page.waitForSelector('#status[data-error="true"]');
  assert(await page.locator('#desk').isHidden());
  assert.equal(await page.inputValue('#credential'),'');
  owner=true;
  await login();
  await page.waitForSelector('#desk');
  assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
  await screen('appearance');
  await page.click('[data-cover="coast"]');
  await page.waitForSelector('#mini [data-sea][data-drawn]');
  await page.click('[data-cover="plain"]');
  assert(await page.locator('#mini [data-sea]').isHidden());
  await page.click('#reset-cover');
  assert(await page.locator('#mini [data-sea]').isVisible());
  await page.fill('#name','仅供模拟');
  await page.fill('#nickname','');
  assert.equal(await page.textContent('#mini-name'),'仅供模拟');
  await page.fill('#nickname','小舟');
  assert.equal(await page.textContent('#mini-name'),'小舟');
  assert.equal(await page.textContent('#mini-brand'),'仅供模拟');
  await page.setInputFiles('#avatar-file','src/assets/shore.png');
  await page.waitForFunction(()=>document.querySelector('#mini-avatar').src.startsWith('data:image/webp'));
  assert.equal(await page.getAttribute('#avatar','src'),await page.getAttribute('#mini-avatar','src'));
  assert.match(await page.getAttribute('#mini-logo','src'),/wave\.svg$/);
  await page.click('#reset-avatar');
  assert.equal(await page.getAttribute('#mini-avatar','src'),await page.getAttribute('#avatar','data-default'));
  await page.setInputFiles('#avatar-file','src/assets/lake.png');
  await page.waitForFunction(()=>document.querySelector('#avatar').src.startsWith('data:image/webp'));
  await page.setInputFiles('#cover-file','src/assets/shore.png');
  await page.waitForFunction(()=>document.querySelector('#mini-image').src.startsWith('data:image/webp'));
  assert(await page.locator('#mini [data-sea]').isHidden());
  const save=async form=>{
    await page.locator('#'+form+' .save').first().click();
    await page.click('#accept');
    await page.waitForFunction(()=>document.querySelector('#status')?.dataset.error==='true'||document.querySelector('#status')?.textContent.includes('已提交'));
    console.log(await page.locator('#status').textContent());
  };
  await save('profile');
  assert.equal(committed,1);
  assert.deepEqual(writes[0].map(x=>x.path).sort(),['public/media/avatar.webp','public/media/cover.webp','src/profile.json']);
  assert.equal(JSON.parse(encoded[2].content).name,'仅供模拟');
  assert.equal(JSON.parse(encoded[2].content).nickname,'小舟');
  await page.click('#writing');
  await screen('library');
  await page.click('[data-key="blog/tide-line"]');
  await page.waitForSelector('#editor');
  await screen('editor');
  await page.fill('#title','修改后的随笔');
  await page.fill('#body','## 你好\n\n网页编辑演示');
  await page.click('button[data-format="strong"]');
  assert((await page.inputValue('#body')).includes('**重点**'));
  await save('editor');
  assert.equal(committed,2);
  assert.equal(writes[1][0].path,'src/content/blog/tide-line.md');
  assert(encoded[3].content.includes('修改后的随笔'));
  await page.click('#create');
  await page.fill('#title','新建');
  await page.fill('#description','仅供测试');
  await page.fill('#body','测试');
  await page.fill('#slug','tide-line');
  await page.locator('#editor .save').first().click();
  assert((await page.locator('#status').textContent()).includes('已存在'));
  await page.fill('#slug','another');
  revision='concurrent-change';
  await save('editor');
  assert((await page.locator('#status').textContent()).includes('别处更新'));
  assert.equal(committed,2);
  assert(!JSON.stringify(encoded).includes(marker));
  await page.click('#logout');
  await page.click('#accept');
  await page.waitForSelector('#gate');
  assert(await page.locator('#desk').isHidden());
  assert.deepEqual(errors,[]);
  console.log(results.join(', ')+': four widths, owner check, atomic media, Markdown edit, duplicate prevention, conflict and logout passed with mocked GitHub.');
}finally{if(errors.length) console.error(errors);await browser.close()}
