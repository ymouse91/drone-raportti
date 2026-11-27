const Data=require('../data.js');
function independent(board){
 const blocked=new Set(board.blocks),valid=Array.from({length:120},(_,i)=>i).filter(i=>!blocked.has(i));
 const position=i=>[i%12-Math.floor(Math.floor(i/12)/2),Math.floor(i/12)];
 const distance=(a,b)=>{const [q,r]=position(a),[u,v]=position(b);return (Math.abs(q-u)+Math.abs(r-v)+Math.abs(q+r-u-v))/2};
 const neighbors=Array.from({length:120},(_,i)=>Array.from({length:120},(_,j)=>j).filter(j=>distance(i,j)===1));
 const matrix=Array.from({length:120},(_,i)=>Array.from({length:120},(_,j)=>blocked.has(i)||blocked.has(j)?Infinity:i===j?0:distance(i,j)===1?1:Infinity));
 if(board.portals?.length){const [a,b]=board.portals;if(!valid.includes(a)||!valid.includes(b)||a===b)throw Error('Invalid portals');matrix[a][b]=matrix[b][a]=1;}
 for(const k of valid)for(const i of valid)for(const j of valid)matrix[i][j]=Math.min(matrix[i][j],matrix[i][k]+matrix[k][j]);
 const edges=valid.filter(i=>neighbors[i].length<6);
 function test(i,r,markers=board.landmarks){
  if(blocked.has(i)||(board.portals||[]).includes(i))return false;
  const values=ref=>{
   const ids=ref.kind==='markers'?markers.filter(m=>m.s===ref.shape&&(ref.color===null||m.color===ref.color)).map(m=>m.id):ref.kind==='edge'?edges:valid.filter(j=>board.terrain[j]===ref.t);
   const ds=ids.map(j=>matrix[i][j]);return ref.kind==='markers'?ds:[Math.min(...ds)];
  };
  if(r.kind==='terrain')return (board.terrain[i]===r.t)!==r.negate;
  if(r.kind==='neighbor'){const n=neighbors[i].filter(j=>board.terrain[j]===r.t).length;return r.op==='exists'?n>0:n===r.n}
  if(r.kind==='boundary')return [r.a,r.b].every(t=>neighbors[i].some(j=>board.terrain[j]===t));
  const a=values(r.ref);
  if(r.kind==='distance')return a.every(v=>r.op==='le'?v<=r.n:r.op==='gt'?v>r.n:v===r.n);
  if(r.kind==='range')return a.every(v=>v>=r.lo&&v<=r.hi);
  const b=values(r.other);return a.every(x=>b.every(y=>r.kind==='equal'?x===y:r.kind==='closer'?x<y:x+r.n===y));
 }
 function solve(task,ids=task.clueIds){
  const out=[],removals=board.landmarks.filter(m=>board.landmarks.filter(n=>n.s===m.s&&n.color===m.color).length>1);
  for(const i of valid.filter(i=>!(board.portals||[]).includes(i))){
   if(task.kind==='disappearance')for(const rm of removals){if(i===rm.id)continue;const markers=board.landmarks.filter(m=>m!==rm);if(ids.every(n=>test(i,Data.catalog[n-1].rule,markers)))out.push([i,rm.id])}
   else {const falseIds=ids.filter(n=>!test(i,Data.catalog[n-1].rule));if(falseIds.length===(task.kind==='skull'?1:0))out.push([i,task.kind==='skull'?falseIds[0]:null])}
  }
  return out;
 }
 return {test,solve,matrix,valid};
}

module.exports=independent;
