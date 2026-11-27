(()=>{
 const $=id=>document.getElementById(id),STORE='drone-game-v2';
 const portalIcon='<svg viewBox="-13 -10 26 20" role="img" aria-label="Portaali"><g fill="none" stroke="#7546a0" stroke-width="1.6"><ellipse rx="6" ry="9"/><ellipse rx="3.5" ry="6"/></g><path fill="#7546a0" d="M8 4L12 0 8-4V-1H4V1H8ZM-8-4L-12 0-8 4V1H-4V-1H-8Z"/></svg>';
 const signalIcon='<svg viewBox="0 0 28 28" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M9 8Q3 14 9 20M19 8Q25 14 19 20M4 3Q-6 14 4 25M24 3Q34 14 24 25"/></g><circle cx="14" cy="14" r="3.5" fill="currentColor"/></svg>';
 const coord=id=>String.fromCharCode(65+id%12)+(1+Math.floor(id/12));
 let card=null,index=0,worker=null,timer=null,level='normal',pendingLevel=null;
 const status=(text,error=false)=>{$('status').textContent=text;$('status').classList.toggle('error',error)};
 function shape(s,color){return Game.marker(s,color);}
 function save(){try{localStorage.setItem(STORE,JSON.stringify({card,index}))}catch{}}
 function showLevel(){for(const name of ['easy','normal','challenging','expert'])$('level-'+name).setAttribute('aria-pressed',String(name===level))}
 function render(){
  level=card.level;showLevel();
  $('card-name').textContent=card.name;
  renderMap();
  $('markers').replaceChildren();
  for(const s of [0,1,3])for(const color of [0,1]){
   const row=document.createElement('div');row.className='marker-cell';
   row.innerHTML=shape(s,color);
   const positions=document.createElement('span');positions.className='positions';
   const values=card.landmarks.filter(m=>m.s===s&&m.color===color).map(m=>coord(m.id));
   positions.textContent=values.join('  ');const caption=document.createElement('span');caption.className='marker-caption';const name=document.createElement('span');name.className='marker-name';name.textContent=Game.markerName(s,color);caption.append(name,positions);row.append(caption);
   row.setAttribute('aria-label',`${Game.markerName(s,color)}: ${values.join(', ')}`);$('markers').append(row);
  }
  $('setup-title').textContent=card.portals?.length?'Aseta karttamerkit, lentokieltoalueet ja portaalit':card.blocks.length?'Aseta karttamerkit ja lentokieltoalueet':'Aseta karttamerkit';
  if(card.blocks.length){const obstacleRow=document.createElement('div');obstacleRow.className='marker-cell obstacle-marker';obstacleRow.innerHTML='<span class="barrier-icon" aria-hidden="true"></span><span class="marker-caption"><span class="marker-name">Lentokieltoalueet</span><span id="obstacles" class="positions"></span></span>';obstacleRow.querySelector('#obstacles').textContent=card.blocks.map(coord).join(' · ');obstacleRow.setAttribute('aria-label','Lentokieltoalueet: '+card.blocks.map(coord).join(', '));$('markers').append(obstacleRow);}
  if(card.portals?.length){const row=document.createElement('div');row.className='marker-cell portal-marker';row.innerHTML=portalIcon+'<span class="marker-caption"><span class="marker-name">Portaalipari</span><span class="positions" id="portals"></span></span>';row.querySelector('#portals').textContent=card.portals.map(coord).join(' ↔ ');$('markers').append(row);}
  $('trips').replaceChildren();
  for(let i=0;i<6;i++){
   const b=document.createElement('button');b.type='button';b.innerHTML=i===5?signalIcon:i===4?'×':String(i+1);
   b.setAttribute('aria-label',`Drooni ${i+1}${i===4?' · Karttavirhe':i===5?' · Häiriösignaali':''}`);
   b.setAttribute('aria-current',String(i===index));b.onclick=()=>select(i);$('trips').append(b);
  }
  const t=card.tasks[index];
  $('print-trips').innerHTML=card.tasks.map((t,i)=>`<section><h2>${'Drooni '+(i+1)+(i===4?' · Karttavirhe':i===5?' · Häiriösignaali':'')}</h2><p>${t.clueIds.join(' · ')} <small>${Math.round(t.difficulty.score)} p.</small></p></section>`).join('');
  $('trip-title').textContent=`Drooni ${index+1}${index===4?' · Karttavirhe':index===5?' · Häiriösignaali':''}`;
  $('trip-score').textContent=`${Math.round(t.difficulty.score)} p.`;
  const d=t.difficulty;
  $('difficulty-details').textContent=`Perustyö ${d.baseWork.toFixed(1)}, kiertotyö ${d.detourWork.toFixed(1)}, portaalityö ${(d.portalWork||0).toFixed(1)}. Portaalivertailuja ${d.portalChecks||0}, säästettyjä askelia ${d.savedSteps||0}. Kiertotarkistuksia ${d.detourChecks}, lisäaskelia ${d.extraSteps}. Järjestyskerroin ${d.orderFactor.toFixed(3)}. Pisteet = (perustyö + kiertotyö + portaalityö) × järjestyskerroin.`;
  $('trip-rule').textContent=index<4?'Etsi drooni.':index===5?'Etsi drooni ja väärä viesti.':'Etsi drooni ja poistettava karttamerkki.';
  $('clues').replaceChildren();
  for(const id of t.clueIds){const c=document.createElement('span');c.className='clue-number';c.textContent=id;c.setAttribute('aria-label',`Viesti ${id}`);$('clues').append(c)}
  $('trip-count').textContent=`Viestit ${t.clueIds.length} kpl.`;
  $('next').disabled=index===5;$('answer').disabled=false;$('print').disabled=false;
 }
 function renderMap(){
  const R=24,W=Math.sqrt(3)*R,blocked=new Set(card.blocks);
  const svg=Game.cells.map(p=>{
   const x=28+p.c*W+(p.r%2)*W/2,y=28+p.r*1.5*R;
   const pts=Array.from({length:6},(_,k)=>{const a=(60*k-30)*Math.PI/180;return `${x+R*Math.cos(a)},${y+R*Math.sin(a)}`}).join(' ');
   const m=card.landmarks.find(m=>m.id===p.id),b=blocked.has(p.id),portal=(card.portals||[]).includes(p.id);
   return `<g><title>${coord(p.id)}${b?' · lentokieltoalue':portal?' · portaali':''}</title><polygon points="${pts}" fill="${Game.colors[card.terrain[p.id]]}" stroke="#fff"/>${TerrainArt.svg(card.terrain[p.id],x,y,R/(25.8/Math.sqrt(3)))}${b?`<g transform="translate(${x-16} ${y-10})"><rect width="32" height="16" rx="2" fill="url(#barrier-stripes)" stroke="#203f38" stroke-width="2"/></g>`:portal?`<g class="map-portal" transform="translate(${x} ${y-3})"><circle r="17" fill="white"/>${portalIcon.replace('<svg ', '<svg x="-16" y="-13" width="32" height="26" ')}</g>`:m?`<g transform="translate(${x} ${y-3}) scale(.52)"><circle r="24" fill="white" stroke="#b8c5bc" stroke-width="1"/>${Game.markerShape(m.s,m.color)}</g>`:''}<text x="${x}" y="${y+17}" text-anchor="middle" font-size="7.5" fill="${card.terrain[p.id]===0?'white':'#203f38'}">${coord(p.id)}</text></g>`;
  }).join('');
  $('board-map').innerHTML=`<svg viewBox="0 0 540 382" role="img" aria-label="Kartta: karttamerkit, ${card.blocks.length} lentokieltoaluetta ja ${(card.portals||[]).length} portaalia"><defs><pattern id="barrier-stripes" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><rect width="12" height="12" fill="#f7a032"/><rect width="5" height="12" fill="#203f38"/></pattern></defs>${svg}</svg>`;
 }
 function select(i){if(!card||worker)return;index=i;render();save()}
 function setLoading(active){document.body.classList.toggle('loading',active);$('generation-progress').hidden=!active;document.querySelector('.app').setAttribute('aria-busy',String(active));}
 function finish(){clearTimeout(timer);worker?.terminate();worker=null;setLoading(false);$('generate').disabled=false;$('next').disabled=!card||index===5;$('answer').disabled=!card;for(const name of ['easy','normal','challenging','expert'])$('level-'+name).disabled=false}
 function generate(seed){
  if(worker)return;
  seed=seed??crypto.getRandomValues(new Uint32Array(1))[0];
  setLoading(true);$('generate').disabled=true;$('next').disabled=true;$('answer').disabled=true;$('print').disabled=true;
  showLevel();for(const name of ['easy','normal','challenging','expert'])$('level-'+name).disabled=true;
  document.querySelectorAll('#trips button').forEach(b=>b.disabled=true);
  status('Arvotaan uutta raporttia…');
  try{worker=new Worker('worker.js')}catch{finish();status('Avaa sovellus verkkopalvelimelta. Käynnistä paikallisesti Avaa_generaattori.cmd.',true);if(card)render();return}
  timer=setTimeout(()=>{finish();if(card)render();status('Arvonta kesti liian kauan. Kokeile uudelleen.',true)},level==='expert'?180000:level==='challenging'?90000:45000);
  worker.onmessage=({data})=>{
   if(data.status){status(data.status);return}
   finish();
   if(data.error){if(card)render();status(data.error,true);return}
   card=data.card;index=0;render();save();
   const url=new URL(location.href);url.searchParams.set('siemen',card.seed);url.searchParams.set('taso',card.level);history.replaceState(null,'',url);
   status('');
  };
  worker.onerror=()=>{finish();if(card)render();status('Arvonta ei käynnistynyt. Tarkista yhteys ja yritä uudelleen.',true)};
  worker.postMessage({seed,level});
 }
 $('generate').onclick=()=>{pendingLevel=null;$('replace-text').textContent='Nykyinen merkkiasetelma ja kaikki kuusi etsintää korvataan.';if(card)$('replace-dialog').showModal();else generate()};
 $('confirm-generate').onclick=()=>{if(pendingLevel)level=pendingLevel;pendingLevel=null;$('replace-dialog').close();generate()};
 for(const name of ['easy','normal','challenging','expert'])$('level-'+name).onclick=()=>{
  if(worker||level===name)return;
  if(!card){level=name;showLevel();generate();return}
  pendingLevel=name;$('replace-text').textContent=`Vaihdetaan tasolle ${CardLevels.rules[name].label} ja arvotaan uusi raportti. Nykyinen merkkiasetelma ja kaikki kuusi etsintää korvataan.`;$('replace-dialog').showModal();
 };
 $('next').onclick=()=>select(Math.min(5,index+1));
 $('help').onclick=()=>$('help-dialog').showModal();
 $('print').onclick=()=>{if(card)window.print()};
 let mapWasOpen=false;
 addEventListener('beforeprint',()=>{const panel=document.querySelector('.map-panel');mapWasOpen=panel.open;panel.open=true});
 addEventListener('afterprint',()=>{document.querySelector('.map-panel').open=mapWasOpen});
 document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
 $('answer').onclick=()=>{
  const t=card.tasks[index];$('answer-title').textContent=`${$('trip-title').textContent}: ratkaisu`;
  const area=$('answer-content');area.replaceChildren();
  function line(label,value){const p=document.createElement('p');p.className='answer-label';p.textContent=label;const v=document.createElement('p');v.className='answer-value';v.textContent=value;area.append(p,v);return v}
  line('DROONI · RATKAISUKORTIN KOODI',t.key);
  if(t.kind==='skull')line('VÄÄRÄ VIESTI · RATKAISUKORTIN KOODI',t.wrongKey);
  if(t.kind==='disappearance')line('POISTETTAVA KUVIO · RATKAISUKORTIN KOODI',t.removeKey);
  $('answer-dialog').showModal();
 };
 const params=new URL(location.href).searchParams,requested=params.get('siemen')||params.get('raportti')||params.get('kortti'),requestedLevel=CardLevels.rules[params.get('taso')]?params.get('taso'):null;
 level=requestedLevel||'normal';
 try{const saved=JSON.parse(localStorage.getItem(STORE)||localStorage.getItem('drone-game-v1'));if(saved?.card&&['D2','D3-P1'].includes(saved.card.model)&&saved.card.obstacleRules==='O1'&&saved.card.clueRules==='R2'&&CardLevels.accepts(saved.card,saved.card.level,'mobile')&&saved.card.answerScheme==='314160'&&saved.card.landmarks.length>=6){card={...saved.card,levelRules:CardLevels.mobileVersion};index=Math.min(5,Math.max(0,Number(saved.index)||0));if(!requestedLevel)level=card.level}}catch{}
 // Keep an existing card and selected expedition when migrating the old last-two order.
 if(card){const selected=card.tasks[index];card.tasks=[...card.tasks.filter(t=>!t.kind),card.tasks.find(t=>t.kind==='disappearance'),card.tasks.find(t=>t.kind==='skull')].map((t,i)=>({...t,id:i+1}));index=card.tasks.findIndex(t=>t.target===selected.target&&t.kind===selected.kind)}
 if(card&&(!requested||String(card.seed)===requested)&&(!requestedLevel||card.level===requestedLevel)){render();save();status('')}else generate(requested&&/^\d{1,10}$/.test(requested)?Number(requested)>>>0:undefined);
 if('serviceWorker' in navigator&&location.protocol!=='file:')navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
})();
