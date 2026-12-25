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
 function paintCell(n){
   const cell=n%9;
   brush.drawImage(ready.get(Math.floor(n/9)),cell%3*896,Math.floor(cell/3)*1080,896,1080,512,0,896,1080);
 }
 function draw(n){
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
   if(at!==sheet){at=sheet;warm()}
   if(!painted)return false;
   if(!ready.has(sheet)){decode(sheet);return false}
   if(!ready.has(nextSheet)){decode(nextSheet);return false}
   paintCell(lower);
   if(mix){
     brush.globalAlpha=mix;
     paintCell(lower+1);
     brush.globalAlpha=1;
   }
   last=intended;canvas.style.opacity=1;
   canvas.dataset.frame=String(last);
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
   // Fill the download queue gradually, leaving the main panels first priority.
   if(location.protocol!=='file:')setTimeout(async()=>{
     for(let i=2;i<count&&!fallback;i++)try{await file(i)}catch{}
   },1000);
 }
 return {start,draw};
})();
