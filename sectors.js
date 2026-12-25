'use strict';
const sectors = [
 {id:'gold', name:'Gold & Precious Stones', label:'Precious materials', art:0, title:'Gold &<br>Precious Stones',
  line:'From the mine to the market',note:'Gold and gemstones follow different routes to market. Our work brings producers, specialists and buyers together across Africa, Europe and the Gulf.',
  lead:'A closer look at value', intro:'Gold is traded by weight and purity. With a diamond, two stones of equal weight can command different prices. Each material calls for its own expertise.',
  stories:[['Gold','Fineness tells a buyer how much pure gold a piece contains. Weight, purity and the agreed market reference together give a transaction its starting point.'],['Precious stones','Cut, colour, clarity and carat weight all shape the value of a diamond. Individual grading matters, even for stones that look alike.'],['Distribution','From the first commercial enquiry to delivery, the route depends on the origin of the material, the documents that accompany it and the buyer’s destination.']]},
 {id:'ai', name:'UGM Artificial Intelligence', label:'Technology', art:1,title:'UGM Artificial<br>Intelligence',
  line:'A clearer view of what comes next',note:'UGM Artificial Intelligence is the group’s technology business. Our ambition is to make artificial intelligence useful to the people who shape an organisation’s future.',
  lead:'Our perspective',intro:'We see the greatest promise in technology that gives people more room for judgement, creativity and considered decisions.',
  stories:[['Make it visible','Our vision is a working world where people can see what deserves their attention and make choices with greater confidence.'],['Choose the next step','Our mission is to help organisations approach change with a clear purpose and a long-term view.'],['Keep people at the centre','Our experience in creative work and technology shapes a simple belief. The people responsible for a decision should remain in control of it.']]},
 {id:'hospitality', name:'Hospitality', label:'Bern · Switzerland', art:3,title:'Hospitality',
  line:'A home in Bern', note:'At Evi’s Home in Bern’s Wankdorf district, guests have the independence of a private apartment with the convenience of a hotel.',
  lead:'One address in Wankdorf', intro:'The building brings together three ways to stay in Bern, from an apartment with a kitchen to a compact overnight stay or a suite above the city.',
  stories:[['Evi’s Home','Open since 2022, the aparthotel offers 30 apartments with kitchenettes and workspaces for a short visit or a longer stay.'],['Bern Hub','A capsule hotel with 100 sleeping spaces is planned for March 2027.'],['The James','The property plans to introduce 19 split-level suites with views over Bern in July 2027.']]},
 {id:'trade', name:'Trade', label:'International commerce', art:5,title:'Trade',
  line:'On both sides of a transaction',note:'Our trading business connects buyers looking for supply with sellers looking for a market. We start with what each party needs to agree before goods change hands.',
  lead:'Buying and selling',intro:'A useful offer answers practical questions. What is available, in what quantity, on what terms and when can it arrive?',
  stories:[['Buying','We begin with the buyer’s specification, volume and delivery window. These details make it possible to compare offers on equal terms.'],['Selling','For a seller, the starting point is availability. A clear description of the goods, their origin and the terms of sale helps buyers assess the offer.'],['Delivery','An agreement needs a named destination, a timetable and a clear division of responsibility for transport and documents.']]},
 {id:'mining', name:'Mining', label:'Natural resources', art:4,title:'Mining',
  line:'From production to distribution',note:'Mining connects the group’s interest in natural resources with the infrastructure and trade relationships that take materials to market.',
  lead:'Beyond the mine',intro:'Africa is a focus for our mining interests. A resource is only one part of the picture. Access, handling and transport shape the route from a site to a buyer.',
  stories:[['Production','The character of the deposit and the material a buyer requires both matter when considering a production opportunity.'],['Infrastructure','Access roads, power, storage and loading facilities determine how material can move from a site.'],['Market connections','Our interest extends to the businesses that handle, transport and distribute material between Africa, Europe and the Gulf.']]},
 {id:'construction', name:'Construction & Contracting', label:'Built environment', art:2,title:'Construction<br>& Contracting',
  line:'A commitment that lasts beyond handover', note:'Building a lasting relationship starts with the commitments made before work begins. A clear scope, a realistic programme and a shared view of costs give every party a basis for trust.',
  lead:'Project geography',intro:'A view of our construction interests across Europe, Türkiye and the Gulf.',
  stories:[['Planning','Define the brief, responsibilities and milestones with the client and project team.'],['Construction','Coordinate trades and materials around the work on site. Share progress and flag changes early.'],['Handover','Review the finished work with the client and agree on the details that need attention before occupation.']]}
];
const pad = n => String(n).padStart(2,'0');
function still(s) {
 const x = (s.art % 2) * 100, y = Math.floor(s.art / 2) * 50;
 return '<div class="still" aria-hidden="true" style="background-position:'+x+'% '+y+'%"></div>';
}
function detailHTML(s){
 const i=sectors.indexOf(s), next=sectors[(i+1)%6];
 const hospital=s.id==='hospitality',build=s.id==='construction';
 let special='';
 if(build) special='<section class="figures"><div class="inner"><p class="eyebrow">Sample project figures</p><div class="metrics">'+[[24,'Completed projects'],[4,'Projects in progress'],[5,'Countries']].map(([n,l])=>'<div><span class="count" data-total="'+n+'">'+n+'</span>'+l+'</div>').join('')+'</div></div></section>';
 const extra=build?'<div class="map"><img alt="Sample map of Germany, Switzerland, Albania, Türkiye and the Gulf" src="media/coverage.svg"><small>Sample locations</small></div>':'';

 const url='<a class="hotelLink" href="https://evishome.org/" target="_blank" rel="noopener noreferrer">Visit Evi’s Home</a>';
 const topics=s.id==='ai'?['Vision','Mission','Experience']:hospital?['Aparthotel · Open','Capsule hotel · Planned','Suites · Planned']:null;
 return '<div class="detailHero '+s.id+'"><div class="detailArt">'+still(s)+'</div><div class="inner detailTitle"><p class="eyebrow">'+s.label+'</p><h1>'+s.title+'</h1><p class="sub">'+s.line+'</p><button class="more" data-more>Explore</button>'+(s.id==='ai'?enquiryButton('demo'):'')+((s.id==='gold'||s.id==='trade')?GoldMarket.link:'')+'</div>'+(hospital?'<small class="illustration">Alpine concept illustration</small>':'')+'</div>'+
 (s.id==='gold'?GoldMarket.section():'')+
 '<section class="statement" id="focus"><div class="inner"><div class="theMark">'+asgIcon(s.id)+'</div><div><h2>'+s.note+'</h2>'+(hospital?url:'')+'</div></div></section>'+special+
 '<section class="story inner '+(build?'build':'')+'"><div class="storyHead"><p class="eyebrow">'+s.name+'</p><h2>'+s.lead+'</h2><p>'+s.intro+'</p>'+(s.id==='ai'?enquiryButton('contact'):'')+'</div>'+extra+
 '<div class="parts">'+s.stories.map(([h,t],n)=>'<details '+(n===0?'open':'')+'><summary>'+(topics?'<small>'+topics[n]+'</small>':'')+h+'<i></i></summary><p>'+t+'</p></details>').join('')+'</div></section>'+
 '<a class="next" href="#'+next.id+'">'+still(next)+'<div class="inner"><p class="eyebrow">Next sector</p><div>'+next.name+'</div></div></a>';
}
