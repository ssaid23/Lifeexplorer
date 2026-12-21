const {test}=require("node:test");
const assert=require("node:assert/strict");
const {convertir,importer}=require("./import");
const now=new Date(Date.now()+86400000).toISOString();
const event={id:"base",title:"Concert jazz",audience:"Tout public",price_type:"gratuit",date_start:now};
test("écarte les ateliers enfants et le sport seniors, conserve le public adulte",()=>{
  for(const title of ["Sport Seniors en plein air", "Atelier pour les enfants","Atelier parents-enfants","Visite-atelier 6/10 ans"]) assert.equal(convertir({...event,title}),null,title);
  assert.equal(convertir({...event,title:"Spectacle de magie"}).categorie,"Spectacles");
  assert.equal(convertir({...event,title:"Tournoi de jeux"}).categorie,"Sport & jeux");
  assert.ok(convertir({...event,title:"Concert de musique pour tous"}));
});
test("la relecture vide conserve les événements non relus",async()=>{
 const data=await importer({fetchPage:async()=>({ok:true,json:async()=>({results:[event,{...event,id:"autre"}],total_count:2})}),simulation:true});
 assert.equal(data.length,2);
});

test("une décision négative retire une seule sortie et ne supprime pas les non relues",async()=>{
 const fs=require("node:fs"), os=require("node:os"), path=require("node:path");
 const directory=fs.mkdtempSync(path.join(os.tmpdir(),"lifeexplorer-decisions-"));
 try {
   const decisionsPath=path.join(directory,"decisions.json");
   fs.writeFileSync(decisionsPath,JSON.stringify({qbase:false}));
   const data=await importer({fetchPage:async()=>({ok:true,json:async()=>({results:[event,{...event,id:"autre"}],total_count:2})}),simulation:true,decisionsPath});
   assert.deepEqual(data.map(x=>x.id),["qautre"]);
 } finally {fs.rmSync(directory,{recursive:true,force:true});}
});
