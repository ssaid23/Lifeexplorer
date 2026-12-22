const CACHE_EVENTS="lifeexplorer-events-cache-v1", CACHE_TTL=6*60*60*1000;
const validerEvenements = d => {
  if(!Array.isArray(d)) throw new Error("Le fichier événements doit contenir un tableau JSON.");
  return d.filter(e=>e&&typeof e==="object"&&typeof e.id==="string"&&typeof e.titre==="string"&&e.titre.trim()&&safeDate(e.date))
    .map(e=>({...e,id:String(e.id),titre:String(e.titre).slice(0,180),categorie:String(e.categorie||"Autres"),date:e.date, fin:safeDate(e.fin)&&e.fin>=e.date?e.fin:e.date, seances: e.seances && typeof e.seances==='object' && !Array.isArray(e.seances) ? Object.fromEntries(Object.entries(e.seances).filter(([d,h])=>safeDate(d)&&Array.isArray(h)).map(([d,h])=>[d,h.filter(t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t))])) : null,
      heure:/^([01]\d|2[0-3]):[0-5]\d$/.test(String(e.heure||""))?e.heure:"",lieu:String(e.lieu||""),adresse:String(e.adresse||""),
      quartier:String(e.quartier||""),description:String(e.description||""),prix:e.prix===""||e.prix==null?null:(Number.isFinite(+e.prix)?+e.prix:null),
      emoji:String(e.emoji||"🎉"),affiche:typeof e.affiche==="string"?e.affiche:"",lien:typeof e.lien==="string"?e.lien:""})).filter(e=>e.cible==="18-25");
};
let dernierCatalogue=false;
function utiliserCatalogue(data) {
  const clean=validerEvenements(data);
  if (!clean.length) throw Error("Catalogue vide");
  EVENEMENTS=clean;
  dernierCatalogue=true;
  render();
}
async function chargerCatalogue() {
  try {
    const cached=JSON.parse(localStorage.getItem(CACHE_EVENTS)||"null");
    if (cached && Date.now()-cached.time<CACHE_TTL) utiliserCatalogue(cached.data);
  } catch {}
  const etat=$("#etat-chargement");
  const controle=new AbortController(), delai=setTimeout(()=>controle.abort(),12000);
  try {
    const reponse=await fetch("evenements.json",{cache:"no-cache",signal:controle.signal});
    if(!reponse.ok) throw Error("HTTP "+reponse.status);
    utiliserCatalogue(await reponse.json());
    etat.hidden=true;
    try {localStorage.setItem(CACHE_EVENTS,JSON.stringify({time:Date.now(),data:EVENEMENTS}));} catch {}
  } catch {
    etat.innerHTML= (dernierCatalogue?"Dernier catalogue disponible affiché.":"Impossible de charger les événements.")+' <button class="btn clair" id="relancer">Réessayer</button>';
    $("#relancer").onclick=()=>{etat.textContent="Chargement…"; chargerCatalogue();};
    if (!dernierCatalogue) $("#liste").replaceChildren();
  } finally {clearTimeout(delai);}
  const partage=paramsURL.get("event");
  if (partage && dernierCatalogue && !paramsURL.has("mon-profil")) ouvrirEv(partage);
}
