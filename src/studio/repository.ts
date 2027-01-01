import type { Profile } from '../site';

export const repo = 'xcdcyq/quinny';
export const privateRepo='xcdcyq/quinny-private';
const privateRepoId=1516561986;
const ownerId = 165023332;
export const settings = 'src/profile.json';
export const collectionsPath = 'src/personal.json';
export const localhost = ['127.0.0.1','localhost','[::1]'].includes(location.hostname);
export const official = location.origin==='https://xcdcyq.github.io' && location.pathname.startsWith('/quinny/admin/');
export const mediaPath = (name: string) => 'public/media/'+name+'.webp';
export const notePath = (key:string) => 'src/content/'+key+'.md';
export type Change = { path:string; value:string; binary?:boolean; remove?:false } | { path:string; remove:true; binary?:never; value?:never };
export interface Snapshot { revision:string; files:Record<string,string> }
export type Version={id:string;date:string;message:string};
export const isTrash=(path:string)=>/^\.quinny\/trash\/[a-f0-9-]{36}\.json$/.test(path);
export interface Repository {
  history(path:string,page:number):Promise<Version[]>;
  at(path:string,id:string):Promise<string>;
  open():Promise<Snapshot>;
  read(path:string):Promise<string>;
  binary?(path:string):Promise<string>;
  save(changes:Change[], message:string):Promise<Snapshot>;
  close():void;
}
export function isArtwork(path:string){
  return /^public\/media\/(?:cover|(?:background|feature|photo|collection)-[a-f0-9-]{36})\.webp$/.test(path);
}
export function isEntry(path:string) {
  return /^src\/content\/(blog|research|literature)\/(?!.*(?:_drafts|drafts|private)\/)(?!.*\.draft\.md$)[\p{L}\d_/-]+\.md$/u.test(path);
}
const conflict = '内容已经在别处更新。请先下载文稿，再刷新页面核对修改。';
const expired = '登录已失效。请先下载未保存的文稿，再重新登录。';

export function localCopy():Repository {
  let state:Snapshot;
  let session='';
  const api=async (payload:object) => {
    const reply=await fetch('/__studio', {
      method:'POST', redirect:'error',
      headers:{'Content-Type':'application/json','X-Quinny-Preview':'1','X-Studio-Session':session},
      body:JSON.stringify(payload),
    });
    if(reply.status===401) throw new Error(session?expired:'本机 GitHub 登录验证未通过。请检查网络和 gh 的当前账号是否为 xcdcyq。');
    if(reply.status===409) throw new Error(conflict);
    if(!reply.ok || !reply.headers.get('content-type')?.includes('application/json')) {
      throw new Error(reply.status===422?'预览构建失败，旧版本已保留。请检查正文里的图片路径和文章信息。':'未连接本地体验服务。请用 pnpm studio 启动，并从该地址进入。');
    }
    return reply.json();
  };
  return {
    async open() {
      session=(await api({action:'login'})).session;
      return state=await api({action:'open'});
    },
    async history(path,page){return (await api({action:'history',path,page,revision:state.revision})).items},
    async at(path,id){return (await api({action:'version',path,id,revision:state.revision})).text},
    async read(path) { return (await api({action:'read',path,revision:state.revision})).text; },
    async save(changes) { return state=await api({action:'save',changes,revision:state.revision}); },
    close() {
      if(session) void api({action:'logout'}).catch(()=>{});
      session=''; state={revision:'',files:{}};
    }
  };
}

