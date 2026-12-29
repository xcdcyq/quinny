// All artwork uses the same 1086 × 362 coordinates as the engraved shoreline.
type Brush = CanvasRenderingContext2D;
const { sin, cos, pow, max, min } = Math;
const water = new Path2D(
  'M0 235 Q290 233 523 239 Q505 250 545 254 Q607 260 666 269 '+
  'Q752 287 810 275 Q843 291 810 309 Q770 325 835 334 L850 368 H0Z'
);
let wash: HTMLCanvasElement | undefined;
function shoreline() {
  if(wash) return wash;
  wash=document.createElement('canvas');
  wash.width=1086;
  wash.height=362;
  const mask=wash.getContext('2d',{willReadFrequently:true})!;
  wash.addEventListener('contextlost',()=>{wash=undefined},{once:true});
  // Paint the penumbra alone to feather the water into the rocky shallows.
  mask.translate(-1086,0);
  mask.shadowOffsetX=1086;
  mask.shadowBlur=19;
  mask.shadowColor='#000';
  mask.fill(water);
  mask.resetTransform();
  mask.shadowColor='transparent';
  const fade=mask.createLinearGradient(0,312,0,357);
  fade.addColorStop(0,'#000');
  fade.addColorStop(.38,'#000e');
  fade.addColorStop(1,'#0000');
  mask.globalCompositeOperation='destination-in';
  mask.fillStyle=fade;
  mask.fillRect(0,0,1086,362);
  return wash;
}
const daylight = {
  sky:'#ccdad0', far:'#829f99', body:'#588784', shadow:'#305c60', tip:'#a8ccbb',
  foam:'#fff9e7', shade:'#305758', glint:'#ffe8ad'
};
const night = {
  sky:'#384f4f', far:'#36575b', body:'#21424a', shadow:'#0e262f', tip:'#629292',
  foam:'#c4d9ca', shade:'#142e34', glint:'#ffda88'
};

// Distant swells are shorter and flatter in projected space.
const trains = [
  [243, 2, 77, 12], [250, 3.5, 111, 15], [259, 5.5, 137, 19],
  [271, 8, 169, 23], [285, 10, 186, 29], [302, 14, 223, 34],
  [321, 16, 267, 40], [342, 12, 248, 44], [357, 9, 233, 48],
];
const step = 2;
const start = 72;
const profile = new Float32Array(441);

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
  const sea = ctx.createLinearGradient(0,233,0,358);
  sea.addColorStop(0, ink.sky);
  sea.addColorStop(.25, ink.far);
  sea.addColorStop(.82, ink.body);
  sea.addColorStop(1, ink.sky);
  ctx.globalAlpha = .93;
  ctx.fillStyle = sea;
  ctx.fillRect(0,220,960,142);
  ctx.globalAlpha = 1;
  for (const f of flecks) {
    const light = sin(3*time+f.delay*101);
    if (light<0) continue;
    ctx.globalAlpha = light*.78;
    ctx.fillStyle = f.size>.3 ? ink.foam : ink.shade;
    ctx.fillRect(200+f.x*377+sin(time+f.y*10)*4,234+f.y*15,2+f.size*22,.7);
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
    face.lineTo(952,base+depth+14);
    face.lineTo(start,base+depth+14);
    face.closePath();
    ctx.globalAlpha = layer<2 ? .61 : .89;
    ctx.fillStyle = swell;
    ctx.fill(face);

    // Broken lines of reflected sky follow the changing slope, like a woodcut.
    ctx.save();
    ctx.clip(face);
    for (let band=0; band<3; band++) {
      ctx.beginPath();
      for (let j=band;j<flecks.length;j+=3) {
        const f = flecks[j];
        const i = 35 + (Math.floor(f.x*366)+layer*41)%366;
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
  ctx.globalAlpha=1;
  ctx.globalCompositeOperation='destination-in';
  ctx.drawImage(shoreline(),0,0);
  ctx.restore();
  // Receding white water at the reef, then a spray of ballistic droplets.
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = ink.foam;
  ctx.lineCap = 'round';
  for (const [x,y,scale,period] of [[630,264,.42,3.3],[723,275,.44,4.2],[818,298,1,4.8],[957,306,.6,4]]) {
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
      ctx.globalAlpha=(.24+.47*f.size)*(1-u*u);
      ctx.beginPath();
      ctx.ellipse(offset-15,h,2+f.y*(4+surge*4),.8+f.size*(1+surge*3),-.32,0,Math.PI*2);
      ctx.fill();
      if(age<0 || age>1) continue;
      const dx = 25*u+age*(50+u*62);
      const dy = -4*age*(1-age)*(12+56*f.y) - 8;
      ctx.globalAlpha=.93*min(1,(1-age)*3);
      ctx.beginPath();
      ctx.arc(dx,dy,(.8+f.size*2.7)*(1-age*.72),0,Math.PI*2);
      ctx.fill();
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawReflections(ctx:Brush, t:number, x:number, strength:number, dark:boolean) {
  ctx.save();
  ctx.clip(water);
  ctx.fillStyle = dark ? night.glint : daylight.glint;
  for(const f of flecks) {
    const pulse = sin(f.delay*100+3.4*t);
    if(pulse<0) continue;
    const y = 237+114*f.y;
    const offset = (f.x-.5)*(69+f.y*65);
    ctx.globalAlpha = strength*pulse*(1-Math.abs(f.x-.5)*1.5)*.89;
    ctx.fillRect(x+offset+7*sin(t+f.y*12),y+2*sin(t*2+f.size*5),3+20*f.size,.6+f.y*1.1);
  }
  ctx.restore();
}
