function textePost(tag, valeur) {
  const element = document.createElement(tag);
  element.textContent = valeur;
  return element;
}
const panneauProfil = document.querySelector("#profil-panneau");
const contenuPanneau = document.querySelector("#profil-panneau-contenu");
const editionProfil = dialog.querySelector("#profil-edition");
let deplacementProfil;
function restaurerPanneauProfil() {
  if (!deplacementProfil) return;
  const {noeud,repere} = deplacementProfil;
  repere.replaceWith(noeud);
  noeud.hidden = true;
  deplacementProfil = undefined;
}
function ouvrirPanneauProfil(titre,noeud) {
  restaurerPanneauProfil();
  contenuPanneau.replaceChildren();
  document.querySelector("#profil-panneau-titre").textContent = titre;
  document.querySelector("#profil-panneau-etat").textContent = "";
  if (noeud.parentNode) {
    const repere = document.createComment("Emplacement du formulaire");
    noeud.replaceWith(repere);
    deplacementProfil = {noeud,repere};
  }
  noeud.hidden = false;
  contenuPanneau.append(noeud);
  if (!panneauProfil.open) panneauProfil.showModal();
}
panneauProfil.addEventListener("close", () => {
  if (panneauProfil.open) return;
  restaurerPanneauProfil();
  contenuPanneau.replaceChildren();
});
document.querySelector("#profil-panneau-fermer").addEventListener("click",() => panneauProfil.close());
dialog.querySelector("#ouvrir-infos-profil").addEventListener("click",() => {
  ouvrirPanneauProfil("Informations du compte",textePost("p",dialog.querySelector("#profil-membre").textContent));
});
function dateCourteProfil(date) {
  return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"));
}
