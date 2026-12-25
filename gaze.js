'use strict';
// Each 3x3 sheet holds nine actual frames of the original 24 fps shot.
// Retain the current sheet and its neighbours. The compressed files stay
// available for reverse turns, with no HEVC seeking in the animation loop.
const portrait = (() => {
 const source=[
  'media/look-00.webp','media/look-01.webp','media/look-02.webp','media/look-03.webp',
  'media/look-04.webp','media/look-05.webp','media/look-06.webp','media/look-07.webp',
  'media/look-08.webp','media/look-09.webp','media/look-10.webp'
 ];
 const background=new Image(), packed=new Map(), ready=new Map(), pending=new Set();
 // Small decoded copies bridge rapid scrubs between full-resolution sheets.
 const scrub=new Map();
 const poster=document.getElementById('footage');
 const canvas=document.getElementById('screen'), brush=canvas.getContext('2d',{alpha:false});
 let last=-1, at=0, intended=0, painted=false, fallback=false;
 const count=source.length;
 canvas.width=1920;canvas.height=1080;
 function paintBase(){
   if(!background.naturalWidth||painted)return;
   brush.drawImage(background,0,0,1920,1080);
   painted=true;
 }
 function paintCell(n,images){
   const cell=n%9, img=images.get(Math.floor(n/9));
   const w=img.width/3,h=img.height/3;
   brush.drawImage(img,cell%3*w,Math.floor(cell/3)*h,w,h,512,0,896,1080);
 }
 function draw(n,goal=null){
   intended=Math.min(96,Math.max(0,Math.round(n*256)/256));
   if(fallback){
     intended=Math.round(intended);
     if(poster.readyState>=2&&!poster.seeking&&Math.abs(poster.currentTime-(intended+.4)/24)>.019)
       poster.currentTime=(intended+.4)/24;
     return true;
   }
   if(intended===last)return true;
   paintBase();
   // Adjacent frames can live on different sheets. Only advance the
   // animation clock once both are ready, including during a reversal.
   const lower=Math.floor(intended), mix=intended-lower;
   const sheet=Math.floor(lower/9), nextSheet=Math.floor(Math.ceil(intended)/9);
   if(!painted)return false;
   const missing=!ready.has(sheet)||!ready.has(nextSheet);
   const quick=goal!==null&&missing&&scrub.has(sheet)&&scrub.has(nextSheet);
   // Prepare full detail just before the pointer settles. During fast
   // travel, skip decoding sheets the user will have already passed.
   if(at!==sheet&&(!quick||Math.abs(goal-n)<14)){at=sheet;warm()}
   if(missing&&!quick){decode(sheet);decode(nextSheet);return false}
   const images=quick?scrub:ready;
   paintCell(lower,images);
   if(mix){
     brush.globalAlpha=mix;
     paintCell(lower+1,images);
     brush.globalAlpha=1;
   }
   last=quick?-1:intended;canvas.style.opacity=1;
   canvas.dataset.frame=String(intended);
   return true;
 }
 function useClip(){
   if(fallback)return;
   fallback=true;
   poster.src=poster.dataset.source;
   poster.onloadeddata=()=>draw(intended);
   poster.onseeked=()=>{
     if(Math.abs(poster.currentTime-(intended+.4)/24)>.02){draw(intended);return}
     brush.drawImage(poster,0,0,1920,1080);canvas.style.opacity=1;
     canvas.dataset.frame=String(intended);
   };
   poster.load();
 }
 function file(n){
   if(!packed.has(n)){
     const req=fetch(source[n],{cache:'force-cache'}).then(r=>{
       if(!r.ok)throw Error('Unavailable frame sheet');
       return r.blob();
     });
     packed.set(n,req);
     req.catch(()=>packed.delete(n));
   }
   return packed.get(n);
 }
 async function decode(n){
   if(n<0||n>=count||fallback||ready.has(n)||pending.has(n))return;
   pending.add(n);
   try{
     let image;
     if(location.protocol==='file:' && !source[n].startsWith('data:')){
       image=new Image();image.src=source[n];await image.decode();
     }else{
       const blob=await file(n);
       if(typeof createImageBitmap==='function'){
         try{image=await createImageBitmap(blob)}catch{}
       }
       if(!image){
         const url=URL.createObjectURL(blob);
         try{image=new Image();image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
       }
     }
     if(Math.abs(n-at)>1||fallback){image.close?.();return}
     ready.set(n,image);
     if(n===at||n===Math.floor(Math.ceil(intended)/9))draw(intended);
   }catch{
     if(n===at||n===Math.floor(Math.ceil(intended)/9))useClip();
   }finally{pending.delete(n)}
 }
 function warm(){
   for(const [i,img] of ready)if(Math.abs(at-i)>1){img.close?.();ready.delete(i)}
   decode(at);decode(at+1);decode(at-1);
 }
 function start(){
   background.onload=()=>draw(intended);
   background.src=poster.poster;
   warm();
   if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
   // Use the same downloads. Keep the original three full-size sheets
   // and build small scrub frames one at a time (under 40 MiB total).
   if(location.protocol!=='file:')setTimeout(async()=>{
     for(let k=0;k<count&&!fallback;k++)try{
       const i=(k+2)%count, blob=await file(i);
       if(typeof createImageBitmap!=='function')continue;
       const img=await createImageBitmap(blob,{resizeWidth:864,resizeHeight:1053,resizeQuality:'low'});
       if(img.width===864&&img.height===1053)scrub.set(i,img);
       else img.close?.();
     }catch{}
   },300);
 }
 return {start,draw};
})();
