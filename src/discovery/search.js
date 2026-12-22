
function scoreRecherche(e,q) {
  const titre=normaliser(e.titre||""), lieu=normaliser(e.lieu||""), cat=normaliser(e.categorie||"");
  return q.split(/\s+/).reduce((s,mot)=>s+(titre===mot?40:titre.startsWith(mot)?24:titre.includes(mot)?13:lieu.includes(mot)?7:cat.includes(mot)?5:1),0)+(titre.includes(q)?15:0);
}
const champRecherche=$("#q"), panneauSuggestions=$("#suggestions"), listeSuggestions=$("#suggestions-liste");
let suggestionActive=-1;
function masquerSuggestions() {
  panneauSuggestions.hidden=true;champRecherche.setAttribute("aria-expanded","false");champRecherche.removeAttribute("aria-activedescendant");suggestionActive=-1;
}
function afficherSuggestions() {
  const q=normaliser(champRecherche.value.trim());
  if(!q){masquerSuggestions();return;}
  const mots=q.split(/\s+/), auj=iso(0);
  const candidats=EVENEMENTS.filter(e=>(e.fin||e.date)>=auj&&mots.every(m=>indexRecherche(e).includes(m)))
    .sort((a,b)=>scoreRecherche(b,q)-scoreRecherche(a,q)|| (b.score||0)-(a.score||0));
  listeSuggestions.innerHTML=candidats.slice(0,4).map((e,i)=>`<button id="suggestion-${i}" role="option" aria-selected="false" tabindex="-1" type="button" data-suggestion="${esc(e.id)}">${affiche(e)}<span><strong>${esc(e.titre)}</strong><small>${esc(court(premierJour(e,[],auj)))} · ${esc(e.lieu||e.quartier||"Paris")} · ${esc(e.prix==null?"Tarif à consulter":prix(e.prix))}</small></span><i aria-hidden="true">↗</i></button>`).join("");
  $("#suggestions-etat").textContent=candidats.length?"":"Aucune sortie correspondante.";
  $("#suggestions-plus").hidden=!candidats.length;
  panneauSuggestions.hidden=false;champRecherche.setAttribute("aria-expanded","true");suggestionActive=-1;champRecherche.removeAttribute("aria-activedescendant");
}
function voirRecherche() {
  masquerSuggestions();cat="Tout";jourSel=rapide="";$("#quartier").value=$("#prixMax").value=$("#budget").value="";$("#tri").value="date";
  vue("evenements");if(carteActive)ouvrirCarte(false);rFiltres();rListe();$("#resultats").scrollIntoView({block:"start",behavior:"smooth"});champRecherche.blur();
}
champRecherche.addEventListener("input",()=>{afficherSuggestions(); if(!$("#evenements").hidden)rListe();});
champRecherche.addEventListener("focus",afficherSuggestions);
champRecherche.addEventListener("keydown",event=>{
  if(event.key==="Escape"){masquerSuggestions();return;}
  const options=[...listeSuggestions.querySelectorAll("[role=option]")];
  if(["ArrowDown","ArrowUp"].includes(event.key)&&options.length){
    event.preventDefault();if(panneauSuggestions.hidden)afficherSuggestions();
    suggestionActive=suggestionActive<0?(event.key==="ArrowDown"?0:options.length-1):(suggestionActive+(event.key==="ArrowDown"?1:-1)+options.length)%options.length;
    options.forEach((b,i)=>b.setAttribute("aria-selected",String(i===suggestionActive)));
    champRecherche.setAttribute("aria-activedescendant",options[suggestionActive].id);
  } else if(event.key==="Enter"){
    event.preventDefault();
    if(suggestionActive>=0&&options[suggestionActive]&&!panneauSuggestions.hidden) options[suggestionActive].click();
    else voirRecherche();
  }
});
listeSuggestions.addEventListener("click",event=>{const b=event.target.closest("[data-suggestion]");if(b){masquerSuggestions();champRecherche.blur();ouvrirEv(b.dataset.suggestion);}});
$("#suggestions-plus").onclick=voirRecherche;
document.addEventListener("click",event=>{if(!event.target.closest(".recherche-zone"))masquerSuggestions();});
