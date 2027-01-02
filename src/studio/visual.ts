import { EditorView } from 'prosemirror-view';
import { EditorState, TextSelection, NodeSelection, type Command } from 'prosemirror-state';
import { type Node as DocNode } from 'prosemirror-model';
import { baseKeymap, toggleMark, setBlockType, wrapIn, lift, chainCommands, exitCode } from 'prosemirror-commands';
import { liftListItem, wrapInList, splitListItem } from 'prosemirror-schema-list';
import { history, undo, redo, closeHistory } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import type { TokensList } from 'marked';
import { manuscript, schema } from './manuscript';

const get=<T extends HTMLElement=HTMLElement>(id:string)=>document.getElementById(id) as T;
const input=(id:string)=>get<HTMLInputElement>(id);
const {nodes,marks}=schema;
const preference='quinny.writing';
interface Options {
  lexer:(source:string)=>TokensList;
  render:(root:HTMLElement,source:string)=>void;
  image:(path:string)=>string|undefined;
  insert:(files:File[])=>void;
}

function nodeView(node:DocNode,options:Options){
  const dom=document.createElement(node.isInline?'span':'div');
  dom.className='writing-'+node.type.name;
  dom.contentEditable='false';
  if(node.type===nodes.image){
    const src=options.image(node.attrs.src);
    if(src){
      const image=new Image();
      image.alt=node.attrs.alt||'';
      image.src=src;
      dom.append(image);
    }
    dom.append(document.createTextNode(node.attrs.alt||'点击编辑图片说明'));
    dom.title='编辑图片说明';
  }else{
    options.render(dom,node.attrs.source);
    if(node.isInline&&dom.firstElementChild?.tagName==='P')dom.replaceChildren(...dom.firstElementChild.childNodes);
    if(!dom.textContent?.trim()&&!dom.querySelector('img'))dom.textContent=node.attrs.source;
    dom.title='点击编辑原文';
    for(const anchor of dom.querySelectorAll('a'))anchor.removeAttribute('href');
  }
  return {dom};
}

function ancestor(state:EditorState,name:string){
  const {$from}=state.selection;
  for(let i=$from.depth;i>0;i--)if($from.node(i).type.name===name)return true;
  return false;
}
function linked(state:EditorState,pos:number){
  const $pos=state.doc.resolve(pos);
  const parent=$pos.parent;
  let at=$pos.index(), offset=$pos.start()+parent.childBefore($pos.parentOffset).offset;
  if(!$pos.textOffset){
    if(parent.maybeChild(at)?.marks.some(mark=>mark.type===marks.link))offset=pos;
    else at--;
  }
  const mark=at>=0?marks.link.isInSet(parent.maybeChild(at)?.marks||[]):null;
  if(!mark)return;
  let from=offset,to=offset+parent.child(at).nodeSize;
  for(let i=at-1;i>=0&&mark.isInSet(parent.child(i).marks);i--)from-=parent.child(i).nodeSize;
  for(let i=at+1;i<parent.childCount&&mark.isInSet(parent.child(i).marks);i++)to+=parent.child(i).nodeSize;
  return {mark,from,to};
}

