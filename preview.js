'use strict';
const previews = {
  gold: 'Explore the journey of gold and precious stones from producers in Africa to buyers in Europe and the Gulf.',
  ai: 'Explore how UGM brings artificial intelligence to organisations while keeping people at the centre of decisions.',
  hospitality: 'Discover Evi’s Home in Bern, where guests can settle into the daily rhythm of the city in a private apartment.',
  trade: 'We bring buyers and sellers together, from the first conversation about the goods to the terms of delivery.',
  mining: 'Our mining interests in Africa extend from production to the infrastructure that connects a site with its buyers.',
  construction: 'Explore our approach to contracting, from defining the scope of a project to handing over a finished building.'
};
const sectorPreview=byId('sectorPreview'), enquiry=byId('enquiry');
const forwardArrow='<svg aria-hidden="true" width="34" height="18" viewBox="0 0 34 18" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M0 9h32M24 1l8 8-8 8"/></svg>';
const closeControl='<button type="button" class="sheetClose" aria-label="Close" autofocus><svg viewBox="0 0 24 24" width="21" height="21" stroke="currentColor" stroke-width="1.3" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg></button>';
function showSheet(dialog){
  document.body.classList.add('previewing');
  dialog.showModal();
  dialog.scrollTop=0;
}
function dismissSheets(){
  for(const d of [sectorPreview,enquiry]){
    if(!d.open)continue;
    gsap.killTweensOf([d,...d.querySelectorAll('.sheetText>*')]);
    d.getAnimations().forEach(animation=>animation.cancel());
    d.close();
    d.removeAttribute('style');
    d.replaceChildren();
  }
  for(const card of cards)card.classList.remove('lifted');
  document.body.classList.remove('previewing');
  if(!byId('navigation').open)holdScene(false);
}
for(const d of [sectorPreview,enquiry]){
  d.addEventListener('cancel',e=>{e.preventDefault();dismissSheets()});
  d.addEventListener('click',e=>{
    if(e.target.closest('.sheetClose'))return dismissSheets();
    if(e.target!==d)return;
    const r=d.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dismissSheets();
  });
}
function presentCard(i){
  if(sceneHeld||sectorPreview.open||drag)return;
  const s=sectors[i], box=cards[i].getBoundingClientRect(), left=box.left+box.width/2<innerWidth/2;
  holdScene(true);
  // The active piece is now represented by the sheet, never twice.
  cards[i].classList.add('lifted');
  if(webgl){glCards[i].visible=false;webgl.render(world,cam)}
  sectorPreview.classList.toggle('onRight',!left);
  sectorPreview.innerHTML=`<div class="sheetTop">${still(s)}</div>
   ${closeControl}
   <div class="sheetText">
     <div class="summaryLabel"><span>${pad(i+1)} / 06</span><span>${s.label}</span></div>
     <h2 id="previewName">${s.name}</h2>
     <p id="previewSummary">${previews[s.id]}</p>
     <a class="further" href="#${s.id}">For further information ${forwardArrow}</a>
   </div>`;
  showSheet(sectorPreview);
  if(reduceMotion)return;
  const dest=sectorPreview.getBoundingClientRect();
  // Keep the dialog in the browser's top layer throughout the animation.
  const x=box.left+box.width/2-dest.left-dest.width/2, y=box.top+box.height/2-dest.top-dest.height/2;
  const from='translate('+x+'px,'+y+'px) scale('+clamp(box.width/dest.width,.61,.87)+') rotate('+(left?5:-5)+'deg)';
  sectorPreview.animate([{transform:from,opacity:.2},{transform:'none',opacity:1}],{duration:620,easing:'cubic-bezier(.16,.82,.19,1)'});
  gsap.fromTo('.sheetText>*',{opacity:0,y:13},{opacity:1,y:0,duration:.44,delay:.12,stagger:.045,ease:'power2.out',clearProps:'transform,opacity'});
}
function enquiryButton(type){
  return '<button class="aiAction '+type+'" type="button" data-enquiry="'+type+'" aria-haspopup="dialog">'+(type==='demo'?'Request a demo':'Get in touch')+forwardArrow+'</button>';
}
// A design preview only. No form submission, storage, or recipient.
document.addEventListener('click',event=>{
  const action=event.target.closest('[data-enquiry]');
  if(!action)return;
  const demo=action.dataset.enquiry==='demo';
  enquiry.innerHTML=`${closeControl}<div class="sheetText">
   <span class="summaryLabel">UGM Artificial Intelligence</span>
   <h2 id="enquiryName">${demo?'Request a demo':'Get in touch'}</h2>
   <p>This form is a preview. Enquiries are not being collected.</p>
   <fieldset disabled><label>Name<input type="text" placeholder="Full name"></label>
   <label>Work email<input type="email" placeholder="Email address"></label>
   <label>Message<textarea rows="2" placeholder="${demo?'What would you like to see?':'How can we help?'}"></textarea></label>
   <button type="button" class="aiAction" disabled>${demo?'Request a demo':'Send enquiry'}${forwardArrow}</button></fieldset>
   </div>`;
  showSheet(enquiry);
  if(!reduceMotion)enquiry.animate([{opacity:0,transform:'translateY(15px)'},{opacity:1,transform:'none'}],{duration:380,easing:'ease-out'});
});