export function github(token:string,vault=false):Repository {
  const name=vault?privateRepo:repo;
  let state:Snapshot;
  let tree:string;
  const root = '/repos/'+name;
  async function request(path:string, method='GET', data?:object, raw=false) {
    if(!official || !token) throw new Error('此处不能连接发布账号。');
    const answer=await fetch('https://api.github.com'+path,{
      method, redirect:'error', cache:'no-store', credentials:'omit', referrerPolicy:'no-referrer',
      headers:{Authorization:'Bearer '+token,Accept:raw?'application/vnd.github.raw+json':'application/vnd.github+json','Content-Type':'application/json'},
      body:data?JSON.stringify(data):undefined
    });
    if(!answer.ok){
      if(answer.status===401) throw new Error(expired);
      if(answer.status===409 || answer.status===422) throw new Error(conflict);
      if(answer.status===403 || answer.status===404) throw new Error('无法访问 '+name+'，请检查令牌的 Contents 读写权限。');
      throw new Error('GitHub 暂时没有完成请求，请检查仓库和网络后再试。');
    }
    if(raw&&answer.status===200)return answer.text();
    return answer.json();
  }
  const head=()=>request(root+'/git/ref/heads/main').then(r=>r.object.sha as string);
  async function checkRepository(){
    const info=await request(root);
    if(info.owner.id!==ownerId || info.full_name!==name || !info.permissions?.push || info.archived || info.default_branch!=='main') {
      throw new Error('站点仓库或写入权限不匹配。');
    }
    if(vault && (info.id!==privateRepoId || info.private!==true || info.has_pages!==false)){
      throw new Error('无法确认私有仓库身份或可见性，已停止操作。');
    }
  }
  async function binary(path:string){
    const sha=state.files[path];
    if(!sha)throw new Error('文件不存在，请重新打开。');
    const blob=await request(root+'/git/blobs/'+sha);
    if(blob.encoding!=='base64')throw new Error('无法读取该文件。');
    return blob.content.replace(/\s/g,'') as string;
  }
  async function snapshot() {
    const revision=await head();
    const commit=await request(root+'/git/commits/'+revision);
    const result=await request(root+'/git/trees/'+commit.tree.sha+'?recursive=1');
    if(result.truncated) throw new Error('仓库文件列表不完整，已停止编辑。');
    tree=commit.tree.sha;
    const files:Record<string,string>={};
    for(const item of result.tree) if(item.type==='blob') files[item.path]=item.sha;
    return state={revision,files};
  }
  return {
    async open(){
      const identity=await request('/user');
      if(identity.id!==ownerId || identity.login!==repo.split('/')[0]) throw new Error('这个账号不是本站站主。');
      await checkRepository();
      return snapshot();
    },
    async history(path,page){
      if(!isEntry(path))throw Error('文章路径无效。');
      const query=new URLSearchParams({path,sha:state.revision,per_page:'20',page:String(page)});
      const items=await request(root+'/commits?'+query);
      return items.map((entry:{sha:string;commit:{message:string;committer:{date:string}}})=>({
        id:entry.sha,message:entry.commit.message.split('\n')[0],date:entry.commit.committer.date
      }));
    },
    async at(path,id){
      if(!isEntry(path)||!/^([a-f0-9]{40}|[a-f0-9]{64})$/.test(id))throw Error('版本无效。');
      return request(root+'/contents/'+path.split('/').map(encodeURIComponent).join('/')+'?ref='+id,'GET',undefined,true);
    },
    binary,
    async read(path) {
      return new TextDecoder().decode(Uint8Array.from(atob(await binary(path)), c=>c.charCodeAt(0)));
    },
    async save(changes,message) {
      if(vault)await checkRepository();
      if(!changes.length || changes.some(c=>c.remove ?
        (!isEntry(c.path)&&!isArtwork(c.path)&&!isTrash(c.path)) || !state.files[c.path] : c.binary ?
        c.path!==mediaPath('avatar') && !isArtwork(c.path) && !/^public\/media\/inline-[a-f0-9-]{36}\.webp$/.test(c.path) && !/^public\/media\/paper-[a-f0-9-]{36}\.pdf$/.test(c.path) : c.path!==settings && (vault||c.path!==collectionsPath) && !isEntry(c.path) && !isTrash(c.path))) throw new Error('不支持的文件。');
      if(await head()!==state.revision) throw new Error(conflict);
      const files={...state.files};
      const items=[];
      for(const change of changes) {
        if(change.remove){
          items.push({path:change.path,mode:'100644',type:'blob',sha:null});
          delete files[change.path];
          continue;
        }
        const {sha}=await request(root+'/git/blobs','POST',{content:change.value,encoding:change.binary?'base64':'utf-8'});
        items.push({path:change.path,mode:'100644',type:'blob',sha});
        files[change.path]=sha;
      }
      const next=await request(root+'/git/trees','POST',{base_tree:tree,tree:items});
      const commit=await request(root+'/git/commits','POST',{message,tree:next.sha,parents:[state.revision]});
      await request(root+'/git/refs/heads/main','PATCH',{sha:commit.sha,force:false});
      tree=next.sha;
      return state={revision:commit.sha,files};
    },
    close(){ token=''; state={revision:'',files:{}}; }
  };
}
export async function loadProfile(source:Repository):Promise<Profile>{
  return JSON.parse(await source.read(settings));
}
