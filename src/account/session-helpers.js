async function verifierProfil(id) {
  const {data, error} = await client.from("social_profiles").select("user_id").eq("user_id", id).maybeSingle();
  if (error) throw error;
  if (user?.id !== id) return;
  definirProfilPret(Boolean(data));
  if (data) {await chargerFavoris(id); if(location.hash==="#favoris") afficherDestination();}
  else if (!dialog.open && !publicId) await ouvrirInscription();
}

const pageUrl = location.origin + location.pathname;
const redirectTo = pageUrl + "?mon-profil=1";
function show(message = "") {
  notice.textContent = message;
  if (panneauProfil.open) document.querySelector("#profil-panneau-etat").textContent = message;
  if (!dialog.open) {
    dialog.showModal();
  }
}

function handleError(error) {
  show(error?.message || "Impossible de terminer cette action. Réessaie.");
}

