client.auth.onAuthStateChange((_event, session) => {
  const idPrecedent = user?.id;
  user = session?.user || null;
  document.documentElement.dataset.compteConnecte = user ? "oui" : "non";
  if (user?.user_metadata?.lifeexplorer_preferences?.theme) appliquerThemeCompte(user.user_metadata.lifeexplorer_preferences.theme);
  if (!user && !idPrecedent) window.lifeExplorerFavorisLocaux();
  if (idPrecedent !== user?.id) {
    definirProfilPret(false);
    favoris = new Set();
    if (user) window.lifeExplorerFavoris([]); else window.lifeExplorerFavorisLocaux();
    if (idPrecedent && fen.open) fen.close();
    document.querySelector("#mesRooms").replaceChildren();
    if(typeof quitterDiscussion==="function")quitterDiscussion(true);
    if(typeof inscriptionCompte!=="undefined"){inscriptionCompte=null;inscriptionCharge=false;onboardingForm.reset();}
    if (!user) {history.replaceChildren(); dialog.querySelector("#profil-a-venir").replaceChildren();}
    if (user) {
      const id = user.id;
      setTimeout(() => verifierProfil(id).catch(error => {
        if (user?.id === id) console.warn("Profil indisponible", error.message);
      }), 0);
    } else if (!document.querySelector("#favoris").hidden || !document.querySelector("#rooms").hidden || !document.querySelector("#amis").hidden) {
      document.querySelector('[data-vue="evenements"]').click();
    }
  }
  document.querySelector("#libelle-compte").textContent = user ? "Mon profil" : "Se connecter";
  if (idPrecedent !== user?.id) {
    const photo = document.querySelector("#photo-entete");
    photo.hidden = true;
    photo.removeAttribute("src");
    if (user) { const id = user.id; setTimeout(() => run(() => chargerPhotoProfil(id)), 0); }
    else if (!document.querySelector("#notifications").hidden) document.querySelector('[data-vue="evenements"]').click();
  }
  const zone = fen.querySelector(".fiche-rooms[data-event]");
  if (fen.open && zone && idPrecedent !== user?.id) setTimeout(()=>{if(zone.isConnected && fen.open) window.lifeExplorerRooms?.(zone.dataset.event);},0);
  if (_event === "INITIAL_SESSION" && profileRequested && !publicId) setTimeout(() => run(openAccount), 0);
});
account.addEventListener("click", event => {
  event.preventDefault();
  run(openAccount);
});
function quitterPageProfil() {
  dialog.close();
  dialog.classList.remove("page-compte");
  document.body.classList.remove("page-profil");
  const url = new URL(location.href);
  url.searchParams.delete("mon-profil");
  if (url.href !== location.href) window.history.replaceState(null, "", url);
  account.focus();
}
dialog.querySelector("#social-fermer").addEventListener("click", quitterPageProfil);
window.addEventListener("popstate", () => {
  if (new URLSearchParams(location.search).has("mon-profil")) run(openAccount);
  else if (dialog.classList.contains("page-compte")) quitterPageProfil();
});