function edit(view:EditorView,options:Options,kind:string,node?:DocNode,position?:number){
  const {state}=view;
  const link=kind==='link'?linked(state,position??state.selection.from):undefined;
  const from=link?.from??position??state.selection.from;
  const to=link?.to??(position!==undefined&&node?position+node.nodeSize:state.selection.to);
  const selected=state.doc.textBetween(from,to,' ');
  const math=kind==='formula',image=kind==='image',url=kind==='link';
  const dialog=get<HTMLDialogElement>('fragment-dialog');
  const label=input('fragment-text'),href=input('fragment-href');
  const code=get<HTMLTextAreaElement>('fragment-code'),display=input('fragment-display');
  const preview=get('fragment-preview'),error=get('fragment-error');
  get('fragment-title').textContent=math?'数学公式':image?'图片说明':url?'文章链接':'编辑 Markdown 片段';
  get('fragment-label').hidden=!image&&!url;
  get('fragment-label').firstElementChild!.textContent=image?'替代文字':'显示文字';
  get('fragment-url').hidden=!url;
  get('fragment-source').hidden=image||url;
  get('fragment-source').firstElementChild!.textContent=math?'LaTeX':'原文';
  get('fragment-type').hidden=!math;
  get('fragment-remove').hidden=!link;
  label.value=image?node?.attrs.alt||'':selected;
  href.value=link?.mark.attrs.href||'';
  const raw=node?.attrs.source||'';
  display.checked=raw.startsWith('$$');
  code.value=math?(raw?raw.slice(display.checked?2:1,display.checked?-2:-1).trim():selected):raw;
  code.placeholder=math?'例如 \\boxed{E=mc^2}':'';
  error.textContent='';
  const source=()=>math?(display.checked?'$$\n'+code.value.trim()+'\n$$':'$'+code.value.trim()+'$'):code.value;
  const update=()=>{
    preview.hidden=image||url||!code.value.trim();
    if(!preview.hidden)options.render(preview,source());
  };
  code.oninput=display.onchange=update;
  update();
  dialog.onclose=()=>{preview.replaceChildren();view.focus()};
  get('fragment-cancel').onclick=()=>dialog.close();
  get('fragment-remove').onclick=()=>{
    view.dispatch(closeHistory(state.tr.removeMark(from,to,marks.link)));
    dialog.close();
  };
  get<HTMLFormElement>('fragment-form').onsubmit=event=>{
    event.preventDefault();
    const tr=state.tr;
    if(image)tr.setNodeMarkup(from,undefined,{...node!.attrs,alt:label.value.trim()});
    else if(url){
      const target=href.value.trim();
      if(!/^(https?:\/\/[^/\s]|mailto:|\/(?!\/)|#)/i.test(target)||/[\s\\]/.test(target)){
        error.textContent='请输入网页地址、邮件链接或以 / 或 # 开头的站内地址。';return;
      }
      const name=label.value.trim()||target;
      if(selected===name&&from!==to)tr.addMark(from,to,marks.link.create({href:target}));
      else tr.replaceRangeWith(from,to,schema.text(name,[marks.link.create({href:target})]));
    }else{
      if(!code.value.trim()){error.textContent='请填写内容。';return}
      if(math&&!display.checked&&/\n/.test(code.value.trim())){error.textContent='多行公式请勾选「独占一行」。';return}
      const type=math&&!display.checked?nodes.formula:nodes.fragment;
      tr.replaceRangeWith(from,to,type.create({source:source()}));
      if(tr.doc.lastChild?.isAtom)tr.insert(tr.doc.content.size,nodes.paragraph.create());
    }
    view.dispatch(closeHistory(tr).scrollIntoView());
    dialog.close();
  };
  dialog.showModal();
  (url&&selected?href:image||url?label:code).focus();
}

export function createWriter(options:Options){
  const editor=get('editor'), body=get<HTMLTextAreaElement>('body'), panel=get('visual');
  const tabs=editor.querySelectorAll<HTMLButtonElement>('[data-writing]');
  const controls=editor.querySelectorAll<HTMLButtonElement>('[data-visual],[data-format]');
  let view:EditorView|undefined,source='',mode='visual';
  try{mode=localStorage.getItem(preference)||mode}catch{}
  if(!['visual','source','split'].includes(mode))mode='visual';
  const active=()=>mode==='visual';
  const commands:Record<string,Command>={
    undo,redo,strong:toggleMark(marks.strong),italic:toggleMark(marks.em),code:toggleMark(marks.code),
    heading:(state,dispatch)=>setBlockType(ancestor(state,'heading')?nodes.paragraph:nodes.heading,{level:2})(state,dispatch),
    quote:(state,dispatch)=>(ancestor(state,'blockquote')?lift:wrapIn(nodes.blockquote))(state,dispatch),
    list:(state,dispatch)=>(ancestor(state,'bullet_list')?liftListItem(nodes.list_item):wrapInList(nodes.bullet_list))(state,dispatch),
    ordered:(state,dispatch)=>(ancestor(state,'ordered_list')?liftListItem(nodes.list_item):wrapInList(nodes.ordered_list))(state,dispatch)
  };
  function highlight(state:EditorState){
    const {from,to,$from,empty}=state.selection;
    const names:Record<string,string>={italic:'em',list:'bullet_list',ordered:'ordered_list',quote:'blockquote'};
    for(const button of controls){
      const action=button.dataset.visual||button.dataset.format!;
      if(action==='undo'||action==='redo'){button.disabled=!commands[action](state);continue}
      const name=names[action]||action;
      const mark=marks[name];
      const pressed=mark?(empty?!!mark.isInSet(state.storedMarks||$from.marks()):state.doc.rangeHasMark(from,to,mark)):ancestor(state,name);
      button.setAttribute('aria-pressed',String(pressed));
    }
  }
  function handle(action:string){
    if(!active()||!view)return false;
    view.focus();
    if(action==='math'||action==='link')edit(view,options,action==='math'?'formula':'link');
    else commands[action]?.(view.state,view.dispatch);
    return true;
  }
  function openNode(view:EditorView,node:DocNode,pos:number){
    const name=node.type.name;
    if(!['image','formula','fragment'].includes(name))return false;
    edit(view,options,name==='fragment'&&/^\$\$[\s\S]+\$\$$/.test(node.attrs.source)?'formula':name,node,pos);
    return true;
  }
  function reset(){
    view?.destroy();
    view=undefined;
    panel.replaceChildren();
    show();
  }
  function sync(){
    if(!active()||(view&&body.value===source))return;
    source=body.value;
    const {doc,markdown}=manuscript(source,options.lexer);
    const state=EditorState.create({doc,plugins:[
      history(),keymap({
        'Mod-z':undo,'Mod-y':redo,'Shift-Mod-z':redo,'Mod-b':commands.strong,'Mod-i':commands.italic,
        'Mod-k':()=>handle('link'),'Shift-Enter':chainCommands(exitCode,(state,dispatch)=>{
          dispatch?.(state.tr.replaceSelectionWith(nodes.hard_break.create()).scrollIntoView());return true
        }),
        Enter:(state,dispatch,v)=>{
          if(v&&state.selection instanceof NodeSelection&&openNode(v,state.selection.node,state.selection.from))return true;
          return splitListItem(nodes.list_item)(state,dispatch);
        }
      }),keymap(baseKeymap)
    ]});
    view?.destroy();
    const render=(node:DocNode)=>nodeView(node,options);
    view=new EditorView(panel,{
      state,scrollMargin:{top:115,left:6,right:6,bottom:32},attributes:{class:'prose',role:'textbox','aria-multiline':'true','aria-label':'可视化正文'},
      nodeViews:{formula:render,fragment:render,image:render},
      handleClickOn(v,_,node,pos,_event,direct){return direct&&openNode(v,node,pos)},
      handleClick(v,pos){
        if(!linked(v.state,pos))return false;
        edit(v,options,'link',undefined,pos);return true;
      },
      handlePaste(v,event){
        const files=Array.from(event.clipboardData?.files||[]).filter(file=>file.type.startsWith('image/'));
        if(files.length)options.insert(files);
        else if(event.clipboardData){
          const raw=event.clipboardData.getData('text/plain');
          if(raw&&!raw.includes('\n')&&!v.state.selection.$from.parent.type.spec.code&&/(\$[^$]+\$|\*\*|\]\(|^#{1,6} )/.test(raw)){
            const {doc}=manuscript(raw,options.lexer);
            if(doc.childCount===1&&doc.firstChild!.type===nodes.paragraph){
              v.dispatch(v.state.tr.replaceSelection(doc.slice(1,doc.content.size-1)).scrollIntoView());return true;
            }
          }
          if(raw&&raw.includes('\n')&&!v.state.selection.$from.parent.type.spec.code){
            const {doc}=manuscript(raw,options.lexer);
            v.dispatch(v.state.tr.replaceSelection(doc.slice(0,doc.content.size)).scrollIntoView());
          }else if(raw)v.dispatch(v.state.tr.insertText(raw).scrollIntoView());
        }
        return true;
      },
      handleDrop(v,event){
        const files=Array.from(event.dataTransfer?.files||[]);
        if(!files.length)return false;
        const drop=v.posAtCoords({left:event.clientX,top:event.clientY});
        if(drop)v.dispatch(v.state.tr.setSelection(TextSelection.near(v.state.doc.resolve(drop.pos))));
        options.insert(files);return true;
      },
      dispatchTransaction(this:EditorView,tr){
        const next=this.state.apply(tr);
        this.updateState(next);
        highlight(next);
        if(tr.docChanged){
          source=body.value=markdown(next.doc);
          body.dispatchEvent(new Event('input',{bubbles:true}));
        }
      }
    });
    highlight(state);
  }
  function show(){
    editor.dataset.writing=mode;
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab.dataset.writing===mode));
    panel.hidden=!active();
    body.hidden=active();
    body.required=!active()&&input('kind').value!=='research';
    for(const button of controls){
      if(button.dataset.visual)button.hidden=!active();
      button.removeAttribute('aria-pressed');
    }
    sync();
    if(active()&&view)highlight(view.state);
  }
  tabs.forEach(tab=>tab.onclick=()=>{
    const top=tab.getBoundingClientRect().top;
    mode=tab.dataset.writing!;
    try{localStorage.setItem(preference,mode)}catch{}
    show();
    window.scrollBy(0,tab.getBoundingClientRect().top-top);
  });
  for(const button of controls)if(button.dataset.visual)button.onclick=()=>handle(button.dataset.visual!);
  body.addEventListener('input',()=>sync());
  function images(paths:string[]){
    if(!active()||!view)return false;
    const blocks=paths.map(src=>nodes.paragraph.create(null,nodes.image.create({src,alt:'图片说明'})));
    const content=nodes.doc.create(null,[...blocks,nodes.paragraph.create()]);
    const tr=view.state.tr.replaceSelection(content.slice(0,content.content.size));
    view.dispatch(closeHistory(tr).scrollIntoView());
    return true;
  }
  function note(title:string,href:string){
    if(!active()||!view)return false;
    const {state}=view;
    const {from,to}=state.selection;
    const mark=marks.link.create({href});
    const tr=from===to?state.tr.replaceSelectionWith(schema.text(title,[mark]),false):state.tr.addMark(from,to,mark);
    view.dispatch(closeHistory(tr).scrollIntoView());
    view.focus();return true;
  }
  return {handle,images,note,reset,focus:()=>active()?view?.focus():body.focus()};
}
