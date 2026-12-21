let carteActive=false, mapInstance=null, marqueurs=null, toastTimer=null;
const toast = (message) => { if (fen.open && $("#retour-fiche")) {$("#retour-fiche").textContent=message;return;} let t=$("#toast"); if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");t.setAttribute("aria-live","polite");document.body.append(t);} t.textContent=message; t.hidden=false; clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200); };
let favorisCompte = [];
let favorisLocaux = [];
const favoris = () => favorisCompte;
window.lifeExplorerFavoris = ids => {
  favorisCompte = ids;
  for(const bouton of document.querySelectorAll('[data-act="fav"]')) {
    const e=ev(bouton.dataset.id);
    if(!e) continue;
    const actif=ids.includes(e.id);
    bouton.setAttribute("aria-pressed",String(actif));
    bouton.setAttribute("aria-label",(actif?"Retirer des favoris":"Ajouter aux favoris")+" · "+e.titre);
  }
  rFavoris();
};
function ouvrirAccesCompte() { document.querySelector("#bouton-compte").click(); }
document.addEventListener("click", event => {
  const bouton = event.target.closest('[data-vue="rooms"], [data-vue="amis"], [data-vue="notifications"], [data-act="nouvelle"], [data-act="rejoindre"], [data-sortie-faite], [data-sortie-prevue]');
  const favori = event.target.closest('[data-act="fav"]');
  if(favori && document.documentElement.dataset.compteConnecte === "oui" && document.documentElement.dataset.profilPret !== "oui") {event.preventDefault();event.stopImmediatePropagation();ouvrirAccesCompte();return;}
  if (!bouton || document.documentElement.dataset.profilPret === "oui") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  ouvrirAccesCompte();
  const raisons = {amis:"Connecte-toi pour voir les sorties de tes amis.", rooms:"Connecte-toi pour retrouver tes rooms.", notifications:"Connecte-toi pour voir tes demandes."};
  const intro = document.querySelector(".auth-intro p");
  if (intro) intro.textContent = raisons[bouton.dataset.vue] || "Connecte-toi pour continuer.";
}, true);
document.addEventListener("submit", event => {
  if (event.target.dataset.form !== "avis" || document.documentElement.dataset.profilPret === "oui") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  ouvrirAccesCompte();
}, true);
const estFav = id => favoris().includes(id);
/* Favoris sans compte : gardés dans ce navigateur. */
const CLE_FAVORIS = "lifeexplorer-favoris-locaux";
try { const data=JSON.parse(localStorage.getItem(CLE_FAVORIS)); if(Array.isArray(data)) favorisLocaux=data.filter(id=>typeof id==="string"); } catch {}
window.lifeExplorerFavorisLocaux = () => window.lifeExplorerFavoris([...favorisLocaux]);
favorisCompte = [...favorisLocaux];
document.addEventListener("click", event => {
  const b = event.target.closest('[data-act="fav"]');
  if (!b || document.documentElement.dataset.compteConnecte === "oui") return;
  const liste = favorisLocaux.includes(b.dataset.id) ? favorisLocaux.filter(x => x !== b.dataset.id) : [...favorisLocaux, b.dataset.id];
  favorisLocaux=liste;
  try { localStorage.setItem(CLE_FAVORIS, JSON.stringify(liste)); } catch {}
  window.lifeExplorerFavoris(liste);
});
const safeDate = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d||"")) && !Number.isNaN(new Date(d+"T12:00:00").getTime());

function partager(e){const url=new URL(location.pathname,location.origin);url.searchParams.set("event",e.id);const data={title:e.titre,text:`${e.titre} — ${quand(e)}`,url:url.href};if(navigator.share)navigator.share(data).catch(()=>{});else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url.href).then(()=>toast("Lien copié")).catch(()=>toast(url.href));else prompt("Copie ce lien :",url.href);}
