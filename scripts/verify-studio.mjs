import {unzipSync,strFromU8} from 'fflate';
import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';

const browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'});
const base='https://xcdcyq.github.io/quinny/';
const mockEntry=category=>'---\ntitle: 模拟文章\ncategory: '+category+'\ndate: 2026-01-10\ndescription: 测试摘要\n---\n\n测试正文\n';
const contents={
  'src/content/blog/water-wave-mechanics.md':await readFile('src/content/blog/water-wave-mechanics.md','utf8'),
  'src/profile.json':await readFile('src/profile.json','utf8'),
  'src/personal.json':await readFile('src/personal.json','utf8'),
  'src/content/blog/tide-line.md':mockEntry('随笔'),
  'src/content/blog/arrival.md':mockEntry('学习笔记'),
};
const types={'.js':'text/javascript','.css':'text/css','.json':'application/json','.html':'text/html;charset=utf-8','.woff2':'font/woff2','.svg':'image/svg+xml','.webp':'image/webp'};
const results=[];
let owner=false;
let revision='a'.repeat(40);
let committed=0;
const encoded=[];
const writes=[];
const errors=[];
const blobs=new Map();
const vault={revision:'b'.repeat(40),writes:[],encoded:[],safe:true};
const marker='github_pat_'+'simulated-only';

