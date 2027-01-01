import {getImage} from 'astro:assets';
import {marked} from 'marked';
import {site,url,type Photo} from '../site';
import {date,href,notes,type Note} from './content';

export interface Photograph extends Photo {
  src:string;
  article?:{title:string;href:string;description:string};
}

const localImages=import.meta.glob<ImageMetadata>([
  '/src/content/blog/**/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP,AVIF}',
  '!/src/content/blog/**/{drafts,_drafts,private}/**',
  '!/src/content/blog/**/*.draft.*'
],{import:'default'});

async function imageSource(path:string,entry:Note){
  const media=/^\/?(?:quinny\/)?(media\/[\w-]+\.(?:webp|png|jpe?g|avif))$/i.exec(path);
  if(media)return url(media[1]);
  if(!entry.filePath||/^(?:[a-z]+:|[/\\])/i.test(path))return;
  const base=new URL(entry.filePath.replaceAll('\\','/'),'file:///');
  let name:string;
  try{name=decodeURIComponent(new URL(path,base).pathname)}catch{return}
  const load=localImages[name];
  if(!load)return;
  const src=await load();
  return (await getImage({src,width:Math.min(1920,src.width),format:'webp'})).src;
}

// Only public photo journals opt in. Links, code examples and external images stay out.
export async function photographs(){
  const photos=new Map<string,Photograph>();
  for(const item of site.photos??[]){
    const src=url(item.id);
    photos.set(src,{...item,src});
  }
  for(const entry of await notes()){
    if(entry.collection!=='blog'||entry.data.sample||entry.data.category.trim()!=='摄影手记')continue;
    const candidates:{path:string;alt:string}[]=[];
    marked.walkTokens(marked.lexer(entry.body??''),token=>{
      if(token.type==='image')candidates.push({path:token.href,alt:token.text.trim()});
    });
    const {title,description,image,imageAlt}=entry.data;
    if(image?.startsWith('media/feature-'))candidates.push({path:image,alt:imageAlt||''});
    const article={title,href:href(entry),description};
    const unique=new Map<string,string>();
    for(const {path,alt} of candidates){
      const src=await imageSource(path,entry);
      if(!src)continue;
      const caption=alt==='图片说明'?'':alt;
      if(!unique.get(src))unique.set(src,caption);
    }
    let index=0;
    for(const [src,caption] of unique){
      index++;
      const existing=photos.get(src);
      if(existing){
        existing.article??=article;
        existing.day??=date(entry);
        continue;
      }
      const label=caption||(unique.size>1?title+' · '+String(index).padStart(2,'0'):title);
      photos.set(src,{
        id:src,src,title:label,album:'摄影手记',day:date(entry),article,
        alt:caption||(unique.size===1&&description?description:label)
      });
    }
  }
  return [...photos.values()];
}
