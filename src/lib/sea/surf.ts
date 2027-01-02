// Match the two headland paintings. Leave the rocks and tidal pools exposed.
type Brush = CanvasRenderingContext2D;
const { sin, cos, pow, max, min } = Math;
export const water = new Path2D(
  'M-12 310 H315 L285 334 Q321 342 383 340 L368 359 '+
  'Q451 367 527 358 L518 378 Q589 386 670 384 L638 405 591 422 '+
  'Q575 392 532 430 L587 440 573 461 H-12Z'
);
let wash: HTMLCanvasElement | undefined;
function shoreline() {
  if(wash) return wash;
  wash=document.createElement('canvas');
  wash.width=887;
  wash.height=444;
  const mask=wash.getContext('2d',{willReadFrequently:true})!;
  wash.addEventListener('contextlost',()=>{wash=undefined},{once:true});
  // Paint the penumbra alone to feather the water into the rocky shallows.
  mask.translate(-887,0);
  mask.shadowOffsetX=887;
  mask.shadowBlur=9;
  mask.shadowColor='#000';
  mask.fill(water);
  return wash;
}
const daylight = {
  sky:'#63b4dd', far:'#228bbb', body:'#1588a7', shadow:'#075882', tip:'#69d7c9',
  foam:'#fffcec', shade:'#0b547e', glint:'#fff0a9'
};
const night = {
  sky:'#1d5680', far:'#0a3672', body:'#044878', shadow:'#031b42', tip:'#2583a6',
  foam:'#a2d8ff', shade:'#0b2344', glint:'#ffda88'
};

// Distant swells are shorter and flatter in projected space.
const trains = [
  [317, 1.1, 77, 11], [322, 1.8, 112, 15], [331, 2.6, 136, 18],
  [341, 3.4, 155, 21], [354, 5.3, 177, 24], [367, 6.2, 165, 27],
  [381, 7.7, 210, 31], [399, 9, 238, 35], [418, 10, 230, 38],
  [436, 12, 263, 43], [456, 14, 265, 47],
];
const step = 2;
const start = -4;
const profile = new Float32Array(360);

function noise(id:number) {
  const n = sin(id*72.771 + 1.785)*98431.126;
  return n - Math.floor(n);
}
const flecks = Array.from({length:148}, (_,i) => ({
  x:noise(i), y:noise(i+1209), size:noise(i+478), delay:noise(i+66)
}));

