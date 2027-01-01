import { createServer } from 'node:http';
import { readdir, mkdir, cp, readFile, writeFile, unlink, stat } from 'node:fs/promises';
import { spawn, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { randomUUID, createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { resolve, join, sep, dirname, extname } from 'node:path';

const project=fileURLToPath(new URL('../',import.meta.url));
const sandbox=join(project,'review','studio-'+(process.env.STUDIO_PORT||'4322'));
const port=Number(process.env.STUDIO_PORT||4322);
if (!Number.isInteger(port) || port<1024 || port>65535 || dirname(sandbox)!==join(project,'review')) throw Error('Invalid port');
const origin='http://127.0.0.1:'+port;
const content='src/content/';
const profile='src/profile.json';
const personal='src/personal.json';
const isEntry=path=>/^src\/content\/(blog|research|literature)\/(?!.*(?:_drafts|private|drafts)\/)[\p{L}\d_-]+(?:\/[\p{L}\d_-]+)*\.md$/u.test(path);
const isTrash=path=>/^\.quinny\/trash\/[a-f0-9-]{36}\.json$/.test(path);
const historyDir=path=>join(sandbox,'.quinny/history',createHash('sha256').update(path).digest('hex'));
const isArt=path=>/^public\/media\/(?:cover|(?:background|feature|photo|collection)-[a-f0-9-]{36})\.webp$/.test(path);
const isPhoto=path=>isArt(path)||/^public\/media\/(avatar|cover|inline-[a-f0-9-]{36})\.webp$/.test(path);
const isPdf=path=>/^public\/media\/paper-[a-f0-9-]{36}\.pdf$/.test(path);
let revision=randomUUID();
let busy=false;
const sessions=new Map();
const execute=promisify(execFile);
async function signIn(){
  const {stdout}=await execute('gh',['api','user','--jq','.id'],{windowsHide:true,timeout:18000});
  if(stdout.trim()!=='165023332') return null;
  const key=randomUUID();
  sessions.set(key,Date.now()+4*60*60*1000);
  return key;
}

async function prepare(){
  await mkdir(sandbox,{recursive:true});
  const hasPersonal=await stat(join(sandbox,personal)).then(()=>true,()=>false);
  const saved=await stat(join(sandbox,profile)).then(()=>true,()=>false);
  for (const name of ['src','public','astro.config.mjs','tsconfig.json','package.json']) {
    await cp(join(project,name),join(sandbox,name),{recursive:true, filter:path=>{
      const file=path.slice(project.length).split(sep).join('/');
      if (file===personal&&hasPersonal) return false;
      if (saved && (file===profile || file==='src/content' || file==='public/media')) return false;
      return !/(^|\/)(_?drafts|private)(\/|$)|\.draft\.|\.local\./.test(file);
    }});
  }
}
async function build(){
  const child=spawn(process.execPath,[join(project,'node_modules/astro/bin/astro.mjs'),'build'],{
    cwd:sandbox,windowsHide:true,stdio:'inherit',
    env:{...process.env,ASTRO_TELEMETRY_DISABLED:'1',SITE_ORIGIN:origin,SITE_BASE:'/'}
  });
  await new Promise((accept,reject)=>{
    child.once('error',reject);
    child.once('exit',code=>code===0?accept():reject(Error('Preview build failed')));
  });
}
async function catalog(){
  const files={};
  for (const name of await readdir(join(sandbox,content),{recursive:true})){
    const path=content+name.split(sep).join('/');
    if(isEntry(path))files[path]=createHash('sha256').update(await readFile(join(sandbox,path))).digest('hex');
  }
  for(const file of await readdir(join(sandbox,'.quinny/trash')).catch(()=>[])){
    const path='.quinny/trash/'+file;
    if(isTrash(path))files[path]=revision;
  }
  for(const file of await readdir(join(sandbox,'public/media')).catch(()=>[])){
    const path='public/media/'+file;
    if(isArt(path))files[path]=revision;
  }
  return {files,revision};
}
async function save(changes){
  if(!Array.isArray(changes) || !changes.length) throw Error('Unexpected changes');
  const previous=new Map();
  const backups=[];
  for(const {path} of changes){
    if(typeof path!=='string'||!isEntry(path))continue;
    const src=join(sandbox,path);
    const version=await stat(src).catch(()=>null);
    if(version){
      const directory=historyDir(path);
      await mkdir(directory,{recursive:true});
      backups.push({path:join(directory,revision+'.json'),data:JSON.stringify({date:version.mtime.toISOString(),text:await readFile(src,'utf8')})});
    }
  }
  try{
    for(const {path,value,binary,remove} of changes) {
      if(remove){
        if(typeof path!=='string'||(!isEntry(path)&&!isArt(path)&&!isTrash(path))||binary)throw Error('Invalid deletion');
        const dest=resolve(sandbox,path);
        if(!dest.startsWith(sandbox+sep)||previous.has(dest))throw Error('Invalid target');
        previous.set(dest,await readFile(dest));
        await unlink(dest);
        continue;
      }
      if(typeof path!=='string' || typeof value!=='string' || (binary?!isPhoto(path)&&!isPdf(path):path!==profile&&path!==personal&&!isEntry(path)&&!isTrash(path))) throw Error('Invalid path');
      if(path===profile||path===personal) JSON.parse(value);
      const dest=resolve(sandbox,path);
      if(!dest.startsWith(sandbox+sep)||previous.has(dest)) throw Error('Invalid target');
      const bytes=Buffer.from(value,binary?'base64':'utf8');
      if(isPdf(path)){
        if(bytes.length>10485760||bytes.toString('ascii',0,5)!=='%PDF-')throw Error('Invalid PDF');
      } else if(binary && (bytes.toString('ascii',0,4)!=='RIFF'||bytes.toString('ascii',8,12)!=='WEBP')) throw Error('Invalid picture');
      await mkdir(dirname(dest),{recursive:true});
      previous.set(dest,await readFile(dest).catch(e=>{if(e.code==='ENOENT')return null;throw e}));
      await writeFile(dest,bytes);
    }
    await build();
    for(const backup of backups)await writeFile(backup.path,backup.data);
  } catch(error){
    for (const [file,data] of previous) {
      if(data===null) await unlink(file).catch(()=>{});
      else await writeFile(file,data);
    }
    await build();
    throw error;
  }
  revision=randomUUID();
  return catalog();
}
const mime={'.css':'text/css','.html':'text/html; charset=utf-8','.json':'application/json','.js':'text/javascript','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml','.woff2':'font/woff2','.woff':'font/woff','.ttf':'font/ttf'};
mime['.pdf']='application/pdf';
mime['.wasm']='application/wasm';
mime['.mjs']='text/javascript';
await prepare();
await build();
createServer(async (req,res)=>{
  const send=(status,data='')=>{res.writeHead(status);res.end(data)};
  if(req.headers.host!=='127.0.0.1:'+port) return send(403);
  res.setHeader('Cache-Control','no-store');
  res.setHeader('X-Frame-Options','DENY');
  try{
    if(req.url==='/__studio'){
      if(req.method!=='POST'||req.headers.origin!==origin||req.headers['x-quinny-preview']!=='1') return send(403);
      res.setHeader('Content-Type','application/json');
      const chunks=[];let total=0;
      for await(const chunk of req){total+=chunk.length;if(total>64000000) return send(413);chunks.push(chunk)}
      const data=JSON.parse(Buffer.concat(chunks).toString());
      if(data.action==='login'){
        for(const [key,expiry] of sessions) if(expiry<=Date.now())sessions.delete(key);
        const session=await signIn().catch(()=>null);
        return session?send(200,JSON.stringify({session})):send(401);
      }
      const key=req.headers['x-studio-session'];
      if((sessions.get(key)||0)<=Date.now())return send(401);
      if(data.action==='logout'){sessions.delete(key);return send(200,'{}')}
      if(busy) return send(409);
      if(data.action==='open')return send(200,JSON.stringify(await catalog()));
      if(data.revision!==revision) return send(409);
      if(data.action==='history' && isEntry(data.path)){
        const dir=historyDir(data.path);
        const items=[];
        for(const name of await readdir(dir).catch(()=>[])){
          if(!/^[a-f0-9-]{36}\.json$/.test(name))continue;
          items.push({date:JSON.parse(await readFile(join(dir,name),'utf8')).date,id:name.slice(0,-5),message:'本地修改前的版本'});
        }
        const offset=(Math.max(1,Number(data.page))-1)*20;
        return send(200,JSON.stringify({items:items.sort((a,b)=>b.date.localeCompare(a.date)).slice(offset,offset+20)}));
      }
      if(data.action==='version' && isEntry(data.path)&&/^[a-f0-9-]{36}$/.test(data.id)){
        return send(200,await readFile(join(historyDir(data.path),data.id+'.json')));
      }
      if(data.action==='read' && (data.path===profile||data.path===personal||isEntry(data.path)||isTrash(data.path))) {
        const text=await readFile(join(sandbox,data.path),'utf8');
        return send(200,JSON.stringify({text}));
      }
      if(data.action!=='save') return send(400);
      busy=true;
      try {return send(200,JSON.stringify(await save(data.changes)))}
      catch(e){console.error(e.message);return send(422)}
      finally{busy=false}
    }
    if(req.method!=='GET' && req.method!=='HEAD')return send(405);
    let path=decodeURIComponent(new URL(req.url,origin).pathname);
    if(!extname(path)&&!path.endsWith('/')) {res.setHeader('Location',path+'/');return send(301)}
    if(path.endsWith('/'))path+='index.html';
    const dist=join(sandbox,'dist');
    const file=resolve(dist,'.'+path);
    if(!file.startsWith(dist+sep))return send(403);
    const bytes=await readFile(file);
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    return send(200,bytes);
  } catch {return send(404)}
}).listen(port,'127.0.0.1',()=>console.log('Local studio: '+origin+'/admin/'));