async function mockApi(url,req,route){
  const privateStore=url.pathname.startsWith('/repos/xcdcyq/quinny-private');
  const relative=url.pathname.replace('/repos/xcdcyq/quinny'+(privateStore?'-private':''),'');
  const store=privateStore?vault:{revision,writes,encoded};
  const body=req.postDataJSON();
  const headers={'access-control-allow-origin':new URL(base).origin,'access-control-allow-headers':'authorization, content-type','access-control-allow-methods':'GET, POST, PATCH, OPTIONS'};
  if(req.method()==='OPTIONS')return route.fulfill({status:204,headers});
  assert.equal(req.headers().authorization,'Bearer '+marker);
  const reply=json=>route.fulfill({headers,json});
  if(req.method()==='GET'){
    if(relative==='/user')return reply({id:owner?165023332:1,login:owner?'xcdcyq':'visitor'});
    if(privateStore&&relative==='')return reply({id:1516561986,full_name:'xcdcyq/quinny-private',private:vault.safe,has_pages:false,owner:{id:165023332},permissions:{push:true},default_branch:'main'});
    if(relative==='')return reply({full_name:'xcdcyq/quinny',owner:{id:165023332},permissions:{push:true},default_branch:'main'});
    if(relative==='/commits'){
      assert.equal(url.searchParams.get('sha'),store.revision);
      return reply([{sha:store.revision,commit:{committer:{date:'2026-05-01T12:00:00Z'},message:'Latest'}},{sha:'f'.repeat(40),commit:{committer:{date:'2026-04-01T12:00:00Z'},message:'First version'}}]);
    }
    if(relative.startsWith('/contents/')){
      assert.match(url.searchParams.get('ref'),/^[a-f0-9]{40}$/);
      return route.fulfill({headers,body:contents[relative.slice(10)]||mockEntry('随笔'),contentType:'text/plain;charset=utf-8'});
    }
    if(relative==='/git/ref/heads/main')return reply({object:{sha:store.revision}});
    if(relative==='/git/commits/'+store.revision)return reply({tree:{sha:'current'}});
    if(relative==='/git/trees/current')return reply({tree:Object.keys(privateStore?{}:contents).map((path,i)=>({path,type:'blob',sha:'item'+i}))});
    if(relative.startsWith('/git/blobs/blob')){
      const blob=blobs.get(relative.split('/').at(-1));
      return reply({encoding:'base64',content:blob.encoding==='base64'?blob.content:Buffer.from(blob.content).toString('base64')});
    }
    if(relative.startsWith('/git/blobs/item')){
      const key=Number(relative.split('item')[1]);
      return reply({encoding:'base64',content:Buffer.from(Object.values(contents)[key]).toString('base64')});
    }
  }
  if(req.method()==='POST'){
    if(relative==='/git/blobs'){
      store.encoded.push(body);
      const match=[...blobs].find(([,b])=>b.content===body.content && b.encoding===body.encoding);
      const sha=match?.[0]||'blob'+(blobs.size+1);
      blobs.set(sha,body);
      return reply({sha});
    }
    if(relative==='/git/trees'){
      assert(body.base_tree);
      store.writes.push(body.tree);
      return reply({sha:'tree'+store.writes.length});
    }
    if(relative==='/git/commits'){
      assert.deepEqual(body.parents,[store.revision]);
      return reply({sha:store.writes.length.toString(16).padStart(40,privateStore?'c':'d')});
    }
  }
  if(req.method()==='PATCH'&&relative==='/git/refs/heads/main'){
    assert.equal(body.force,false);
    if(privateStore){vault.revision=body.sha;return reply({})}
    revision=body.sha;
    committed++;
    return reply({});
  }
  throw Error('Unexpected request '+relative);
}
try {
  const page=await browser.newPage({viewport:{width:1440,height:940},serviceWorkers:'block'});
  page.setDefaultTimeout(18000);
  page.on('pageerror',err=>errors.push(err.message));
  await page.route('**/*',async route=>{
    const req=route.request();
    const url=new URL(req.url());
    try {
      if(url.origin==='https://api.github.com')return await mockApi(url,req,route);
      assert(req.url().startsWith(base));
      assert(!req.headers().authorization);
      const file=url.pathname.slice('/quinny/'.length)+(url.pathname.endsWith('/')?'index.html':'');
      if(file.startsWith('media/inline-')){
        const image=writes.flat().find(item=>item.path==='public/'+file);
        assert(image,'No private uploads should be requested from the public site');
        return await route.fulfill({body:Buffer.from(blobs.get(image.sha).content,'base64'),contentType:'image/webp'});
      }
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
      const dialog=page.locator('#personal-dialog[open]');
      if(await dialog.count())assert(await dialog.evaluate(d=>d.scrollWidth<=d.clientWidth+1),id+' dialog overflow at '+width);
    }
    results.push(id);
  }
  const login=async()=>{
    await page.fill('#credential',marker);
    await page.click('#sign');
  };
  await page.goto(base+'admin/');
  await screen('login');
  await page.click('[data-theme-toggle]');
  await page.reload();
  assert.equal(await page.getAttribute('html','data-theme'),'dark');
  assert.equal(await page.locator('#credential').evaluate(e=>getComputedStyle(e).colorScheme),'dark');
  await screen('night login');
  await login();
  await page.waitForSelector('#status[data-error="true"]');
  assert(await page.locator('#desk').isHidden());
  assert.equal(await page.inputValue('#credential'),'');
  owner=true;
  await login();
  await page.waitForSelector('#desk');
  assert.deepEqual(await page.evaluate(()=>[...Object.keys(localStorage),...Object.keys(sessionStorage)]),['quinny.theme']);
  assert.equal(await page.getAttribute('#mini','data-theme'),'dark');
  await page.click('#shade');
  assert.equal(await page.getAttribute('#mini','data-theme'),'light');
  assert.equal(await page.getAttribute('html','data-theme'),'dark');
  assert(await page.locator('#mini .summer').isVisible());
  assert(await page.locator('#mini .evening').isHidden());
  await page.click('#shade');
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
  const background=writes[0].find(x=>x.path.startsWith('public/media/background-')).path;
  assert.equal(JSON.parse(encoded[2].content).custom,background.slice(7));
  assert.deepEqual(writes[0].map(x=>x.path).sort(),['public/media/avatar.webp',background,'src/profile.json']);
  assert.equal(JSON.parse(encoded[2].content).name,'仅供模拟');
  assert.equal(JSON.parse(encoded[2].content).nickname,'小舟');
  await page.click('#writing');
  await screen('library');
  await page.selectOption('#category-filter','reading');
  assert.equal(await page.locator('[data-key="blog/water-wave-mechanics"]').count(),1);
  await page.selectOption('#category-filter','');
  await page.click('[data-key="blog/arrival"]');
  await page.waitForSelector('#editor');
  assert.equal(await page.inputValue('#kind'),'study');
  assert.equal(await page.inputValue('#category'),'学习笔记');
  await page.click('#back');
  await page.selectOption('#category-filter','');
  await page.click('[data-key="blog/water-wave-mechanics"]');
  await page.waitForSelector('#rendered .fbox',{timeout:25000});
  assert.equal(await page.locator('#rendered .fbox').count(),9);
  assert.equal(await page.locator('#rendered .katex-error').count(),0);
  await page.click('#back');
  await page.click('[data-key="blog/tide-line"]');
  await page.waitForSelector('#editor');
  await screen('editor');
  await page.click('#history');
  await page.waitForSelector('#restore-version:enabled');
  assert.equal(await page.textContent('#version-body'),'测试正文');
  await screen('version dialog');
  await page.click('#version-close');
  await page.fill('#title','修改后的随笔');
  await page.fill('#body','## 你好\n\n网页编辑演示');
  await page.click('button[data-format="strong"]');
  assert((await page.inputValue('#body')).includes('**重点**'));
  await page.check('#pinned');
  await page.setInputFiles('#picture-file','src/assets/lake.png');
  await page.waitForSelector('#feature-preview img');
  await page.fill('#picture-alt','图注测试');
  await page.setInputFiles('#inline-images',['src/assets/shore.png','src/assets/lake.png']);
  await page.waitForFunction(()=>document.querySelectorAll('#rendered img').length===2);
  const originalOrder=await page.inputValue('#body');
  await page.locator('#inline-art figure').first().getByText('后移').click();
  assert.notEqual(await page.inputValue('#body'),originalOrder);
  await page.locator('#inline-art figure').first().getByText('裁剪').click();
  await page.selectOption('#ratio','1');
  await page.fill('#pixels','340');
  assert.equal(await page.textContent('#resolution'),'340 × 340 像素');
  await page.click('#crop-apply');
  await page.waitForFunction(()=>document.querySelector('#draft-state').textContent.includes('本机已保存'));
  const revised=await page.inputValue('#body');
  await page.click('#back');
  await page.click('#accept');
  await page.click('[data-shelf=drafts]');
  await page.locator('#recovery-rows').getByText('继续写作').click();
  await page.waitForSelector('#editor');
  assert.equal(await page.inputValue('#body'),revised);
  assert.equal(await page.inputValue('#picture-alt'),'图注测试');
  assert(await page.isChecked('#pinned'));
  await save('editor');
  assert.equal(writes[1].length,4);
  const featured=writes[1].at(-1).path;
  assert(featured.startsWith('public/media/feature-'));
  assert(encoded[3].content.includes('image: '+featured.slice(7))&&encoded[3].content.includes('图注测试'));
  assert(encoded[3].content.includes('pinned: true'));
  for(const image of writes[1].slice(1,3)){
    assert(image.path.startsWith('public/media/inline-'));
    assert(encoded[3].content.includes(image.path.slice(6)));
  }
  assert.equal(committed,2);
  assert.equal(writes[1][0].path,'src/content/blog/tide-line.md');
  assert(encoded[3].content.includes('修改后的随笔'));
  for(const [kind,category,dir] of [['study','学习笔记','blog'],['research','论文','research']]){
    await page.selectOption('#category-filter',kind);
    await page.click('#create');
    assert.equal(await page.inputValue('#category'),category);
    await page.fill('#title','模拟测试');
    await page.fill('#description','仅供测试');
    if(kind==='research'){
      await page.fill('#authors','示例作者');
      await page.fill('#venue','示例期刊');
      await page.fill('#original','https://example.org/paper');
      await page.setInputFiles('#pdf-file',{name:'test.pdf',mimeType:'application/pdf',buffer:await page.pdf()});
    }else await page.fill('#body','测试');
    await page.fill('#slug','sample-test');
    await save('editor');
    assert.equal(writes.at(-1)[0].path,'src/content/'+dir+'/sample-test.md');
    const change=writes.at(-1);
    const document=encoded.at(-change.length).content;
    assert(document.includes('category: '+category));
    if(kind==='research'){
      assert.equal(change.length,2);
      assert.match(change[1].path,/^public\/media\/paper-[a-f0-9-]+\.pdf$/);
      assert(document.includes(change[1].path.slice(7)));
      assert(document.includes('示例作者')&&document.includes('示例期刊')&&document.includes('https://example.org/paper'));
      assert.equal(encoded.at(-1).encoding,'base64');
    }
  }
  await page.click('#create');
  assert(await page.locator('#remove-entry').isHidden());
  await page.fill('#title','模拟私密文稿');
  await page.fill('#description','仅限测试');
  await page.fill('#body','$$\n\\box{E=mc^2}\n$$');
  await page.waitForSelector('#rendered .fbox');
  await page.fill('#slug','private-smoke');
  await page.selectOption('#visibility','private');
  assert.equal(await page.locator('[data-picture^="media/feature-"]').count(),0);
  await page.setInputFiles('#picture-file','src/assets/shore.png');
  await page.waitForSelector('#feature-preview img');
  await page.setInputFiles('#inline-images','src/assets/lake.png');
  await page.waitForSelector('#rendered img');
  const confirmEditor=async()=>{
    await page.locator('#editor .save').first().click();
    await page.click('#accept');
  };
  vault.safe=false;
  await confirmEditor();
  await page.waitForSelector('#status[data-error=true]');
  assert.equal(vault.encoded.length,0);
  assert.equal(committed,4);
  vault.safe=true;
  await confirmEditor();
  const row=page.locator('[data-key="blog/private-smoke"]');
  await row.waitFor();
  assert.equal(await row.getAttribute('data-private'),'true');
  assert.equal(vault.writes[0].length,3);
  const privateCover=vault.writes[0].at(-1).path;
  assert(privateCover.startsWith('public/media/feature-'));
  assert(!JSON.stringify(writes).includes(privateCover));
  assert.equal(committed,4);
  assert(!JSON.stringify(encoded).includes('模拟私密文稿'));
  await page.selectOption('#visibility-filter','private');
  assert.equal(await page.locator('#entries button').count(),1);
  await row.click();
  assert.equal(await page.inputValue('#visibility'),'private');
  assert((await page.getAttribute('#rendered img','src')).startsWith('data:image/webp'));
  await page.click('#remove-entry');
  await page.click('#confirm [value=no]');
  assert.equal(vault.writes.length,1);
  await page.selectOption('#visibility','public');
  await confirmEditor();
  await page.waitForSelector('[data-key="blog/private-smoke"][data-private="false"]');
  assert.equal(writes.at(-1).length,3);
  assert.equal(vault.writes.at(-1)[0].sha,null);
  await row.click();
  await page.selectOption('#visibility','private');
  await confirmEditor();
  await page.waitForSelector('[data-key="blog/private-smoke"][data-private="true"]');
  assert.equal(writes.at(-1)[0].sha,null);
  await row.click();
  await page.click('#remove-entry');
  await page.click('#accept');
  await page.waitForSelector('#library');
  assert.equal(await row.count(),0);
  assert.equal(vault.writes.at(-1)[0].sha,null);
  await page.click('[data-key="blog/arrival"]');
  await page.click('#remove-entry');
  await page.click('#accept');
  await page.waitForSelector('#library');
  assert.equal(await page.locator('[data-key="blog/arrival"]').count(),0);
  assert.deepEqual(writes.at(-1)[0],{path:'src/content/blog/arrival.md',mode:'100644',type:'blob',sha:null});
  assert.match(writes.at(-1)[1].path,/^\.quinny\/trash\//);
  await page.click('[data-shelf=trash]');
  await page.locator('.record-row').filter({hasText:'公开'}).getByText('预览与恢复').click();
  await page.click('#restore-version');
  await page.click('#accept');
  await page.waitForSelector('[data-key="blog/arrival"]');
  assert.equal(writes.at(-1)[1].sha,null);
  await page.click('[data-shelf=trash]');
  await page.locator('.record-row').filter({hasText:'仅自己可见'}).getByText('清除记录').click();
  await page.click('#accept');
  await page.waitForFunction(()=>document.querySelector('#recovery-rows').textContent.includes('空的'));
  assert.equal(vault.writes.at(-1)[0].sha,null);
  await page.click('#art-tab');
  await screen('gallery');
  const remove=async (id,blockedBy)=>{
    await page.click('[data-remove-art="'+id+'"]');
    await page.click('#accept');
    if(blockedBy){
      await page.waitForFunction(label=>document.querySelector('#status[data-error=true]:not([hidden])')?.textContent.includes(label),blockedBy);
    }else{
      await page.locator('[data-remove-art="'+id+'"]').waitFor({state:'detached'});
    }
  };
  await remove(background.slice(7),'首页正在使用');
  await page.selectOption('#art-scope','feature');
  await remove(featured.slice(7),'仍在使用');
  await remove('shore');
  await page.waitForSelector('#restore-art');
  assert.equal(await page.locator('[data-remove-art="shore"]').count(),0);
  await page.click('#restore-art');
  await page.click('#accept');
  await page.waitForSelector('[data-remove-art="shore"]');
  await page.selectOption('#art-scope','background');
  await page.setInputFiles('#art-file',['src/assets/shore.png','src/assets/lake.png']);
  await page.click('#accept');
  await page.waitForFunction(()=>document.querySelectorAll('[data-remove-art^="media/background-"]').length===3);
  const disposable=writes.at(-1)[0].path;
  await remove(disposable.slice(7));
  assert.deepEqual(writes.at(-1),[{path:disposable,mode:'100644',type:'blob',sha:null}]);
  await page.click('#writing');
  await page.click('[data-key="blog/tide-line"]');
  await page.waitForSelector('#feature-preview img');
  await page.click('#clear-picture');
  assert(await page.locator('#feature-preview').isHidden());
  await save('editor');
  assert(!encoded.at(-1).content.includes('image: '));
  await page.click('#art-tab');
  await page.selectOption('#art-scope','feature');
  await remove(featured.slice(7));
  assert.equal(writes.at(-1)[0].sha,null);
  const personalData=()=>JSON.parse(blobs.get(writes.at(-1).find(f=>f.path==='src/personal.json').sha).content);
  const confirmItem=async()=>{
    await page.click('#personal-save');
    await page.click('#accept');
    await page.waitForSelector('#personal-dialog',{state:'hidden'});
  };
  await page.click('#personal-tab');
  await screen('personal library');
  await page.click('#edit-annual');
  await page.fill('#annual-year','2026');
  await page.fill('#annual-words','阅读，远行');
  await page.fill('#annual-letter','年度测试');
  await page.click('#annual-save');
  await page.click('#accept');
  await page.waitForSelector('#annual-panel',{state:'hidden'});
  assert.deepEqual(personalData().annual['2026'].keywords,['阅读','远行']);
  await page.click('#personal-add');
  await page.fill('#item-name','测试书籍');
  await page.fill('#item-credit','测试作者');
  await page.fill('#item-genre','散文');
  await page.click('[data-pattern="2"]');
  await page.click('[data-color="#576541"]');
  assert.equal(await page.inputValue('#item-color'),'#576541');
  assert.equal(await page.textContent('[data-pattern="2"] .jacket-title'),'测试书籍');
  await page.fill('#item-query','water-wave');
  await page.check('#item-refs input[value="blog/water-wave-mechanics"]');
  await page.setInputFiles('#item-file','src/assets/lake.png');
  await page.waitForSelector('#item-image');
  await screen('jacket editor');
  await confirmItem();
  const book=personalData().books[0];
  assert.equal(book.pattern,2);assert.equal(book.color,'#576541');
  assert.deepEqual(book.refs,['blog/water-wave-mechanics']);
  assert(writes.at(-1).some(f=>f.path==='public/'+book.image));
  await page.locator('#personal-list article').first().getByText('编辑').click();
  assert.equal(await page.inputValue('#item-color'),'#576541');
  await page.click('#item-clear');
  await page.selectOption('#item-state','读过');
  await confirmItem();
  assert.equal(personalData().books[0].status,'读过');
  assert(!personalData().books[0].image);
  await page.locator('#personal-list article').first().getByText('删除').click();
  await page.click('#accept');
  await page.getByText('测试书籍',{exact:true}).first().waitFor({state:'hidden'});
  assert(!personalData().books.some(i=>i.title==='测试书籍'));
  await page.click('[data-collection="places"]');
  await page.click('#personal-add');
  await page.fill('#item-name','地图添加');
  await page.fill('#item-when','2026 夏');
  await page.click('#place-fields .map-surface',{position:{x:160,y:120}});
  assert(await page.inputValue('#item-lat'));
  await page.check('#item-refs input[value="blog/tide-line"]');
  await screen('place picker');
  await confirmItem();
  assert.deepEqual(personalData().places[0].refs,['blog/tide-line']);
  await page.click('#writing');
  async function createPost(kind,slug){
    await page.click('#create');
    await page.selectOption('#kind',kind);
    await page.fill('#title',slug);
    await page.fill('#description','测试');
    await page.fill('#body','测试内容');
    await page.fill('#slug',slug);
  }
  await createPost('reading','new-reading');
  await page.selectOption('#select-books','water-wave-mechanics');
  await page.fill('#attached-books input','第 8 章');
  await page.selectOption('#note-target','blog/tide-line');
  await page.click('#note-insert');
  assert((await page.inputValue('#body')).includes('](/blog/tide-line/)'));
  await page.click('#add-books');
  await page.fill('#item-name','临时书名');
  await page.fill('#item-genre','文学');
  await page.click('#personal-save');
  await save('editor');
  assert.equal(personalData().books.filter(i=>i.refs.includes('blog/new-reading')).length,2);
  assert.equal(personalData().books.find(b=>b.id==='water-wave-mechanics').chapters['blog/new-reading'],'第 8 章');
  assert.equal(personalData().annual['2026'].letter,'年度测试');
  await createPost('travel','new-trip');
  await page.selectOption('#select-places','wuyi');
  await page.click('#add-places');
  await page.fill('#item-name','测试地点');
  await page.fill('#item-lat','91');
  await page.fill('#item-lng','-123.121234');
  await page.click('#personal-save');
  assert(await page.isVisible('#personal-dialog'));
  await page.fill('#item-lat','49.2827');
  await page.click('#personal-save');
  await page.selectOption('#visibility','private');
  assert(await page.isHidden('#article-links'));
  await page.selectOption('#visibility','public');
  await page.click('#back');
  await page.click('#accept');
  await page.click('[data-shelf=drafts]');
  await page.locator('#recovery-rows article').filter({hasText:'new-trip'}).getByText('继续写作').click();
  await page.waitForSelector('#editor');
  assert.equal(await page.locator('#attached-places>div').count(),2);
  await screen('article connections');
  await page.fill('#description','联系 me@example.org');
  await page.locator('#editor .save').first().click();
  assert.match(await page.textContent('#privacy-review'),/-123\.121234/);
  assert.match(await page.textContent('#privacy-review'),/邮箱/);
  await page.click('#accept');
  await page.waitForSelector('#library');
  const trip=personalData().places.filter(i=>i.refs.includes('blog/new-trip'));
  assert.equal(trip.length,2);
  assert.equal(trip[0].lng,-123.121234);
  assert.equal(trip[0].lat,49.2827);
  assert(writes.at(-1).some(f=>f.path==='src/content/blog/new-trip.md'));
  await page.click('[data-key="blog/new-trip"]');
  assert.equal(await page.locator('#attached-places>div').count(),2);
  await page.click('#attached-places button[aria-label="取消关联武夷山"]');
  await save('editor');
  assert.equal(personalData().places.filter(i=>i.refs.includes('blog/new-trip')).length,1);
  await createPost('reading','zip-test');
  await page.selectOption('#select-books','water-wave-mechanics');
  await page.fill('#attached-books input','第 3 章');
  await page.setInputFiles('#picture-file','src/assets/lake.png');
  await page.waitForSelector('#feature-preview img');
  await page.setInputFiles('#inline-images','src/assets/shore.png');
  await page.waitForSelector('#rendered img');
  const beforeBackup=committed;
  const download=page.waitForEvent('download');
  await page.click('#export-zip');
  await page.click('#accept');
  const file=await download;
  const archive=await readFile(await file.path());
  const zip=unzipSync(archive);
  assert.equal(Object.keys(zip).filter(k=>k.endsWith('.webp')).length,2);
  assert(!strFromU8(zip['editor.json']).includes(marker));
  assert.match(strFromU8(zip['draft.md']),/draft: true/);
  assert.match(strFromU8(zip['draft.md']),/\]\(media\/inline-/);
  await page.click('#back');
  await page.click('#accept');
  await page.setInputFiles('#backup-file',{name:'draft.zip',mimeType:'application/zip',buffer:archive});
  await page.click('#accept');
  await page.waitForSelector('#editor');
  assert.equal(await page.inputValue('#attached-books input'),'第 3 章');
  assert.equal(await page.inputValue('#title'),'zip-test');
  await page.waitForSelector('#feature-preview img');
  await page.waitForSelector('#rendered img');
  assert.equal(committed,beforeBackup);
  await page.click('#back');
  await page.click('#accept');
  await createPost('blog','private-trip');
  await page.click('#add-places');
  await page.fill('#item-name','隐私地点');
  await page.fill('#item-lat','35');
  await page.fill('#item-lng','128');
  await page.click('#personal-save');
  await page.selectOption('#visibility','private');
  const prePrivate=committed;
  await page.locator('#editor .save').first().click();
  await page.click('#accept');
  await page.waitForSelector('#library');
  assert.equal(committed,prePrivate);
  assert(!JSON.stringify(encoded).includes('隐私地点'));
  await page.goto(base+'admin/?from=map#new-place=27.6556,117.9484');
  await login();
  await page.waitForSelector('#personal-dialog');
  assert.equal(await page.inputValue('#item-lng'),'117.9484');
  assert.equal(await page.inputValue('#item-lat'),'27.6556');
  await page.click('#personal-cancel');
  await page.click('#writing');
  const beforeConflict=committed;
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
  assert.equal(committed,beforeConflict);
  assert(!JSON.stringify(encoded).includes(marker));
  await page.click('#logout');
  await page.click('#accept');
  await page.waitForSelector('#gate');
  assert(await page.locator('#desk').isHidden());
  assert.deepEqual(errors,[]);
  console.log(results.join(', ')+': annual messages, note references, chapter labels, ZIP export/import, privacy checks, four widths, dark theme, gallery uploads and guarded removal, private transfers, deletion and cancellation, boxed math, owner check, atomic media, Markdown edit, duplicate prevention, conflict and logout passed with mocked GitHub.');
}finally{if(errors.length) console.error(errors);await browser.close()}
