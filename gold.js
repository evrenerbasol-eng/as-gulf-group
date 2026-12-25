'use strict';
// One spot feed for all weights. A provider timestamp is not a last-trade time.
const GoldMarket = (() => {
  const troyGrams = 31.1034768;
  const pollMs = 30000, freshMs = 90000;
  const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const clock = new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',timeZone:'UTC',hourCycle:'h23'});
  const trend = '<svg viewBox="0 0 30 22" width="29" height="21" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M1 18 11 8l6 6L28 3m-8 0h8v8"/></svg>';
  const link = '<a class="marketLink" href="#gold-market">'+trend+'Gold market</a>';
  const bars = `<svg aria-hidden="true" class="bullion" viewBox="0 0 104 80" fill="none" stroke-linejoin="round" stroke-width="1.4" stroke="url(#barGold)">
    <defs>
      <linearGradient id="barGold" x2=".8" y2="1"><stop stop-color="#af7b42"/><stop offset=".46" stop-color="#ffeac7"/><stop offset="1" stop-color="#bf9250"/></linearGradient>
      <g id="ingot"><path d="M2 14 34 1h22l5 17-32 14H0Z" fill="#0c201b"/><path d="M2 14h22L56 1m-32 13 5 18M0 32h29"/><path d="m2 14 22 0L56 1H34Z" fill="#e8bd73" fill-opacity=".24"/><path d="m33 26 24-10" stroke-opacity=".5"/></g>
    </defs>
    <use href="#ingot" x="5" y="37"/><use href="#ingot" x="41" y="37"/><use href="#ingot" x="23" y="15"/>
  </svg>`;
  function section(){
    return `<section id="goldDashboard" aria-labelledby="marketTitle"><div class="inner">
      <div class="marketHead">
        <h2 id="marketTitle" tabindex="-1">Gold market</h2>
        <a class="goldHistory" href="https://www.tradingview.com/symbols/XAUUSD/?exchange=OANDA" target="_blank" rel="noopener noreferrer">${trend}<span>Price history</span><span class="outArrow" aria-hidden="true">↗</span></a>
      </div>
      <div class="marketGlass">
        <div class="spotSide">
          <div class="spotRow"><span class="marketTag">XAU / USD</span><span id="feedState" role="status">Connecting</span></div>
          <div class="spotPrice" id="perOunce">—</div>
          <p class="spotDesc">Spot price per troy ounce</p>
          <div class="goldWeights">
            <div><span>Per gram</span><strong id="perGram">—</strong></div>
            <div><span>Per kilogram</span><strong id="perKilo">—</strong></div>
          </div>
        </div>
        <div class="calcSide">
          <div class="calcHead"><h3>Gold calculator</h3>${bars}</div>
          <label for="goldAmount">Fine gold weight</label>
          <div class="goldEntry">
            <input type="text" inputmode="decimal" id="goldAmount" value="10" autocomplete="off" maxlength="15" aria-describedby="goldHelp">
            <select id="goldUnit" aria-label="Weight unit"><option value="g">Grams</option><option value="kg">Kilograms</option><option value="oz">Troy ounces</option></select>
          </div>
          <div id="goldHelp" hidden>Enter a weight above zero.</div>
          <div class="goldResult"><span>Estimated value in USD</span><output id="goldTotal" for="goldAmount goldUnit">—</output></div>
        </div>
      </div>
      <div class="marketNotes">
        <p><a href="https://gold-api.com/assets/gold" target="_blank" rel="noopener noreferrer">Gold API <span aria-hidden="true">↗</span></a><span id="sourceTime"></span></p>
        <p id="feedNote">Checking the latest indicative price…</p>
      </div>
    </div></section>`;
  }
  let last = null, nextAt = 0, failures = 0, stopFeed = null;
  function unmount(){
    if(stopFeed)stopFeed();
    stopFeed=null;
  }
  function mount(root){
    unmount();
    const $ = id => root.querySelector('#'+id);
    const input=$('goldAmount'), unit=$('goldUnit'), status=$('feedState');
    let active=true, timer, controller=null, seen=false;
    const showQuote = () => last && Date.now()-last.time < 86400000;
    function convert(){
      const raw=input.value.trim().replace(',', '.');
      const amount=Number(raw);
      const valid=/^(?:\d+\.?\d*|\.\d+)$/.test(raw) && amount>0;
      input.setAttribute('aria-invalid', String(!valid));
      $('goldHelp').hidden=valid;
      const factor={g:1/troyGrams,kg:1000/troyGrams,oz:1}[unit.value];
      $('goldTotal').textContent=valid && showQuote()?usd.format(amount*last.price*factor):'—';
    }
    function render(){
      const ok=showQuote();
      const fresh=ok && navigator.onLine && !failures && Date.now()-last.time<=freshMs;
      status.dataset.live=String(!!fresh);
      status.textContent=fresh?'Live feed':ok?'Last quote':!navigator.onLine?'Offline':failures||last?'Unavailable':'Connecting';
      const n=ok?last.price:null;
      if(location.hash==='#gold-market'){
        document.title=(fresh?usd.format(n)+' | ':ok?'Last quote | ':'')+'Gold market | AS Gulf Group';
      }
      $('perOunce').textContent=ok?usd.format(n):'—';
      $('perGram').textContent=ok?usd.format(n/troyGrams):'—';
      $('perKilo').textContent=ok?usd.format(n/troyGrams*1000):'—';
      $('sourceTime').textContent=ok?'Updated '+clock.format(last.time)+' UTC':'';
      $('feedNote').textContent=fresh?'Indicative price · Checked every 30 seconds':ok?'Delayed data · Estimates use the last quote':!navigator.onLine?'Connect to the internet for gold prices.':failures||last?'No recent quote · Retrying automatically':'Checking the latest indicative price…';
      convert();
    }
    async function update(){
      clearTimeout(timer);
      if(!active||document.hidden||!seen||controller)return;
      const now=Date.now();
      if(navigator.onLine && now>=nextAt){
        controller=new AbortController();
        const timeout=setTimeout(()=>controller?.abort(),9000);
        nextAt=now+pollMs;
        try{
          const res=await fetch('https://api.gold-api.com/price/XAU',{signal:controller.signal,cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer'});
          if(res.status===429)nextAt=Date.now()+Math.max(60000,Math.min(600000,(Number(res.headers.get('Retry-After'))||60)*1000));
          if(!res.ok)throw Error('Gold feed unavailable');
          const data=await res.json();
          const time=typeof data.updatedAt==='string'?Date.parse(data.updatedAt):NaN;
          if(!active)return;
          if(data.symbol!=='XAU'||data.currency!=='USD'||!Number.isFinite(data.price)||data.price<=0||!Number.isFinite(time)||time>Date.now()+10000||(last&&time<last.time))throw Error('Invalid quote');
          last={price:data.price,time};failures=0;
        }catch{
          if(!active)return;
          failures++;
          nextAt=Math.max(nextAt,now+pollMs*Math.min(8,2**(failures-1)));
        }finally{clearTimeout(timeout);controller=null}
      }
      if(!active)return;
      render();
      if(seen&&!document.hidden){
        const toStale=last?last.time+freshMs-Date.now()+1:0;
        const delay=navigator.onLine?Math.max(250,nextAt-Date.now()):pollMs;
        timer=setTimeout(update,Math.min(delay,toStale>0?toStale:Infinity));
      }
    }
    input.addEventListener('input',convert);
    unit.addEventListener('change',convert);
    const observer=new IntersectionObserver(entries=>{
      seen=entries.at(-1).isIntersecting;
      if(seen)render();
      update();
    },{rootMargin:'120px 0px'});
    observer.observe(root);
    const events=[[document,'visibilitychange'],[window,'online'],[window,'offline'],[window,'pageshow']];
    function resume(){render();update()}
    events.forEach(([el,event])=>el.addEventListener(event,resume));
    stopFeed=()=>{
      active=false;clearTimeout(timer);observer.disconnect();
      events.forEach(([el,event])=>el.removeEventListener(event,resume));
      if(controller){controller.abort();nextAt=0}
    };
    render();
  }
  return {link,section,mount,unmount};
})();
