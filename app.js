'use strict';
const homePage=byId('home'),detailsPage=byId('detail'),menu=byId('navigation'),menuBtn=byId('menuOpen');
let activeLayer=-1,trackTrigger,previous='',lastScroll=0,countObs;
const panelMotion=reduceMotion?.001:.64;
history.scrollRestoration='manual';
function selectLayer(i){
 if(i===activeLayer)return;activeLayer=i;
 document.querySelectorAll('.level').forEach((el,k)=>el.classList.toggle('selected',i===k));
 const panel=byId('emblem').firstElementChild;
 panel.innerHTML=still(sectors[i])+asgIcon(sectors[i].id);
 if(!reduceMotion)gsap.fromTo(panel,{opacity:.35,y:12},{y:0,opacity:1,duration:.62,overwrite:true})
}
byId('levels').innerHTML=sectors.map((s,i)=>'<a class="level" href="#'+s.id+'">'+asgIcon(s.id)+'<span>'+s.name+'</span><i></i></a>').join('');
byId('menuSectors').innerHTML=sectors.map((s,i)=>'<a href="#'+s.id+'">'+s.name+'</a>').join('');
const levels=[...document.querySelectorAll('.level')],links=[...document.querySelectorAll('#menuSectors a')];
levels.forEach((el,i)=>['mouseenter','focus'].forEach(k=>el.addEventListener(k,()=>selectLayer(i))));
function previewMenu(i){const pic=byId('menuPicture');pic.innerHTML=still(sectors[i]);if(!reduceMotion)gsap.fromTo(pic,{scale:1.06,opacity:.45},{scale:1,opacity:1,duration:.65,overwrite:true})}
links.forEach((el,i)=>['mouseenter','focus'].forEach(k=>el.addEventListener(k,()=>previewMenu(i))));
function closeMenu(){if(menu.open)menu.close();if(!byId('sectorPreview').open)holdScene(false);document.body.classList.remove('menuing');menuBtn.setAttribute('aria-expanded','false')}
menuBtn.addEventListener('click',()=>{
 holdScene(true);previewMenu(sel);menu.showModal();menuBtn.setAttribute('aria-expanded','true');document.body.classList.add('menuing');
 gsap.fromTo(menu,{autoAlpha:0},{autoAlpha:1,duration:panelMotion*.55,overwrite:true});
 if(!reduceMotion)gsap.fromTo('.menuList a',{y:20,opacity:0},{y:0,opacity:1,duration:.55,stagger:.036,overwrite:true});
});
byId('goldMenu').addEventListener('mouseenter',()=>previewMenu(0));
byId('goldMenu').addEventListener('focus',()=>previewMenu(0));
menu.onclose=closeMenu;byId('closeMenu').onclick=closeMenu;
function updateHeader(){
 const y=scrollY;byId('top').classList.toggle('filled',homePage.hidden?y>40:y>byId('track').offsetHeight-innerHeight+24);
 if(homePage.hidden)return;
 const view=byId('levels').getBoundingClientRect();
 if(view.top<innerHeight&&view.bottom>0&&(!byId('levels').matches(':hover')||matchMedia('(hover:none)').matches)){
  let center=innerHeight*.55;selectLayer(clamp(Math.floor((center-view.top)/(view.height/6)),0,5));
 }
}
addEventListener('scroll',updateHeader,{passive:true});selectLayer(0);
gsap.registerPlugin(ScrollTrigger);
function registerScroll(){
 trackTrigger?.kill();
 trackTrigger=ScrollTrigger.create({trigger:'#track',start:'top top',end:'bottom bottom',invalidateOnRefresh:true,onUpdate:self=>scrollSet(self.progress)});
}
function showDetail(s){
 detailsPage.innerHTML=detailHTML(s);detailsPage.hidden=false;
 document.title=s.name+' · AS Gulf Group';
 detailsPage.querySelector('[data-more]').onclick=()=>byId('focus').scrollIntoView({behavior:reduceMotion?'instant':'smooth'});
 detailsPage.querySelectorAll('details').forEach(el=>el.addEventListener('toggle',()=>{
  if(el.open)detailsPage.querySelectorAll('details').forEach(other=>{if(other!==el)other.open=false})
 }));
 if(!reduceMotion){
 gsap.fromTo('.detailTitle>*',{y:30,opacity:0},{y:0,opacity:1,duration:.96,ease:'power3.out',stagger:.09});
 gsap.fromTo('.detailArt',{scale:1.08},{scale:1,duration:2.2,ease:'power3.out'});
 const counts=detailsPage.querySelectorAll('.count');
 if(counts.length){counts.forEach(n=>n.textContent='0');countObs=new IntersectionObserver(entries=>{if(!entries[0].isIntersecting)return;
 counts.forEach((n,i)=>gsap.to(n,{innerText:Number(n.dataset.total),snap:{innerText:1},duration:1.4,delay:i*.12,ease:'power2.out'}));countObs.disconnect()});countObs.observe(detailsPage.querySelector('.metrics'))}
 }
}
function navigate(id,pop=false){
 const departingY=window.scrollY;
 cancelPromotion();
 dismissSheets();closeMenu();countObs?.disconnect();GoldMarket.unmount();
 const market=id==='gold-market';
 const s=sectors.find(a=>a.id===(market?'gold':id));if(!s&&id!=='group')id='home';
 const fromHome=!homePage.hidden;
 if(!pop&&location.hash!=='#'+id){
 history.replaceState({y:departingY,pos:goal,bias:aimBias},'',location.href);
 history.pushState({},'','#'+id)
 }
 if(s){
  if(fromHome)lastScroll=scrollY;
  trackTrigger?.kill();homePage.hidden=true;showDetail(s);
  const dashboard=byId('goldDashboard');
  if(dashboard)GoldMarket.mount(dashboard);
  const startY=market?dashboard.getBoundingClientRect().top+scrollY:0;
  window.scrollTo(0,pop?(history.state?.y??startY):startY);
  if(market){
   document.title='Gold market · AS Gulf Group';
   byId('marketTitle').focus({preventScroll:true});
  }
 }else{
  detailsPage.hidden=true;detailsPage.innerHTML='';homePage.hidden=false;document.title='AS Gulf Group';
  vis=true;resizeStage();
  if(!fromHome||!trackTrigger)registerScroll();
  if(id==='group'){const y=byId('group').offsetTop; if(!pop&&fromHome&&!reduceMotion){let sc={y:window.scrollY};gsap.to(sc,{y,duration:.98,ease:'power2.inOut',onUpdate:()=>window.scrollTo(0,sc.y)})}else window.scrollTo(0,y)}
  else{
    window.scrollTo({top:pop?history.state?.y||0:0,behavior:'instant'});
    target(pop?history.state?.pos||0:0,pop?history.state?.bias??0:0);
  }
  const saved=pop?history.state:null;
  requestAnimationFrame(()=>{
   if(homePage.hidden)return;
   if(!fromHome)ScrollTrigger.refresh();
   if(saved?.y!=null){
     window.scrollTo({top:saved.y,behavior:'instant'});
     ScrollTrigger.update();
     if(saved.pos!=null)target(saved.pos,saved.bias??sideAt(saved.pos));
   }
   updateHeader();
  })
 }
 previous=id;updateHeader();
}
addEventListener('popstate',()=>navigate(location.hash.slice(1),true));
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a||e.ctrlKey||e.metaKey||e.shiftKey)return;
 e.preventDefault();navigate(a.getAttribute('href').slice(1))
});
byId('scroll').onclick=()=>{
 const end=byId('track').offsetHeight-innerHeight;
 if(scrollY<end-3)window.scrollTo({top:end,behavior:reduceMotion?'instant':'smooth'});
 else navigate('group')
};
navigate(location.hash.slice(1),true);
