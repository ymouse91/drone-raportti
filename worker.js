importScripts('landmarks.js','data.js','rules.js','levels.js','generator.js','difficulty.js');
self.onmessage=({data})=>{
 try{
  const card=CardGenerator.generate(data.seed,attempt=>self.postMessage({status:'Etsitään sopivaa asetelmaa…',attempt}),{level:data.level||'normal',profile:'mobile'});
  self.postMessage({status:'Lasketaan etsintöjen vaikeutta…'});
  self.postMessage({card});
 }catch(e){self.postMessage({error:e.message||'Arvonta epäonnistui.'})}
};
