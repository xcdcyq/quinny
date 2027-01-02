import type { TokensList } from 'marked';
import { Schema, type Node as DocNode } from 'prosemirror-model';
import {
  schema as common, defaultMarkdownParser, defaultMarkdownSerializer,
  MarkdownParser, MarkdownSerializer
} from 'prosemirror-markdown';

// Render media and TeX through local node views. Imported URLs are never DOM sources.
export const schema = new Schema({
  nodes: common.spec.nodes.update('heading',{...common.nodes.heading.spec,content:'inline*'})
    .update('image',{...common.nodes.image.spec,toDOM:node=>['span',node.attrs.alt||'图片']})
    .append({
      softbreak:{group:'inline',inline:true,selectable:false,toDOM:()=>['br']},
      formula:{group:'inline',inline:true,atom:true,attrs:{source:{}},toDOM:node=>['span',node.attrs.source]},
      fragment:{group:'block',atom:true,attrs:{source:{}},toDOM:node=>['div',node.attrs.source]}
    }),
  marks:common.spec.marks.update('link',{...common.marks.link.spec,
    toDOM:()=>['span',{class:'writing-link'},0]})
});
interface InlineState {
  src:string;
  pos:number;
  push:(name:string,tag:string,nesting:number)=>{content:string};
}
const tokenizer=defaultMarkdownParser.tokenizer;
tokenizer.inline.ruler.before('escape','formula',(state:InlineState,silent:boolean)=>{
  if(state.src[state.pos]!=='$')return false;
  const match=/^\$(?!\$)(?:\\.|[^$\\\n])+\$/.exec(state.src.slice(state.pos));
  if(!match)return false;
  if(!silent)state.push('formula','',0).content=match[0];
  state.pos+=match[0].length;
  return true;
});
const parser=new MarkdownParser(schema,tokenizer,{
  ...defaultMarkdownParser.tokens,softbreak:{node:'softbreak'},formula:{node:'formula',getAttrs:token=>({source:token.content})}
});
const serializer=new MarkdownSerializer({
  ...defaultMarkdownSerializer.nodes,
  softbreak:state=>state.write('\n'),
  formula:(state,node)=>state.write(node.attrs.source),
  fragment:(state,node)=>{state.write(node.attrs.source);state.closeBlock(node)}
},defaultMarkdownSerializer.marks);

function parseBlock(raw:string,type:string):DocNode {
  // Keep unsupported syntax editable as an isolated piece of source.
  if(['paragraph','heading','blockquote','list','code','hr'].includes(type)
    && (type==='code'||!/(?:\$\$|~~|<\/?[a-zA-Z][^>]*>|\]\[|\[\^|^\s*- \[[ xX]\])/m.test(raw))){
    try{
      const parsed=parser.parse(raw);
      const node=parsed.firstChild;
      if(parsed.childCount===1&&node&&(node.content.size||node.isAtom))return node;
    }catch{ /* Preserve the original text if the two Markdown parsers disagree. */ }
  }
  return schema.nodes.fragment.create({source:raw});
}

// Persistent nodes give untouched paragraphs their original spelling and whitespace,
// including when undo restores an earlier version of a long research note.
export function manuscript(source:string,lexer:(text:string)=>TokensList) {
  const original=new WeakMap<DocNode,{gap:string;raw:string}>();
  const blocks:DocNode[]=[];
  let cursor=0;
  function append(node:DocNode,gap:string,raw:string){
    blocks.push(node);
    original.set(node,{gap,raw});
  }
  function retain(unparsed:string){
    if(unparsed.trim())append(schema.nodes.fragment.create({source:unparsed.trim()}),
      unparsed.slice(0,unparsed.search(/\S/)),unparsed.trim());
    return unparsed.trim()?unparsed.slice(unparsed.trimEnd().length):unparsed;
  }
  for(const token of lexer(source)){
    if(token.type==='space')continue;
    const raw=token.raw.replace(/\n+$/,'');
    if(!raw)continue;
    const start=source.indexOf(raw,cursor);
    if(start<0)break;
    append(parseBlock(raw,token.type),retain(source.slice(cursor,start)),raw);
    cursor=start+raw.length;
  }
  const tail=retain(source.slice(cursor));
  // A trailing paragraph is a place to continue typing after a block equation.
  if(!blocks.length||blocks.at(-1)?.isAtom)blocks.push(schema.nodes.paragraph.create());
  const doc=schema.nodes.doc.create(null,blocks);
  function markdown(current:DocNode){
    if(doc.eq(current))return source;
    let result='';
    current.forEach((node,_,index)=>{
      let item=original.get(node);
      if(!item){
        const raw=serializer.serialize(schema.nodes.doc.create(null,node));
        item={gap:'\n\n',raw};
        original.set(node,item);
      }
      if(!item.raw&&index===current.childCount-1)return;
      if(index>0)result+=item.gap.includes('\n')?item.gap:'\n\n';
      result+=item.raw;
    });
    return result+tail;
  }
  return {doc,markdown};
}
