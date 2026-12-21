function appliquerThemeCompte(theme) {
  if (!["light","dark"].includes(theme)) return;
  document.body.classList.toggle("dark",theme==="dark");
  try { localStorage.setItem("lifeexplorer-theme",theme); } catch {}

}
function choisirOngletProfil(onglet) {
  const faites=onglet==="faites";
  for (const [id,actif] of [["profil-tab-faites",faites],["profil-tab-prevues",!faites]]) {
    const bouton=dialog.querySelector("#"+id);
    bouton.setAttribute("aria-selected",String(actif));
    bouton.tabIndex=actif?0:-1;
  }
  dialog.querySelector("#profil-historique").hidden=!faites;
  dialog.querySelector("#profil-prevues").hidden=faites;
}
const barreProfil=dialog.querySelector(".profil-onglets");
barreProfil.addEventListener("click",event=>{
  const bouton=event.target.closest("[role=tab]");
  if (bouton) choisirOngletProfil(bouton.id==="profil-tab-faites"?"faites":"prevues");
});
barreProfil.addEventListener("keydown",event=>{
  if (!["ArrowLeft","ArrowRight","Home","End"].includes(event.key)) return;
  event.preventDefault();
  const ancien=barreProfil.querySelector('[aria-selected="true"]');
  const cible=event.key==="Home"?"faites":event.key==="End"?"prevues":ancien.id==="profil-tab-faites"?"prevues":"faites";
  choisirOngletProfil(cible);
  barreProfil.querySelector('[aria-selected="true"]').focus();
});
dialog.querySelector("#profil-modifier-direct").addEventListener("click",() => ouvrirPanneauProfil("Modifier mon profil",document.querySelector("#social-modifier")));
