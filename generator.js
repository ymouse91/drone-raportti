/* Standalone physical-game generator. All 68 IDs are eligible. */
const CardGenerator=(()=>{
const G=typeof module!=='undefined'?require('./rules.js'):Game;
const data=typeof module!=='undefined'?require('./data.js'):CardData;
// A soft mixture: half paired proposals, half unrestricted proposals.
function sampleBlocks(rand,options={}){
 const all=Array.from({length:120},(_,i)=>i),bias=options.pairBias??.5;
 for(let trial=0;trial<1000;trial++){
  const free=[...all],chosen=[];
  const take=id=>{free.splice(free.indexOf(id),1);chosen.push(id);};
  if(rand(1000)<bias*1000){
   for(let pair=0;pair<2;pair++){
    const anchor=free[rand(free.length)];take(anchor);
    const distance=rand(4)<3?1:2;
    let nearby=free.filter(id=>G.distances[anchor][id]===distance);
    if(!nearby.length)nearby=free.filter(id=>G.distances[anchor][id]<=2);
    take(nearby[rand(nearby.length)]);
   }
  }else{for(let i=0;i<4;i++)take(free[rand(free.length)]);}
  chosen.sort((a,b)=>a-b);
  if(options.excludeBlocks&&chosen.join(',')===[...options.excludeBlocks].sort((a,b)=>a-b).join(','))continue;
  try{G.routing({blocks:chosen});return chosen;}catch{}
 }
 throw Error('Yhtenäistä lentokieltoalueasetelmaa ei löytynyt.');
}
// Six small shape families, rotated and translated around the existing landmarks.
const blockShapes=[[[0,0],[1,0],[2,0],[3,0]],[[0,0],[1,0],[0,1],[1,1]],[[0,0],[1,0],[1,1],[1,2]],[[0,0],[1,0],[0,1],[-1,1]],[[0,0],[1,0],[3,1],[4,1]],[[0,0],[1,0],[0,3],[1,3]]];
function selectBlocks(board,rand,anchorTarget,options={}){
 const forbidden=new Set([...board.landmarks.map(m=>m.id),...(board.portals||[]),anchorTarget]);
 const base=G.routing({...board,blocks:[]}),candidates=[];
 const probe=G.cells.filter(c=>(c.r%3===1&&c.c%3===1)||c.id===anchorTarget).map(c=>c.id);
 // Retain variety: shapes may be anywhere; half the anchors favour the inner board.
 for(let family=0;family<blockShapes.length;family++){
  for(let trial=0;trial<16;trial++){
   const centres=rand(2)?G.cells.filter(c=>c.r>=2&&c.r<=7&&c.c>=2&&c.c<=9):G.cells;
   const centre=centres[rand(centres.length)],turns=rand(6);
   const ids=blockShapes[family].map(([q,r])=>{
    for(let k=0;k<turns;k++)[q,r]=[-r,q+r];
    const row=centre.r+r,col=centre.q+q+Math.floor(row/2);
    return row>=0&&row<10&&col>=0&&col<12?row*12+col:-1;
   });
   if(ids.some(i=>i<0||forbidden.has(i))||new Set(ids).size!==4)continue;
   if(options.excludeBlocks&&[...ids].sort((a,b)=>a-b).join(',')===[...options.excludeBlocks].sort((a,b)=>a-b).join(','))continue;
   try{G.routing({blocks:ids});const routes=G.routing({...board,blocks:ids});let score=0;
    for(const cell of probe){if(ids.includes(cell)||(board.portals||[]).includes(cell))continue;let affected=false;
     for(const m of board.landmarks){const extra=routes[cell][m.id]-base[cell][m.id];if(extra>0){affected=true;score+=Math.min(3,extra)*(cell===anchorTarget?3:1);}}
     if(affected)score+=8;
    }
    candidates.push({blocks:ids.sort((a,b)=>a-b),score});break;
   }catch{}
  }
 }
 for(let freeTrial=0;freeTrial<2;freeTrial++){
  for(let tries=0;tries<12;tries++){
   const ids=sampleBlocks(rand,options);if(ids.some(i=>forbidden.has(i)))continue;
   const routes=G.routing({...board,blocks:ids});let score=0;
   for(const cell of probe){if(ids.includes(cell)||(board.portals||[]).includes(cell))continue;let affected=false;
    for(const m of board.landmarks){const extra=routes[cell][m.id]-base[cell][m.id];if(extra>0){affected=true;score+=Math.min(3,extra)*(cell===anchorTarget?3:1);}}
    if(affected)score+=8;
   }
   candidates.push({blocks:ids,score});break;
  }
 }
 if(!candidates.length)return null;
 candidates.sort((a,b)=>b.score-a.score);return candidates[0].blocks;
}
// Score portal proposals after obstacles, balancing shortcuts and retained detours.
function selectPortals(board,rand,anchorTarget){
 const forbidden=new Set([...board.landmarks.map(m=>m.id),...board.blocks,anchorTarget]);
 const free=G.cells.map(c=>c.id).filter(id=>!forbidden.has(id));
 const base=G.routing({...board,portals:[]}),plain=G.routing({...board,blocks:[],portals:[]});
 let best=null,bestScore=-Infinity;
 for(let trial=0;trial<12;trial++){
  const near=free.filter(id=>board.landmarks.some(m=>G.distances[id][m.id]<=2));
  const starts=near.length&&rand(4)!==0?near:free,a=starts[rand(starts.length)];
  const far=free.filter(b=>G.distances[a][b]>=7);if(!far.length)continue;
  const b=far[rand(far.length)];
  const via=(table,i,j)=>Math.min(table[i][j],table[i][a]+1+table[b][j],table[i][b]+1+table[a][j]);
  let blockTargets=0,portalTargets=0,bothTargets=0;
  for(const c of G.cells){if(board.blocks.includes(c.id)||c.id===a||c.id===b)continue;let block=false,portal=false;
   for(const m of board.landmarks){const route=via(base,c.id,m.id);if(route>via(plain,c.id,m.id))block=true;if(route<base[c.id][m.id])portal=true;}
   blockTargets+=block;portalTargets+=portal;bothTargets+=block&&portal;
  }
  const score=3*Math.min(blockTargets,portalTargets)+blockTargets+portalTargets+2*bothTargets;
  if(score>bestScore){bestScore=score;best=[a,b];}
 }
 return best;
}
function portalChangesDistance(board,rule,target){
 if(!board.portals?.length)return false;
 const ctx=G.context(board);
 return [rule.ref,rule.other].filter(Boolean).some(ref=>{const g=ctx.group(ref);return g.values[target].some((d,i)=>d<g.baseValues[target][i]);});
}
// A cheap sufficient test of necessity: the intended target/auxiliary answer stops satisfying the clues.
function portalEssentialTargets(card){
 if(!card.portals?.length)return 0;
 return card.tasks.filter(t=>{
  const board={...card,portals:[],landmarks:t.kind==='disappearance'?card.landmarks.filter(m=>m.id!==t.removedMarkerId):card.landmarks};
  return t.clueIds.some(id=>G.compile(board,data.catalog[id-1].rule)(t.target)!==!(t.kind==='skull'&&id===t.wrongClueId));
 }).length;
}
// Count searches whose chosen messages have a shorter distance at the actual drone location.
function portalUsefulness(card){
 if(!card.portals?.length)return 0;
 return card.tasks.filter(t=>{
  const board=t.kind==='disappearance'?{...card,landmarks:card.landmarks.filter(m=>m.id!==t.removedMarkerId)}:card;
  return t.clueIds.some(id=>!(t.kind==='skull'&&id===t.wrongClueId)&&G.detourDetails(board,data.catalog[id-1].rule,t.target).savedSteps>0);
 }).length;
}
const baselineContexts=new WeakMap();
function blockChangesDistance(board,rule,target){
 if(!board.blocks?.length)return false;
 if(!baselineContexts.has(board))baselineContexts.set(board,G.context({...board,blocks:[]}));
 const current=G.context(board),base=baselineContexts.get(board);
 return [rule.ref,rule.other].filter(Boolean).some(ref=>current.group(ref).values[target].some((d,i)=>d>base.group(ref).values[target][i]));
}
// Compare relevant distances at the true target, retaining the portal pair.
function blockUsefulness(card){
 if(!card.blocks?.length)return 0;
 return card.tasks.filter(t=>{
  const board=t.kind==='disappearance'?{...card,landmarks:card.landmarks.filter(m=>m.id!==t.removedMarkerId)}:card;
  return t.clueIds.some(id=>!(t.kind==='skull'&&id===t.wrongClueId)&&blockChangesDistance(board,data.catalog[id-1].rule,t.target));
 }).length;
}
function generate(seed,progress=()=>{},options={}){
const difficulty=typeof module!=='undefined'?require('./difficulty.js'):CardDifficulty;
const levels=typeof module!=='undefined'?require('./levels.js'):CardLevels;
options={...options};const level=options.portals?'expert':options.level||'normal';options.portals=level==='expert';if(level==='easy')options.blocks=[];if(!levels.rules[level])throw Error('Tuntematon vaikeustaso.');
const catalog=data.catalog;
const active=catalog,all=Array.from({length:120},(_,i)=>i),UNIVERSE=(1n<<120n)-1n;
let state=seed>>>0;const rand=n=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return Math.floor(state/4294967296*n)};
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){let j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a};
const coord=i=>String.fromCharCode(65+i%12)+(1+Math.floor(i/12));
const layoutFirst=level!=='easy'&&options.blocks===undefined&&options.placementMode!=='legacy';
let blocks=[...(options.blocks??(layoutFirst?[]:sampleBlocks(rand,options)))],blocked=new Set(blocks);
let FULL=blocks.reduce((m,i)=>m&~(1n<<BigInt(i)),UNIVERSE);
let keyable=all.filter(i=>!blocked.has(i)&&data.solutionGrid.includes(coord(i)));
const bit=i=>1n<<BigInt(i),pop=x=>{let n=0;while(x){x&=x-1n;n++}return n};
const use=Object.fromEntries(active.map(c=>[c.id,0]));
const refs=[0,1,3].flatMap(shape=>[0,1].map(color=>({shape,color})));
function masks(board){return catalog.map(c=>{const f=G.compile(board,c.rule);return all.reduce((m,i)=>f(i)?m|bit(i):m,0n)})}
function duplicateCost(board,c){return [c.rule.ref,c.rule.other].filter(r=>r?.kind==='markers'&&board.landmarks.filter(m=>m.s===r.shape&&m.color===r.color).length>1).length}
function key(value){const k=data.solutionGrid.indexOf(value);if(k<0)throw Error('Vastaukselle ei ole ratkaisukortin koodia.');return String.fromCharCode(65+Math.floor(k/20))+(k%20+1)}
function keyed(task,target,prefix='key'){task[prefix]=key(coord(target))}
function search(pool,ms,target,count,initial,required,accept,maxNodes=3500,bonus=()=>0){
 const targetBit=bit(target);let budget=maxNodes;
 pool=shuffle(pool).sort((a,b)=>(use[a.id]||0)-(use[b.id]||0)||bonus(b)-bonus(a));
 const chosen=required?[required]:[];if(required&&!pool.includes(required))return null;
 function dfs(start,remain){
  if(--budget<0)return null;
  if(chosen.length===count){if(remain!==targetBit||!accept(chosen))return null;
   if(chosen.some((_,k)=>chosen.filter((_,j)=>j!==k).reduce((m,c)=>m&ms[c.id-1],initial)===targetBit))return null;
   return [...chosen];}
  if(remain===targetBit)return null;
  for(let j=start;j<pool.length;j++){const c=pool[j];if(chosen.some(q=>q.family===c.family))continue;const next=remain&ms[c.id-1];if(next===remain||!(next&targetBit))continue;
   chosen.push(c);const r=dfs(j+1,next);chosen.pop();if(r)return r;if(budget<0)return null;}
  return null;
 }
 return dfs(0,required?initial&ms[required.id-1]:initial);
}
function normal(board,ms,index,used,anchor){
 const count=options.portals?4:[3,4,3,4][index],limit=options.portals?3:index<2?1:index===2?2:3;
 const targets=shuffle(keyable.filter(t=>!used.has(t)&&!(board.portals||[]).includes(t)));
 if(layoutFirst&&options.blockPreference!==false){
  const routes=G.routing(board),base=G.routing({...board,blocks:[]}),noPortal=options.portals?G.routing({...board,portals:[]}):routes;
  const impact=new Map(targets.map(id=>{
   const b=board.landmarks.filter(m=>routes[id][m.id]>base[id][m.id]).length;
   const p=options.portalPreference!==false?board.landmarks.filter(m=>routes[id][m.id]<noPortal[id][m.id]).length:0;
   return [id,options.portals?(b>0&&p>0?6:0)+Math.min(3,b)+Math.min(3,p):b];
  }));
  targets.sort((a,b)=>impact.get(b)-impact.get(a));
 }
 for(const target of targets.slice(0,45)){
  const pool=active.filter(c=>c.tier<=limit&&(options.portals||index!==3||c.tier<3||c.id===anchor)&&pop(ms[c.id-1])>= (c.tier===3?2:5)&&pop(ms[c.id-1])<=115&&(ms[c.id-1]&bit(target))&&(options.portals||index!==0||duplicateCost(board,c)===0));
  const found=search(pool,ms,target,count,FULL,index===3?catalog[anchor-1]:null,cs=>index===1?cs.filter(c=>duplicateCost(board,c)>0).length<=1:index===2?cs.some(c=>c.tier===2):index===3?cs.some(c=>c.tier===2):true,3500,layoutFirst?c=>Number(blockChangesDistance(board,c.rule,target))+(options.portalPreference!==false?Number(portalChangesDistance(board,c.rule,target)):0):()=>0);
  if(found){const t={id:index+1,level:[1,1,2,3][index],count,target,clueIds:found.map(c=>c.id).sort((a,b)=>a-b)};keyed(t,target);return t;}
 }return null;
}
function skull(board,ms,used,required){
 for(let attempt=0;attempt<350;attempt++){
  const target=keyable[rand(keyable.length)];if(used.has(target)||(board.portals||[]).includes(target))continue;
  const pool=active.filter(c=>(ms[c.id-1]&bit(target))&&pop(ms[c.id-1])>=2&&pop(ms[c.id-1])<=115);
  const truth=search(pool,ms,target,4,FULL,required?catalog[required-1]:null,()=>true,1200);if(!truth)continue;
  for(const wrong of shuffle(active.filter(c=>data.solutionGrid.includes(String(c.id).padStart(2,'0'))&&!(ms[c.id-1]&bit(target))&&ms[c.id-1]&&!truth.some(t=>t.family===c.family)))){
   const cs=[...truth,wrong];let candidates=0n;
   for(let k=0;k<5;k++){let v=FULL;for(let j=0;j<5;j++)if(j!==k)v&=ms[cs[j].id-1];v&=FULL^ms[cs[k].id-1];candidates|=v;}
   if(candidates!==bit(target))continue;
   const t={id:5,kind:'skull',level:3,count:5,target,wrongClueId:wrong.id,clueIds:cs.map(c=>c.id).sort((a,b)=>a-b)};keyed(t,target);
   t.wrongKey=key(String(wrong.id).padStart(2,'0'));return t;
  }
 }return null;
}
function removal(board,original,used){
 const removals=board.landmarks.filter(m=>board.landmarks.filter(n=>n.s===m.s&&n.color===m.color).length>1);
 const sets=removals.map(m=>masks({...board,landmarks:board.landmarks.filter(n=>n!==m)}));
 let full=removals.reduce((m,_,k)=>m|(FULL<<BigInt(k*120)),0n);
 removals.forEach((m,k)=>full &= ~bit(k*120+m.id));
 const combined=catalog.map((_,i)=>sets.reduce((m,s,k)=>m|((s[i]&~bit(removals[k].id))<<BigInt(k*120)),0n));
 for(let a=0;a<35;a++){
  if(!removals.length)return null;const k=rand(removals.length),target=keyable[rand(keyable.length)];if(used.has(target)||(board.portals||[]).includes(target)||target===removals[k].id||!keyable.includes(removals[k].id))continue;
  const pair=k*120+target,mask=bit(pair),pool=active.filter(c=>combined[c.id-1]&mask);
  const anchors=shuffle(pool.filter(c=>!(original[c.id-1]&bit(target))));
  for(const anchor of anchors.slice(0,2))for(const count of [4,5]){
   const found=search(pool,combined,pair,count,full,anchor,cs=>cs.reduce((m,c)=>m&original[c.id-1],FULL)===0n,400);
   if(found){const t={id:6,kind:'disappearance',level:3,count,target,removedMarkerId:removals[k].id,clueIds:found.map(c=>c.id).sort((a,b)=>a-b)};keyed(t,target);keyed(t,t.removedMarkerId,'removeKey');return t;}
  }
 }return null;
}
function layout(anchor){
 const clue=catalog[anchor-1],target=keyable[rand(keyable.length)],r=clue.rule;
 const occupied=new Set(),landmarks=[];
 function add(ref,choices){const available=choices.filter(i=>!occupied.has(i)&&!blocked.has(i));if(!available.length)return false;const id=available[rand(available.length)];occupied.add(id);landmarks.push({s:ref.shape,color:ref.color,id});return true}
 const distance=2+rand(3),delta=r.kind==='difference'?r.n:r.kind==='closer'?1:0;
 if(!add(r.ref,all.filter(i=>G.distances[target][i]===distance))||!add(r.other,all.filter(i=>G.distances[target][i]===distance+delta)))return null;
 for(const ref of refs)if(!landmarks.some(m=>m.s===ref.shape&&m.color===ref.color)){
  add(ref,all);if(options.portals&&options.portalDense!==false||rand(2))add(ref,all);
 }
 // At least one duplicated group is necessary for the removal expedition.
 if(landmarks.length===6){const ref=refs.find(q=>q.shape!==r.ref.shape||q.color!==r.ref.color);add(ref,all)}
 let portals=[];
 if(options.portals&&!layoutFirst){const free=all.filter(i=>!occupied.has(i)&&!blocked.has(i));const a=free[rand(free.length)],far=free.filter(b=>G.distances[a][b]>=7);if(!far.length)return null;portals=[a,far[rand(far.length)]];}
 return {terrain:data.terrain,landmarks,blocks,layoutTarget:target,...(portals.length?{portals}: {})};
}

 let preferenceFallback=null,preferenceSearchUntil=0;
 const preferenceRank=card=>(options.blockPreference===false?0:Math.min(2,card.blockUsefulTasks||0))+(options.portalPreference===false?0:Math.min(2,card.portalUsefulTasks||0)+Math.min(1,card.portalEssentialTargets||0));
 for(let attempt=0;attempt<(options.maxAttempts||(['challenging','expert'].includes(level)?4000:1500));attempt++){
  if(preferenceFallback&&attempt>=preferenceSearchUntil)return preferenceFallback;
  if(attempt%5===0)progress(attempt);
  if(layoutFirst){blocks=[];blocked=new Set();keyable=all.filter(i=>data.solutionGrid.includes(coord(i)));}
  const anchor=59+rand(10),board=layout(anchor);if(!board)continue;
  if(layoutFirst){const selected=selectBlocks(board,rand,board.layoutTarget,options);if(!selected)continue;blocks=selected;blocked=new Set(blocks);keyable=all.filter(i=>!blocked.has(i)&&data.solutionGrid.includes(coord(i)));board.blocks=blocks;}
  if(layoutFirst&&options.portals){const pair=selectPortals(board,rand,board.layoutTarget);if(!pair)continue;board.portals=pair;}
  delete board.layoutTarget;
  FULL=[...blocks,...(board.portals||[])].reduce((m,i)=>m&~bit(i),UNIVERSE);
  const ms=masks(board);if(pop(ms[anchor-1])<4)continue;
  const tasks=[],used=new Set(),fourth=normal(board,ms,3,used,anchor);if(!fourth)continue;used.add(fourth.target);
  let fail=false;
  for(let j=0;j<3;j++){const t=normal(board,ms,j,used);if(!t){fail=true;break}tasks.push(t);used.add(t.target)}
  if(fail)continue;tasks.push(fourth);
  const s=skull(board,ms,used,null);if(!s)continue;tasks.push(s);used.add(s.target);
  const r=removal(board,ms,used);if(!r)continue;tasks.push(r);
  // The adjacency rule is evaluated after the final difficulty ordering.
  const counts=new Map();for(const t of tasks)for(const n of t.clueIds)counts.set(n,(counts.get(n)||0)+1);
  if([...counts.values()].some(n=>n>2))continue;
  const card=difficulty.score({...board,tasks,seed:seed>>>0,attempts:attempt+1,answerScheme:'314160'});
  if(!difficulty.clueUsageValid(card))continue;
  if(blocks.length&&!options.portals&&card.tasks.slice(0,4).every(t=>t.difficulty.detourWork===0))continue;
  if(options.portals&&(card.score<(options.profile==='mobile'?levels.rules.expert.mobileMin:levels.rules.expert.min)||card.tasks.slice(0,4).some(t=>t.difficulty.score<(options.minimumNormal||600))))continue;
  if(!levels.accepts(card,level,options.profile))continue;
  if(options.acceptCard&&!options.acceptCard(card))continue;
  if(options.portals)card.portalRules='P1.1';card.obstacleRules='O1';card.clueRules='R2';card.level=level;card.levelRules=options.profile==='mobile'?levels.mobileVersion:levels.version;card.generationProfile=options.profile||'print';card.layoutRules=layoutFirst?(options.portals?'L3-balanced-portals':'L2-marker-first'):'L1';
  card.blockUsefulTasks=blockUsefulness(card);
  if(options.portals){card.portalUsefulTasks=portalUsefulness(card);card.portalEssentialTargets=portalEssentialTargets(card);}
  if(preferenceFallback){if(preferenceRank(card)>preferenceRank(preferenceFallback))return card;continue;}
  const weakBlocks=blocks.length&&options.blockPreference!==false&&card.blockUsefulTasks<2;
  const weakPortal=options.portals&&options.portalPreference!==false&&(card.portalUsefulTasks<2||card.portalEssentialTargets<1)&&rand(3)===0;
  // Share one short look-ahead across both preferences; never stack extra searches.
  if(weakBlocks||weakPortal){preferenceFallback=card;preferenceSearchUntil=attempt+21;continue;}
  return card;
 }
 if(preferenceFallback)return preferenceFallback;
 throw Error('Sopivaa raporttia ei löytynyt. Arvo uudelleen.');
}
return {generate,sampleBlocks,selectBlocks,selectPortals,portalEssentialTargets,portalUsefulness,blockUsefulness};
})();
if(typeof module!=='undefined')module.exports=CardGenerator;