export function drawSurf(ctx:Brush, time:number, dark:boolean) {
  const ink = dark ? night : daylight;
  ctx.save();
  ctx.lineCap = 'round';
  const sea = ctx.createLinearGradient(0,307,0,444);
  sea.addColorStop(0, ink.sky);
  sea.addColorStop(.25, ink.far);
  sea.addColorStop(.82, ink.body);
  sea.addColorStop(1, ink.sky);
  ctx.globalAlpha = .6;
  ctx.fillStyle = sea;
  ctx.fillRect(0,304,887,144);
  ctx.globalAlpha = 1;
  for (const f of flecks) {
    const light = sin(3*time+f.delay*101);
    if (light<0) continue;
    ctx.globalAlpha = light*.78;
    ctx.fillStyle = f.size>.3 ? ink.foam : ink.shade;
    ctx.fillRect(f.x*315+sin(time+f.y*10)*4,310+f.y*15,2+f.size*17,.7);
  }

  trains.forEach(([base,height,length,speed],layer) => {
    const k = 2*Math.PI/length;
    const travel = time*speed;
    const drift = 2.3*sin(time*.88+layer*2.15);
    const depth = 8 + height*1.55;
    const swell = ctx.createLinearGradient(0,base-height,0,base+depth);
    swell.addColorStop(0, ink.tip);
    swell.addColorStop(.26, layer<3 ? ink.far : ink.body);
    swell.addColorStop(.58, layer<3 ? ink.body : ink.shadow);
    swell.addColorStop(.96, ink.tip);
    const ridge = new Path2D();
    // Sum travelling waves. The second harmonic steepens the windward face.
    for(let i=0;i<profile.length;i++){
      const x = start+i*step;
      const a = (x-travel)*k + layer*3.71;
      const b = (x+travel*.57)*k*1.71 + layer*1.36;
      const elevation = .64*cos(a)+.19*cos(2*a+.54)+.29*cos(b)+.14*sin(a*2.8+b);
      const ripple = sin(.34*x-time*2+layer*3)+.54*cos(.87*x+time*3+layer);
      const y = profile[i] = base + drift*min(1,height/6) - height*elevation + min(.78,height*.12)*ripple;
      if(i===0) ridge.moveTo(x,y); else ridge.lineTo(x,y);
    }
    const face = new Path2D(ridge);
    face.lineTo(start+(profile.length-1)*step,base+depth+14);
    face.lineTo(start,base+depth+14);
    face.closePath();
    ctx.globalAlpha = layer<2 ? .61 : .89;
    ctx.fillStyle = swell;
    ctx.fill(face);

    // Short brush strokes of reflected sky follow the changing slope.
    ctx.save();
    ctx.clip(face);
    for (let band=0; band<3; band++) {
      ctx.beginPath();
      for (let j=band;j<flecks.length;j+=3) {
        const f = flecks[j];
        const i = (Math.floor(f.x*340)+layer*41)%340;
        const y = 1 + f.y*depth*.76;
        const x = start+i*step + sin(time+f.x*10)*3;
        const span = 3 + Math.floor(f.size*14);
        const offset = sin((x-travel)*k)*y*.62;
        ctx.moveTo(x,profile[i]+y);
        ctx.quadraticCurveTo(x+span+offset,profile[i+(span>>1)]+y+drift*.4,x+2*span,profile[i+span]+y*1.24);
      }
      ctx.lineWidth = [.74,1.15,.8][band];
      ctx.globalAlpha = [.45,.36,.52][band];
      ctx.strokeStyle = [ink.foam,ink.shade,ink.tip][band];
      ctx.stroke();
    }
    ctx.restore();
    ctx.strokeStyle = ink.foam;
    ctx.globalAlpha = .66;
    ctx.lineWidth = .55+height*.042;
    ctx.stroke(ridge);
    ctx.beginPath();
    for(let i=1;i<profile.length-3;i++) {
      const x = start+step*i;
      const breaking = (base-profile[i])/height;
      if(breaking<.28) continue;
      const depth = (breaking-.25)*height;
      const foam = (.52+.4*sin(x*1.04-time*2.9+layer)+.23*cos(x*.22+time))*depth;
      ctx.moveTo(x,profile[i]-.2*foam);
      ctx.quadraticCurveTo(x+2,profile[i]+.09*foam,x+5+foam*.39,profile[i+2]+foam*.38);
    }
    ctx.globalAlpha = .82;
    ctx.lineWidth = 1.05;
    ctx.stroke();
  });
  // Preserve the pigments of the water beneath the travelling crests.
  ctx.globalAlpha=dark ? .46 : .52;
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(shoreline(),0,0);
  ctx.restore();
  ctx.save();
  ctx.clip(water);
  ctx.fillStyle=dark?'#a4ceff':'#fffcec';
  for(const f of flecks){
    const glint=max(0,cos(time*(2+f.delay)+f.x*49))**5;
    const x=f.x*645+sin(time*1.1+f.y*5)*5;
    const y=312+f.y*131+sin(time*1.6+f.delay*8)*f.y*2;
    ctx.globalAlpha=glint*.86;
    ctx.fillRect(x,y,1+f.size*11,.45+f.y);
    if(glint>.64 && f.delay>.62) ctx.fillRect(x+1,y-2,1,5);
  }
  ctx.restore();
  // Receding white water at the reef, then a spray of ballistic droplets.
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = ink.foam;
  ctx.lineCap = 'round';
  for (const [x,y,scale,period] of [[288,335,.35,4.1],[377,355,.48,4.6],[523,368,.57,4.8],[532,427,.46,4]]) {
    const phase = (time + x/23)%period;
    const surge = pow(max(0,sin(Math.PI*phase/2.6)),3);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(scale,scale);
    ctx.lineWidth=1.2;
    for (const f of flecks) {
      const age = (phase-f.delay*.52)/1.75;
      const u = f.x*2-1;
      const offset = u*67 + 7*sin(time*1.8+f.size*6);
      const h = -offset*.33 + 3*sin(offset*.08+time*2)+14*(f.y-.5) - 8*surge;
      ctx.globalAlpha=(.21+.42*f.size)*(1-u*u);
      ctx.beginPath();
      ctx.ellipse(offset-15,h,2+f.y*(4+surge*4),.8+f.size*(1+surge*3),-.32,0,Math.PI*2);
      ctx.fill();
      if(age<0 || age>1) continue;
      const dx = 25*u+age*(50+u*62);
      const dy = -4*age*(1-age)*(12+56*f.y) - 8;
      ctx.globalAlpha=.9*min(1,(1-age)*3,age*10);
      ctx.beginPath();
      ctx.arc(dx,dy,(.8+f.size*2.7)*(1-age*.72),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawReflections(ctx:Brush, t:number, origin:{x:number;y:number}, slope:number, strength:number, dark:boolean) {
  if(strength<=0) return;
  ctx.save();
  ctx.clip(water);
  ctx.fillStyle = dark ? night.glint : daylight.glint;
  for(const f of flecks) {
    const pulse = sin(f.delay*100+3.4*t);
    if(pulse<0) continue;
    const y = 309+135*f.y;
    const x = origin.x + (y-origin.y)*slope;
    const offset = (f.x-.5)*(53+f.y*48);
    ctx.globalAlpha = strength*pulse*(1-Math.abs(f.x-.5)*1.5)*.89;
    ctx.fillRect(x+offset+7*sin(t+f.y*12),y+2*sin(t*2+f.size*5),3+20*f.size,.6+f.y*1.1);
  }
  ctx.restore();
}
