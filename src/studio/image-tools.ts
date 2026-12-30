const element=(id:string)=>document.getElementById(id)!;
const field=(id:string)=>element(id) as HTMLInputElement;
export async function cropImage(src:string){
  if(!src)throw Error('请等待图片加载完成。');
  const image=new Image();
  image.src=src;
  try{await image.decode()}catch{throw Error('无法读取图片，请刷新后再试。')}
  const panel=element('crop') as HTMLDialogElement;
  const canvas=element('crop-canvas') as HTMLCanvasElement;
  const ratio=field('ratio'),width=field('pixels'),zoom=field('zoom'),x=field('left-focus'),y=field('top-focus');
  const w=image.naturalWidth,h=image.naturalHeight;
  let result:string|null=null;
  let requested=0;
  function draw(){
    const aspect=Number(ratio.value)||w/h;
    const sw=Math.min(w,h*aspect)*100/Number(zoom.value),sh=sw/aspect;
    const max=Math.max(1,Math.floor(Math.min(sw,1920,1920*aspect)+.0001));
    width.max=String(max);
    const pixels=Math.min(max,Math.max(1,Math.round(requested||max)));
    if(document.activeElement!==width)width.value=String(pixels);
    canvas.width=pixels;
    canvas.height=Math.max(1,Math.round(pixels/aspect));
    x.disabled=w-sw<.5;y.disabled=h-sh<.5;
    const ctx=canvas.getContext('2d')!;
    ctx.imageSmoothingQuality='high';
    ctx.drawImage(image,(w-sw)*Number(x.value)/100,(h-sh)*Number(y.value)/100,sw,sh,0,0,pixels,canvas.height);
    element('resolution').textContent=pixels+' × '+canvas.height+' 像素';
  }
  function reset(){
    ratio.value='0';zoom.value='100';x.value=y.value='50';requested=0;draw();
  }
  return new Promise<string|null>(resolve=>{
    panel.oninput=e=>{if(e.target===width)requested=Number(width.value);draw()};
    width.onblur=()=>{width.value=String(canvas.width)};
    element('crop-reset').onclick=reset;
    element('crop-close').onclick=()=>panel.close();
    element('crop-apply').onclick=()=>{
      const data=canvas.toDataURL('image/webp',.9);
      if(data.length>4300000||!data.startsWith('data:image/webp;')){
        element('resolution').textContent='图片过大或格式不支持，请减小宽度。';return;
      }
      result=data;panel.close();
    };
    panel.onclose=()=>{
      canvas.width=canvas.height=1;
      panel.onclose=panel.oninput=width.onblur=null;
      element('crop-reset').onclick=element('crop-apply').onclick=element('crop-close').onclick=null;
      resolve(result);
    };
    reset();panel.showModal();
  });
}

export function action(name:string,fn:()=>void){
  const b=document.createElement('button');
  b.type='button';b.textContent=name;b.onclick=fn;
  return b;
}

export function sortable(row:HTMLElement,controls:HTMLElement,index:number,total:number,move:(from:number,to:number)=>void){
  const previous=action('前移',()=>move(index,index-1));
  const next=action('后移',()=>move(index,index+1));
  previous.disabled=!index;next.disabled=index===total-1;
  if(total<2)return;
  controls.append(previous,next);
  row.draggable=true;
  const type='application/x-quinny-index';
  row.ondragstart=e=>{
    if(!e.dataTransfer)return;
    e.dataTransfer.setData(type,String(index));
    e.dataTransfer.effectAllowed='move';
  };
  row.ondragover=e=>{
    if(e.dataTransfer?.types.includes(type)){e.preventDefault();row.classList.add('drop-target')}
  };
  row.ondragleave=()=>row.classList.remove('drop-target');
  row.ondrop=e=>{
    row.classList.remove('drop-target');
    if(!e.dataTransfer?.types.includes(type))return;
    e.preventDefault();
    const from=Number(e.dataTransfer.getData(type));
    if(Number.isInteger(from)&&from>=0&&from<total&&from!==index)move(from,index);
  };
}
