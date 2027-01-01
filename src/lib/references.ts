import {marked} from 'marked';

export function noteKey(href:string){
  const found=/^\/(?:quinny\/)?((?:blog|research)\/[\p{L}\d_/-]+?)(?:\/)?(?:[?#].*)?$/u.exec(href);
  return found?.[1];
}
const publicCache=new Map<string,string[]>();
export function references(body:string,cache=false){
  const hit=cache&&publicCache.get(body);
  if(hit)return hit;
  const keys=new Set<string>();
  marked.walkTokens(marked.lexer(body),token=>{
    if(token.type!=='link')return;
    const key=noteKey(token.href);
    if(key)keys.add(key);
  });
  const links=[...keys];
  if(cache)publicCache.set(body,links);
  return links;
}
