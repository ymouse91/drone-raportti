const CardLevels=(()=>{
 const rules=Object.freeze({easy:{label:'Helppo',min:0,max:3199,blocks:0,portals:0,minimum:250,color:'#397b63'},normal:{label:'Keskitaso',min:3200,max:3999,blocks:4,portals:0,minimum:250,color:'#2a668d'},challenging:{label:'Haastava',min:4000,max:Infinity,blocks:4,portals:0,minimum:250,color:'#a46325'},expert:{label:'Vaikea',min:6500,mobileMin:5500,max:Infinity,blocks:4,portals:2,minimum:600,color:'#7546a0'}});
 const normalMinimum=250,version='D3-L3',mobileVersion='D3-M1';
 function accepts(card,level,profile='print'){
  const r=rules[level];if(!r||!Number.isFinite(card.score)||card.tasks?.length!==6)return false;
  const b=card.blocks||[],p=card.portals||[];
  if(b.length!==r.blocks||p.length!==r.portals||new Set([...b,...p]).size!==b.length+p.length||[...b,...p].some(i=>!Number.isInteger(i)||i<0||i>=120))return false;
  if(card.landmarks.some(m=>b.includes(m.id)||p.includes(m.id))||card.tasks.some(t=>b.includes(t.target)||p.includes(t.target)))return false;
  const total=Math.round(card.score);return total>=(profile==='mobile'?(r.mobileMin??r.min):r.min)&&total<=r.max&&card.tasks.slice(0,4).every(t=>Number.isFinite(t.difficulty?.score)&&t.difficulty.score>=r.minimum);
 }
 return {rules,normalMinimum,version,mobileVersion,accepts};
})();
if(typeof module!=='undefined')module.exports=CardLevels;
