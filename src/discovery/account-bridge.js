let carteActive=false, mapInstance=null, marqueurs=null, toastTimer=null;
const toast = (message) => { if (fen.open && $("#retour-fiche")) {$("#retour-fiche").textContent=message;return;} let t=$("#toast"); if(!t){t=document.createElement("div");t.id="toast";t.className="toast";t.setAttribute("role","status");t.setAttribute("aria-live","polite");document.body.append(t);} t.textContent=message; t.hidden=false; clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.hidden=true,3200); };
let favorisCompte = [];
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
  const bouton = event.target.closest('[data-vue="favoris"], [data-vue="rooms"], [data-vue="amis"], [data-vue="notifications"], [data-act="fav"], [data-act="nouvelle"], [data-act="rejoindre"], [data-sortie-faite], [data-sortie-prevue]');
  if (!bouton || document.documentElement.dataset.profilPret === "oui") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  ouvrirAccesCompte();
}, true);
document.addEventListener("submit", event => {
  if (event.target.dataset.form !== "avis" || document.documentElement.dataset.profilPret === "oui") return;
  event.preventDefault();
  event.stopImmediatePropagation();
  ouvrirAccesCompte();
}, true);
const estFav = id => favoris().includes(id);
const safeDate = d => /^\d{4}-\d{2}-\d{2}$/.test(String(d||"")) && !Number.isNaN(new Date(d+"T12:00:00").getTime());

function partager(e){const url=new URL(location.pathname,location.origin);url.searchParams.set("event",e.id);const data={title:e.titre,text:`${e.titre} — ${quand(e)}`,url:url.href};if(navigator.share)navigator.share(data).catch(()=>{});else if(navigator.clipboard?.writeText)navigator.clipboard.writeText(url.href).then(()=>toast("Lien copié")).catch(()=>toast(url.href));else prompt("Copie ce lien :",url.href);}
