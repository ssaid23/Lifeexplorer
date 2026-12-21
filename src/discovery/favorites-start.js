function rFavoris() {
  const statut = $("#favoris-statut");
  if(statut) statut.hidden = document.documentElement.dataset.compteConnecte === "oui";
  const selection = EVENEMENTS.filter(e => estFav(e.id));
  $("#liste-favoris").innerHTML = selection.map(carte).join("") ||
    '<p class="vide">Aucun favori. Utilise le cœur d’une sortie pour la retrouver ici.</p>';
}
function afficherDestination() {
  if (location.hash === "#favoris") {
    vue("favoris");
    rFavoris();
    $("#titre-favoris").focus({preventScroll:true});
    window.scrollTo(0, 0);
  } else if (location.hash === "#agenda" || !$("#favoris").hidden) {
    vue("evenements");
    if (location.hash === "#agenda") $("#agenda").scrollIntoView();
  }
}
window.addEventListener("hashchange", afficherDestination);

chargerCatalogue();
