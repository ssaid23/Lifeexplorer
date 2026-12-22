/* Découverte : même sélection pour le graphique, la liste et la carte. */
const icone = nom => `<svg class="ico" aria-hidden="true"><use href="#le-${nom}"/></svg>`;
const dateCourte = new Intl.DateTimeFormat("fr-FR", {weekday:"short",day:"numeric",month:"short",timeZone:"UTC"});
const court = d => dateCourte.format(new Date(d+"T12:00Z"));
const normaliser = valeur => valeur.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/['’\-]/g," ");
const textesRecherche = new WeakMap();
function indexRecherche(e) {
  if (!textesRecherche.has(e)) textesRecherche.set(e, normaliser([e.titre,e.lieu,e.quartier,e.adresse,e.categorie,e.description].join(" ")));
  return textesRecherche.get(e);
}
const ev = id => EVENEMENTS.find(e => e.id === id);
const quand = e => jour(e.date) + (e.heure ? " à " + e.heure : "");
const fen = $("#fen");
let cat = "Tout", jourSel = "", rapide = "", selection = [], limite = 24;
const dateCatalogue = e => e.date;
function datesChoisies(auj) {
  if (jourSel) return [jourSel];
  if (rapide === "auj") return [auj];
  if (rapide === "dem") return [decalerJour(auj,1)];
  if (rapide === "we") return datesWeekend(auj);
  if (rapide === "sept") return Array.from({length:7},(_,i) => decalerJour(auj,i));
  return [];
}
function rFiltres() {
  const auj = iso(0), demain = decalerJour(auj,1);
  const dates = [...new Set([...Array.from({length:29},(_,i) => decalerJour(auj,i+2)), ...EVENEMENTS.map(dateCatalogue).filter(d => d > demain)])].sort();
  $("#jours").replaceChildren(new Option("Toutes les dates",""),new Option("Aujourd’hui",":auj"),
    new Option("Demain",":dem"),new Option("Ce week-end",":we"),new Option("Sur 7 jours",":sept"),
    ...dates.map(d => new Option(court(d),d)));
  if (jourSel && jourSel !== auj && jourSel !== demain && !dates.includes(jourSel)) $("#jours").add(new Option(court(jourSel),jourSel));
  $("#jours").value = rapide ? ":"+rapide : jourSel===auj ? ":auj" : jourSel===demain ? ":dem" : jourSel;
  $("#cats").replaceChildren(new Option("Toutes catégories","Tout"),...CATEGORIES.map(c => new Option(c,c)));
  $("#cats").value = cat;
}
function affiche(e, fiche=false) {
  const fond = COUL[e.categorie] || COUL.Autres;
  const image = /^https:\/\//i.test(e.affiche) ? `<img src="${esc(e.affiche)}" alt="" referrerpolicy="no-referrer" loading="${fiche ? 'eager' : 'lazy'}" decoding="async">` : "";
  return `<div class="visuel" style="--teinte:${fond[0]}"><span>${esc(e.categorie)}</span>${image}</div>`;
}
document.addEventListener("error", event => {
  if (event.target.matches?.(".visuel img, .repere-vignette img")) event.target.remove();
},true);
function coeur(e) {
  const actif = estFav(e.id);
  return `<button class="fav" type="button" data-act="fav" data-id="${esc(e.id)}" aria-pressed="${actif}" aria-label="${actif ? 'Retirer des favoris' : 'Ajouter aux favoris'} · ${esc(e.titre)}">${icone("heart")}</button>`;
}
function carte(e) {
  const lieu = [e.lieu,e.quartier].filter(Boolean).join(" · ") || e.adresse || "Lieu à préciser";
  const dateJour=datesChoisies(iso(0)).find(d=>enCours(e,d));
  const horaire=dateJour&&e.seances?.[dateJour]?.filter(t=>t!=="00:00").join(" / ");
  const date = dateJour&&e.seances?.[dateJour] ? court(dateJour)+(horaire?" · "+horaire:"") : e.fin && e.fin>e.date ? "Jusqu’au "+court(e.fin) : court(e.date)+(e.heure ? " · "+e.heure : "");
  return `<article class="carte">
    <button class="ouvrir-fiche" data-act="ev" data-id="${esc(e.id)}">
      ${affiche(e)}
      <div class="corps">
        <h3 title="${esc(e.titre)}">${esc(e.titre)}</h3>
        <p>${icone("cal")}<time datetime="${e.fin && e.fin>e.date ? e.fin : e.date}">${date}</time></p>
        <p>${icone("pin")}<span title="${esc(lieu)}">${esc(lieu)}</span></p>
        <strong class="prix${e.prix == null ? " inconnu" : ""}">${e.prix == null ? "Tarif à consulter" : prix(e.prix)}</strong>
      </div>
    </button>${coeur(e)}
  </article>`;
}
function afficherLot(ajout=false) {
  const liste=$("#liste");
  const dates=datesChoisies(iso(0));
  const groupes=dates.length ? [
    ["Sorties ponctuelles et séances",selection.filter(e=>!longueDuree(e))],
    ["Activités de longue durée",selection.filter(longueDuree)]
  ].filter(g=>g[1].length) : [["",selection]];
  if(!selection.length) return;
  const quota=Math.max(1,Math.floor(limite/groupes.length));
  liste.innerHTML=groupes.map(([titre,items])=>`<section class="groupe-resultats">${titre?`<div class="separation-sorties"><h3>${titre}</h3><span>${items.length}</span></div>`:""}<div class="grille">${items.slice(0,quota).map(carte).join("")}</div></section>`).join("");
  $("#voir-plus").hidden=carteActive||groupes.every(g=>g[1].length<=quota);
}
function rListe(conserver=false) {
  const q = normaliser($("#q").value.trim()), mots = q.split(/\s+/);
  const quartier = $("#quartier").value, max = $("#prixMax").value, tri = $("#tri").value;
  const auj = iso(0), dates = datesChoisies(auj);
  const base = EVENEMENTS.filter(e => (e.fin || e.date) >= auj && (cat==="Tout" || cat===e.categorie) &&
    (!quartier || e.quartier===quartier) && (max==="" || (e.prix!=null && e.prix<=Number(max))) &&
    (!q || mots.every(mot => indexRecherche(e).includes(mot))));
  rPouls(base,dates,auj);
  selection = dates.length ? base.filter(e => dates.some(d => enCours(e,d))) : [...base];
  selection.sort((a,b) => {
    if(q && tri==="date") {const difference=scoreRecherche(b,q)-scoreRecherche(a,q);if(difference)return difference;}
    if (tri === "titre") return a.titre.localeCompare(b.titre,"fr");
    if (tri === "prix" && a.prix!==b.prix) return (a.prix??Infinity)-(b.prix??Infinity);
    if (tri === "pertinence") return (b.score || 0)-(a.score || 0) || a.date.localeCompare(b.date);
    const dateEffective = e => premierJour(e,dates,auj);
    return (dateEffective(a)+a.heure).localeCompare(dateEffective(b)+b.heure) || (b.score||0)-(a.score||0);
  });
  const n=selection.length;
  document.querySelectorAll("[data-rapide]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.rapide==="gratuit"?max==="0":rapide===b.dataset.rapide)));
  $("#resultats").textContent=n.toLocaleString("fr-FR")+" sortie"+(n===1?"":"s");
  $("#effacer-filtres").hidden=!(q || quartier || max || dates.length || cat!=="Tout" || tri!=="date");
  $(".regler").classList.toggle("actif",!!quartier || tri!=="date" || $("#budget").value==="libre");
  $("#liste").hidden=carteActive;
  $("#voir-plus").hidden=true;
  if (carteActive) { chargerCarte(selection); if(dernieresPositions.length && !dernieresPositions.some(e=>mapInstance.getBounds().contains([e.lat,e.lon])))mapInstance.fitBounds(dernieresPositions.map(e=>[e.lat,e.lon]),{maxZoom:15,padding:[46,60],animate:false}); return; }
  if (!conserver) limite=24;
  $("#liste").innerHTML=n ? '<div class="grille"></div>' :
    '<div class="aucun"><h3>Aucune sortie trouvée</h3><p>Essaie une autre date ou élargis ta recherche.</p><button class="btn clair" data-act="reset">Voir toutes les sorties</button></div>';
  afficherLot();
}
function render() {
  const quartiers = [...new Set(EVENEMENTS.map(e=>e.quartier).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"fr",{numeric:true}));
  const q=$("#quartier"), avant=q.value;
  q.replaceChildren(new Option("Tous les quartiers",""),...quartiers.map(x=>new Option(x,x)));
  if (quartiers.includes(avant)) q.value=avant;
  rFiltres(); rListe(); rMesRooms(); rFavoris();
  if(document.activeElement===$("#q"))afficherSuggestions();
}
function options(ouvert) {
  $(".regler").setAttribute("aria-expanded",String(ouvert));
  $("#options").hidden=!ouvert;
}
$(".regler").onclick=()=>options($("#options").hidden);
$("#jours").onchange=event=>{
  const valeur=event.target.value;
  rapide=valeur.startsWith(":")?valeur.slice(1):"";
  jourSel=rapide?"":valeur;
  rListe();
};
document.querySelector(".rapides").onclick=event=>{
  const b=event.target.closest("[data-rapide]"); if(!b)return;
  const v=b.dataset.rapide;
  if(v==="gratuit"){const actif=$("#prixMax").value!=="0"; $("#prixMax").value=actif?"0":""; $("#budget").value=actif?"0":""; b.setAttribute("aria-pressed",String(actif));}
  else {rapide=rapide===v?"":v; jourSel=""; rFiltres();}
  rListe();
};
$("#cats").onchange=event=>{cat=event.target.value;rListe();};
$("#budget").onchange=event=>{
  const valeur=event.target.value;
  if (valeur==="libre") {options(true); $("#prixMax").focus(); return;}
  $("#prixMax").value=valeur;
  rListe();
};
$("#prixMax").oninput=event=>{
  const valeur=event.target.value;
  $("#budget").value=["","0","10","15","25","50"].includes(valeur)?valeur:"libre";
  if(event.target.validity.valid) rListe();
};
$("#quartier").onchange=$("#tri").onchange=()=>rListe();

$("#voir-plus").onclick=()=>{limite+=24;afficherLot(true);};
$("#effacer-filtres").onclick=()=>{
  cat="Tout"; jourSel=rapide="";
  $("#q").value=$("#quartier").value=$("#prixMax").value=$("#budget").value="";
  masquerSuggestions();
  $("#tri").value="date";
  options(false);rFiltres();rListe();
};
