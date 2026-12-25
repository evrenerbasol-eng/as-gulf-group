'use strict';
const byId = id => document.getElementById(id);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp = (v,a=0,b=1) => Math.max(a,Math.min(b,v));
const lerp=(a,b,k)=>a+(b-a)*k;
const wrap=(v,n=6)=>((v%n)+n)%n;
const scene=byId('scene'), art=byId('art'), panebox=byId('panes'), liner=byId('orbit');
const spark=byId('spark'), sparks=spark.getContext('2d');
const cards=[], maps=[], windows=[];
const narrow=matchMedia('(max-aspect-ratio: 9/10), (max-width: 670px) and (orientation: portrait)');
let lastView=-1, vis=true;
let cam, webgl, world, width=1456,height=819, pos=0, goal=0, sel=0, drag=null, avoidClick=0, dirty=true, t0=0, playRaf=0;
const glCards=[], images=[], dots=[], motes=Array.from({length:320},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
const quad=[
  [[122,278],[544,364],[520,635],[62,593]],
  [[890,349],[1352,264],[1336,624],[851,636]],
  [[146,291],[444,344],[432,533],[115,506]],
  [[977,354],[1316,291],[1297,556],[956,573]]
];
const rearL=[[11,134],[200,215],[182,405],[-26,363]], rearR=[[1263,198],[1494,121],[1498,342],[1234,400]];
function lerpQuad(a,b,t){return a.map((v,i)=>v.map((c,j)=>lerp(c,b[i][j],t)))}
function xy(q,u,v){return [0,1].map(j=>lerp(lerp(q[0][j],q[1][j],u),lerp(q[3][j],q[2][j],u),v))}
function fromURL(src){return new Promise((resolve,reject)=>{const im=new Image();im.onload=()=>resolve(im);im.onerror=reject;im.src=src})}
function newCanvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function getPixels(img){const c=newCanvas(img.width,img.height),g=c.getContext('2d');g.drawImage(img,0,0);return g.getImageData(0,0,c.width,c.height).data}
function labelTechnology(g,n,pix){
 // Restore only the short baked caption, sampling the glass right above and below each column.
 const [x0,y0,x1,y1]=n===1?[47,383,232,438]:[29,260,155,301];
 const {width:w,height:h,data:p}=pix;
 for(let x=x0;x<x1;x++){
  const a=(y0*w+x)*4,b=(y1*w+x)*4;
  for(let y=y0+1;y<y1;y++){
   const k=(y*w+x)*4,t=(y-y0)/(y1-y0);
   const fade=clamp(Math.min(x-x0,x1-x,y-y0,y1-y)/4);
   for(let ch=0;ch<3;ch++)p[k+ch]=lerp(p[k+ch],lerp(p[a+ch],p[b+ch],t),fade);
  }
 }
 g.putImageData(pix,0,0,x0,y0,x1-x0,y1-y0);
 g.save();g.scale(w/720,h/492);
 g.font='300 47px Outfit, sans-serif';g.fillStyle='#fffff9';
 g.shadowColor='rgba(0,8,6,.92)';g.shadowBlur=5*w/720;g.shadowOffsetY=1;
 g.fillText(sectors[1].name,46,444,551);g.restore();
}
// Project just the approved glass surfaces into neutral UV space.
function surface(n,buf){
 const w=n>1?486:720,h=n>1?332:492,c=newCanvas(w,h),g=c.getContext('2d'),pix=g.createImageData(w,h),p=pix.data,q=quad[n];
 for(let y=0,idx=0;y<h;y++){
  const l=xy(q,0,(y+.5)/h),r=xy(q,1,(y+.5)/h);
  for(let x=0;x<w;x++,idx+=4){
   const u=(x+.5)/w,X=lerp(l[0],r[0],u)-.5,Y=lerp(l[1],r[1],u)-.5;
   const a=Math.floor(X),b=Math.floor(Y),s=(a+b*1456)*4,fx=X-a,fy=Y-b;
   for(let k=0;k<3;k++)p[idx+k]=lerp(lerp(buf[s+k],buf[s+k+4],fx),lerp(buf[s+k+5824],buf[s+k+5828],fx),fy);
   p[idx+3]=255;
  }
 }
 g.putImageData(pix,0,0);
 if(n===1||n===3)labelTechnology(g,n,pix);
 g.globalCompositeOperation='destination-in';
 g.beginPath();g.roundRect(0,0,w,h,h*.104);g.fill();g.globalCompositeOperation='source-over';return c;
}
function customCard(s,i,back=false){
 const c=newCanvas(720,492),g=c.getContext('2d');
 g.drawImage(maps[i%2],0,0);g.save();g.beginPath();g.roundRect(15,13,690,463,42);g.clip();
 g.fillStyle='#071512';g.fillRect(0,0,720,492);
 g.drawImage(images[2],s.art%2*627+2,Math.floor(s.art/2)*418+2,623,414,12,11,696,back?467:454);if(back){g.fillStyle='#0316123d';g.fillRect(0,0,720,492);g.restore();return c}
 let veil=g.createLinearGradient(0,210,0,475);veil.addColorStop(0,'rgba(0,8,6,0)');veil.addColorStop(.55,'rgba(1,13,10,.46)');veil.addColorStop(.8,'#071510');veil.addColorStop(1,'#091914');
 g.fillStyle=veil;g.fillRect(0,0,720,492);veil=g.createLinearGradient(48,0,420,492);veil.addColorStop(0,'rgba(255,226,171,.10)');veil.addColorStop(.37,'rgba(246,244,230,.04)');veil.addColorStop(.375,'rgba(0,3,4,.03)');veil.addColorStop(1,'rgba(0,18,12,.07)');g.fillStyle=veil;g.fillRect(0,0,720,492);
 g.fillStyle='#fffff9';g.font='300 '+(s.id==='construction'?42:51)+'px Outfit, sans-serif';g.fillText(s.name,45,436,562);
 g.lineWidth=2.8;g.strokeStyle='white';g.beginPath();g.moveTo(638,417);g.lineTo(680,417);g.moveTo(659,396);g.lineTo(659,438);g.stroke();g.restore();return c;
}
function make3D(){
 try{
 const r=new THREE.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
 world=new THREE.Scene();cam=new THREE.PerspectiveCamera(37,1,1,4500);cam.position.z=1500;
 r.setClearColor(0x000000,0);r.setPixelRatio(Math.min(devicePixelRatio,2));r.domElement.className='web';panebox.prepend(r.domElement);
 const ts=maps.map(c=>{const t=new THREE.CanvasTexture(c);t.anisotropy=Math.min(6,r.capabilities.getMaxAnisotropy());return t});
 cards.forEach((b,i)=>{
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1,16,12),new THREE.ShaderMaterial({
 depthWrite:false,side:THREE.DoubleSide,transparent:true,
 uniforms:{picture:{value:ts[i<2?i:i+2]},sidepic:{value:ts[8+i]},fade:{value:0},small:{value:0},progress:{value:0},light:{value:-2},hot:{value:0}},
 vertexShader:'varying vec2 t;void main(){t=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 t;uniform sampler2D picture;uniform sampler2D sidepic;uniform float progress,fade,small,light,hot;
 float hash(vec2 v){return fract(sin(dot(v,vec2(137.1,299.7)))*43758.5453);}
 void main(){float u=hash(floor(t*vec2(77.,52.)))*.68+.32*(1.-t.y);
 float p=smoothstep(u-.11,u+.05,progress);if(p<.001)discard;
 vec4 color=mix(texture2D(picture,t),texture2D(sidepic,t),small);
 float edge=min(min(t.x,1.-t.x)*1.48,min(t.y,1.-t.y));
 float l=exp(-42.*abs(t.x+.22*t.y-light))*(.05+.84*exp(-edge*58.));
 color.rgb+=vec3(1.,.8,.48)*(l+.48*(1.-p)+hot*.25*exp(-edge*42.));
 color.rgb*=1.+.09*hot;gl_FragColor=vec4(color.rgb,color.a*fade*p);}`
 }));mesh.frustumCulled=false;mesh.material.forceSinglePass=true;world.add(mesh);glCards.push(mesh);
 });
 webgl=r;
 }catch(e){webgl=null;panebox.querySelector('.web')?.remove();cards.forEach((b,i)=>{const c=maps[i<2?i:i+2];b.append(c);c.className='flat'})}
}
function renderPanel(i,q,opacity,z,small,intro,time){
 const btn=cards[i],hot=btn.matches(':hover,:focus-visible')&&drag===null;
 if(opacity<.04){btn.style.visibility='hidden';if(webgl)glCards[i].visible=false;return}
 btn.style.visibility='visible';
 const left=Math.min(...q.map(a=>a[0])),right=Math.max(...q.map(a=>a[0])),top=Math.min(...q.map(a=>a[1])),bottom=Math.max(...q.map(a=>a[1]));
 btn.style.cssText='visibility:visible;left:'+left+'px;top:'+top+'px;width:'+(right-left)+'px;height:'+(bottom-top)+'px;z-index:'+Math.round(100+z*60)+';opacity:'+(webgl?1:opacity*intro)+';clip-path:polygon('+q.map(p=>(p[0]-left)+'px '+(p[1]-top)+'px').join(',')+')';
 if(webgl){
  const m=glCards[i],uni=m.material.uniforms;m.visible=!btn.classList.contains('lifted');m.renderOrder=Math.round(100+z*60);
  uni.progress.value=intro*1.12;uni.small.value=small;uni.fade.value=opacity;uni.light.value=((glassTime*.000077+i*.31)%1)*5.4-2;uni.hot.value=hot?1:0;
  const attr=m.geometry.attributes.position;
  for(let k=0;k<attr.count;k++){
   const u=k%17/16,v=Math.floor(k/17)/12;
   const X=lerp(lerp(q[0][0],q[1][0],u),lerp(q[3][0],q[2][0],u),v);
   const Y=lerp(lerp(q[0][1],q[1][1],u),lerp(q[3][1],q[2][1],u),v);
   const d=z*320+ (u-.5)*(q[0][0]+q[1][0]-width)*.11;
   attr.setXYZ(k,(X-width/2)*(1-d/1500),(height/2-Y)*(1-d/1500),d);
  }
  attr.needsUpdate=true;
 }else{
  const w=right-left,h=bottom-top;const pts=q.map(p=>[p[0]-left,p[1]-top]),[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=pts;
  const dx=x0-x1+x2-x3,dy=y0-y1+y2-y3,a=x1-x2,b=x3-x2,c=y1-y2,d=y3-y2;
  const g=(dx*d-b*dy)/(a*d-b*c),f=(a*dy-dx*c)/(a*d-b*c);
  btn.firstElementChild.style.transform='matrix3d('+[(x1-x0+g*x1)/w,(y1-y0+g*y1)/w,0,g/w,(x3-x0+f*x3)/h,(y3-y0+f*y3)/h,0,f/h,0,0,1,0,x0,y0,0,1].join(',')+')';
 }
}
function resizeStage(){
 if(!scene.clientWidth)return;
 width=art.clientWidth;height=art.clientHeight;
 if(webgl){webgl.setSize(width,height,false);cam.aspect=width/height;cam.fov=2*Math.atan(height/3000)*180/Math.PI;cam.updateProjectionMatrix()}
 spark.width=width;spark.height=height;dirty=true;wake();
}
function layout(time){
 const mobile=narrow.matches, end=clamp((time-t0-70)/950);
 const intro=reduceMotion?1:1-(1-end)**1.5;
 const side=bias,cycle=pos-side;
 if(mobile!==scene.classList.contains('portrait'))scene.classList.toggle('portrait',mobile);
 const scx=width/1456, scy=height/819;
 const aspectFactor=clamp((width/height)/(16/9),.84,1.09);
 const L=lerpQuad(quad[0],quad[2],side),R=lerpQuad(quad[3],quad[1],side);
 const slots=[L,R,rearR,[[979,175],[1134,150],[1134,295],[975,281]],[[316,150],[477,175],[477,281],[316,295]],rearL];
 const al=[1,1,1,0,0,1],zlist=[1-side*.36,.64+side*.36,-.38,-1,-1,-.38];
 sparks.clearRect(0,0,width,height);
 for(let i=0;i<6;i++){
 const f=wrap(i-cycle),j=Math.floor(f),nn=(j+1)%6,frac=f-j,rem=.36*frac+.64*smooth(frac);
 let q=lerpQuad(slots[j],slots[nn],rem),z=lerp(zlist[j],zlist[nn],rem),opacity=lerp(al[j],al[nn],rem);
 let small=smooth(clamp((.14-z)*6));
 if(mobile){
   const rel=wrap(i-pos+3)-3,r=Math.abs(rel);
   const W=Math.min(.72*width,.48*height),H=W*.685,amount=1-.23*Math.min(1,r);
   const X=width/2+rel*W*1.008,Y=height*.649-40*Math.min(r,1);
   q=[[X-W*.50*amount,Y-H*.47*amount],[X+W*.5*amount,Y-H*.52*amount],[X+W*.485*amount,Y+H*.48*amount],[X-W*.515*amount,Y+H*.5*amount]];
   z=1-r;opacity=clamp(1.9-r);small=clamp((r-.5)*2);
 }else{
   if(j===0&&rem>0){
     const arc=Math.sin(Math.PI*rem), center=xy(q,.5,.5);
     q=q.map(([x,y])=>[x+(x-center[0])*.16*arc,y+(y-center[1])*.105*arc+55*arc]);
     z+=arc*.26;
   }
   const cy=q.reduce((a,p)=>a+p[1],0)/4;
   q=q.map(p=>[p[0]*scx,(cy+(p[1]-cy)*aspectFactor)*scy]);
 }
 windows[i]=q;
 renderPanel(i,q,opacity,z,small,intro,time);
 if(intro<1&&opacity>.1){
   for(let m=0;m<120;m++){
    const [u,v,life,w]=motes[(i*66+m)%320],rise=clamp(intro*1.7-life*.7);
    const [x,y]=xy(q,u,v);
    if(!rise||rise>.99)continue;
    const a=Math.sin(rise*Math.PI)*opacity;const d=(1-rise)**2;
    sparks.fillStyle='rgba(255,227,181,'+a+')';const size=1+3*w;
    sparks.fillRect(x+(life-.5)*d*width*.23,y+(w-.5)*d*height*.41,size,size)
   }
 }
 }
 if(webgl)webgl.render(world,cam);
 const index=wrap(Math.round(pos));if(index!==lastView){
 lastView=sel=index;byId('number').textContent=pad(index+1);
 dots.forEach((el,i)=>{el.setAttribute('aria-current',i===index?'true':'false');cards[i].tabIndex=i===index?0:-1});
 }
}
let lastTick=0, rendered=0, glassTime=0, sceneHeld=false, idleAfter=0;
let bias=0, aimBias=0, promotion=null, idleSpeed=0;
let gaze=0, gazeSpeed=0, glance=null, glanceIn=0, lastPointer=null;
let smallLooks=1, lookTarget=null;
let pointerStart=null;
const smooth=t=>t*t*(3-2*t);
const sideAt=n=>{const s=wrap(n,2);return s<=1?s:2-s};
function stopIdle(ms=3000){
 idleAfter=performance.now()+ms;idleSpeed=0;
}
function holdScene(hold){
 if(hold===sceneHeld)return;
 sceneHeld=hold;
 scene.classList.toggle('held',hold);
 if(hold){promotion=null;glance=null;lookTarget=null;gazeSpeed=0}
 else{lastTick=performance.now();stopIdle(2600);dirty=true;wake()}
}
// A quiet shift, a held look and an occasional sweep. Keep the pauses
// separate from the orbital clock so a passing mouse never cuts a turn.
function noticePanel(){
 const side=gaze<48?1:-1;
 const crossing=!narrow.matches&&gaze>60&&wrap(pos-bias,1)>.22&&wrap(pos-bias,1)<.63;
 let to,ms;
 const wide=smallLooks===0;
 if(wide){
   to=side>0?96:0;
   // The central part of the turn plays close to the original 24 fps.
   ms=Math.max(3500,Math.abs(to-gaze)*(54+Math.random()*4));
   glanceIn=2100+Math.random()*1400;
   smallLooks=1+Math.floor(Math.random()*2);
 }else{
   const nearEdge=Math.min(gaze,96-gaze)<9;
   const direction=nearEdge||crossing?side:-side;
   const distance=nearEdge?11+Math.random()*2:6+Math.random()*3;
   to=Math.round(clamp(gaze+direction*distance,0,96));
   ms=(crossing?3400:4000)+Math.random()*450;
   glanceIn=1300+Math.random()*1050;
   smallLooks--;
 }
 glance={from:gaze,to,ms,wide,age:0};
}
function sweepEase(t){
 // Integrate a smooth velocity ramp at each end. No speed jump on
 // departure, at cruise speed or on arrival.
 const ramp=.22, u=Math.min(t,1-t);
 const x=u/ramp;
 const d=(u<ramp?ramp*x*x*x*(1-.5*x):u-ramp*.5)/(1-ramp);
 return t<=.5?d:1-d;
}
function trackLook(end,lag=0){
 glance=null;smallLooks=1;glanceIn=0;
 if(lag)gazeSpeed=0;
 lookTarget={end,lag};
}
function followLook(dt){
 const {end,lag}=lookTarget;
 if(lag){
   // Scroll and pointer input track the user's latest position directly.
   // Start at the displayed angle, independent of the idle orbit's phase.
   const next=lerp(gaze,end,1-Math.exp(-dt/lag));
   const done=reduceMotion||Math.abs(next-end)<.04;
   const frame=done?end:next;
   if(portrait.draw(frame,done?null:end)||reduceMotion){
     gaze=frame;
     if(done)lookTarget=null;
   }
   return;
 }
 // Keep the existing damped turn for the navigation controls.
 const rate=30;
 const seconds=dt/1000, omega=12, limit=2*rate/omega;
 const gap=clamp(gaze-end,-limit,limit);
 const impulse=(gazeSpeed+omega*gap)*seconds, decay=Math.exp(-omega*seconds);
 let next=clamp(gaze-gap+(gap+impulse)*decay,0,96);
 const speed=(gazeSpeed-omega*impulse)*decay;
 const finished=reduceMotion||(Math.abs(next-end)<.015&&Math.abs(speed)<.18);
 if(finished)next=end;
 if(portrait.draw(next)||reduceMotion){
   gaze=next;gazeSpeed=finished?0:speed;
   if(finished)lookTarget=null;
 }
}
function updateGaze(dt,quiet){
 if(lookTarget){followLook(dt);return}
 if(!glance&&quiet){
   glanceIn-=dt;
   if(glanceIn<=0)noticePanel();
 }
 if(!glance){portrait.draw(gaze);return}
 const age=Math.min(glance.ms,glance.age+dt);
 const t=age/glance.ms;
 const f=lerp(glance.from,glance.to,glance.wide?sweepEase(t):(.5-.5*Math.cos(Math.PI*t)));
 if(!portrait.draw(f))return;
 gazeSpeed=(f-gaze)*1000/dt;
 gaze=f;glance.age=age;
 if(t===1){glance=null;gazeSpeed=0}
}
function faceFor(index){
 if(narrow.matches)return sideAt(index);
 const center=windows[index]?.reduce((sum,v)=>sum+v[0],0)/4;
 if(center!=null&&cards[index].style.visibility!=='hidden')return center<width*.5?0:1;
 const slot=wrap(index-(pos-bias)+2.5)-2.5;
 return slot<.5?0:1;
}
function promote(i){
 if(sceneHeld||drag||byId('home').hidden)return;
 const face=faceFor(i);
 const dest=pos+wrap(i-pos+3)-3;
 const travel=Math.abs((dest-face)-(pos-bias));
 const gazeGap=Math.abs(gaze-face*96);
 const ms=reduceMotion?0:Math.min(1420,Math.max(180,Math.min(1,Math.abs(dest-pos))*690,travel*870,Math.abs(face-bias)*690,gazeGap*13.4));
 stopIdle();
 goal=dest;aimBias=face;lookTarget=null;
 promotion={index:i,scrollOrigin:scrollY,from:pos,fromBias:bias,age:0,ms,landed:0};
 // A selection gets a short acknowledgement. Never squeeze the entire
 // four-second shot into the time it takes a panel to come forward.
 const to=gaze+clamp(face*96-gaze,-ms*.019,ms*.019);
 glance=reduceMotion?null:{from:gaze,to,age:0,ms,wide:false};
 smallLooks=1;glanceIn=0;
 dirty=true;wake();
}
function cancelPromotion(){
 if(!promotion)return;
 promotion=null;glance=null;goal=pos;aimBias=bias;stopIdle();
}
function tick(t){
 playRaf=0;
 if(!vis||!cards.length||!maps.length||document.hidden||byId('home').hidden)return;
 if(sceneHeld){if(dirty){layout(t);dirty=false}return}
 const dt=clamp(t-lastTick,1,60);lastTick=t;
 const moving=Math.abs(goal-pos)>.0004||Math.abs(aimBias-bias)>.0004;
 const idle=!reduceMotion&&!promotion&&!drag&&!moving&&t>idleAfter&&t>t0+1450&&scrollY<=byId('track').offsetHeight-innerHeight+1;
 const still=!idle&&!drag&&!promotion&&!moving&&!lookTarget&&t>t0+1150;
 if(!still)glassTime+=dt;
 scene.classList.toggle('resting',still||reduceMotion);
 if(promotion){
   const move=promotion;
   move.age+=dt;
   const t1=move.ms?smooth(clamp(move.age/move.ms)):1;
   pos=lerp(move.from,goal,t1);bias=lerp(move.fromBias,aimBias,t1);
   if(t1===1){pos=goal;bias=aimBias;move.landed+=dt}
 }else if(idle){
   // One uninterrupted revolution in about eighty seconds. If the last card
   // was on the right, carry it across the front before advancing the count.
   idleSpeed=lerp(idleSpeed,1,1-Math.exp(-dt/900));
   let ds=dt*idleSpeed/13600;
   if(!narrow.matches&&bias>0){const step=Math.min(bias,ds);bias-=step;ds-=step}
   pos+=ds;goal=pos;aimBias=bias;
 }else{
   const k=reduceMotion||!moving?1:1-Math.exp(-dt/(drag?47:107));
   pos=lerp(pos,goal,k);bias=lerp(bias,aimBias,k);
 }
 updateGaze(dt,idle);
 if(promotion||moving||dirty||t-t0<1150||(!still&&t-rendered>=15)){
   layout(t);dirty=false;rendered=t;
 }
 if(promotion&&promotion.landed>=(reduceMotion?0:90)){
   const i=promotion.index;promotion=null;presentCard(i);
   return;
 }
 if(!reduceMotion||moving||promotion||t-t0<1140)wake();
}
function wake(){if(!playRaf&&vis&&!document.hidden)playRaf=requestAnimationFrame(tick)}
function target(x,side=sideAt(x),source='control'){
 if(sceneHeld)return;
 cancelPromotion();stopIdle();
 goal=x;aimBias=side;
 if(source==='scroll')trackLook(side*96,107);
 else if(source==='control')trackLook(side*96);
 dirty=true;wake();
}
function step(d){goTo(wrap(Math.round(goal)+d))}
function goTo(i){target(goal+wrap(i-goal+3)-3,faceFor(i))}
function scrollSet(progress){
 if(sceneHeld||drag||!vis||byId('home').hidden)return;
 if(promotion&&Math.abs(scrollY-promotion.scrollOrigin)<2)return;
 if(progress<.00001&&window.scrollY>1)return;
 // Use the equivalent carousel position in the nearest revolution.
 pointerStart=null;
 target(progress+6*Math.round((pos-progress)/6),progress,'scroll');
}
scene.addEventListener('pointermove',e=>{
 if(e.pointerType!=='mouse'||drag||sceneHeld||promotion)return;
 if(lastPointer&&lastPointer[0]===e.clientX&&lastPointer[1]===e.clientY)return;
 lastPointer=[e.clientX,e.clientY];stopIdle();
 if(reduceMotion||e.buttons||e.target.closest('#controls')){pointerStart=null;return}
 // A deliberate sideways move follows the pointer. Ignore entry, jitter
 // and vertical moves so the wheel retains control while scrolling.
 if(!pointerStart||e.timeStamp-pointerStart.time>350){
   pointerStart={x:e.clientX,y:e.clientY,time:e.timeStamp,active:false};return;
 }
 pointerStart.time=e.timeStamp;
 const dx=Math.abs(e.clientX-pointerStart.x),dy=Math.abs(e.clientY-pointerStart.y);
 if(!pointerStart.active&&(dx<12||dx<dy))return;
 if(!dx)return;
 pointerStart.active=true;pointerStart.x=e.clientX;pointerStart.y=e.clientY;
 const box=scene.getBoundingClientRect();
 trackLook(96*clamp(((e.clientX-box.left)/box.width-.18)/.64),90);
 wake();
});
scene.addEventListener('pointerleave',()=>{pointerStart=null});
scene.addEventListener('focusin',()=>{if(!sceneHeld&&!promotion)stopIdle();dirty=true;wake()});
window.addEventListener('keydown',e=>{if(e.key==='Escape'&&promotion){cancelPromotion();target(Math.round(pos),bias>.5?1:0)}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastTick=performance.now();wake()}});
async function bootStage(){
 portrait.start();
 const refs=await Promise.all(['panel0.webp','panel1.webp','still.png'].map(n=>fromURL('media/'+n)));
 images.push(...refs);await document.fonts.ready;
 const source=refs.slice(0,2).map(getPixels);
 for(let i=0;i<4;i++)maps.push(surface(i,source[i===1||i===2?1:0]));
 sectors.forEach((s,i)=>{
 if(i>1)maps.push(customCard(s,i));
 const b=document.createElement('button');b.setAttribute('aria-label','Explore '+s.name);b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls','sectorPreview');b.className='panel';b.dataset.id=s.id;panebox.append(b);cards.push(b);
 b.addEventListener('click',()=>{if(performance.now()>avoidClick)promote(i)});
 b.addEventListener('mouseenter',()=>{dirty=true;wake()});b.addEventListener('mouseleave',()=>{dirty=true;wake()});
 const tick=document.createElement('button');tick.setAttribute('aria-label',s.name);tick.addEventListener('click',()=>goTo(i));byId('ticks').append(tick);dots.push(tick);
 });
 sectors.forEach((s,i)=>maps.push(customCard(s,i,true)));make3D();resizeStage();t0=performance.now();
 if(!lastPointer&&!scrollY&&!goal)idleAfter=t0+1450;
 wake();scene.classList.add('ready');
}
scene.addEventListener('pointerdown',e=>{
 if(sceneHeld||!e.isPrimary||e.button!==0||e.target.closest('#controls'))return;
 cancelPromotion();stopIdle();glance=null;lookTarget=null;gazeSpeed=0;pointerStart=null;
 drag={x:e.clientX,y:e.clientY,last:e.clientX,when:performance.now(),begin:pos,side:bias,look:gaze,pan:false,v:0};
});
scene.addEventListener('pointermove',e=>{
 if(!drag||!e.isPrimary)return;
 const d=e.clientX-drag.x;
 if(!drag.pan&&Math.abs(d)<6)return;
 if(!drag.pan&&Math.abs(e.clientY-drag.y)>Math.abs(d)){drag=null;return}
 if(!drag.pan){drag.pan=true;scene.setPointerCapture(e.pointerId);}scene.classList.add('dragging');
 const t=performance.now(),dt=Math.max(10,t-drag.when);
 const dx=e.clientX-drag.last;
 drag.v=dx/dt;drag.when=t;drag.last=e.clientX;
 const span=width*(narrow.matches?.62:.34);
 target(drag.begin-d/span,drag.side,'drag');
 // Integrate each mouse delta, so reversing at either edge works immediately.
 drag.look=clamp(drag.look+dx*52/span,0,96);
 trackLook(narrow.matches&&e.pointerType!=='mouse'?96*sideAt(goal):drag.look,90);
});
function release(e){
 if(!drag||(e.type==='lostpointercapture'&&e.target!==scene))return;
 if(drag.pan){avoidClick=performance.now()+380;let dx=drag.x-drag.last;
 const fast=(performance.now()-drag.when<120?clamp(-drag.v,-1,1):0);
 let dest=Math.round(goal+fast*.22);
 if(Math.abs(dx)>width*.06&&dest===Math.round(drag.begin))dest+=Math.sign(dx);
 // Snap the card without pulling the head back to the old side.
 target(dest,narrow.matches?sideAt(dest):Math.round(drag.side),'drag');
 if(narrow.matches&&e.pointerType!=='mouse')trackLook(96*sideAt(dest),107);
 scene.classList.remove('dragging')}
 drag=null;
}
['pointerup','pointercancel','lostpointercapture'].forEach(ev=>scene.addEventListener(ev,release));
window.addEventListener('resize',resizeStage);
new IntersectionObserver(([entry])=>{vis=entry.isIntersecting;if(vis){lastTick=performance.now();resizeStage();wake()}}).observe(scene);
// Keep below-the-fold SVG animations off the first wheel gesture.
new IntersectionObserver(([entry])=>entry.target.classList.toggle('inView',entry.isIntersecting),
 {rootMargin:'120px 0px'}).observe(byId('levels').parentElement);
document.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>step(Number(b.dataset.step)));
window.addEventListener('keydown',e=>{
 if(sceneHeld||!vis||byId('navigation').open||byId('home').hidden)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
});
bootStage().catch(e=>{console.error('Stage load',e);scene.classList.add('no3d');byId('panes').innerHTML=sectors.map(s=>'<a href="#'+s.id+'">'+s.name+'</a>').join('')});
