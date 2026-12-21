document.addEventListener("click", event => {
  const coeur = event.target.closest('[data-act="fav"]');
  if (coeur && user && profilPret) {
    const id = user.id, eventId = coeur.dataset.id;
    if (operationsFavoris.has(eventId)) return;
    operationsFavoris.add(eventId);
    run(async () => {
      try {
        const table = client.from("event_favorites");
        const retirer = favoris.has(eventId);
        const {error} = retirer ? await table.delete().eq("user_id", id).eq("event_id", eventId) :
          await table.upsert({user_id:id, event_id:eventId}, {ignoreDuplicates:true});
        if (error) throw error;
        if (user?.id !== id) return;
        if (retirer) favoris.delete(eventId); else favoris.add(eventId);
        window.lifeExplorerFavoris([...favoris]);
      } finally {
        operationsFavoris.delete(eventId);
      }
    });
    return;
  }
  const button = event.target.closest("[data-sortie-faite]");
  if (!button) return;
  const selected = {event_id: button.dataset.sortieFaite, title: button.dataset.sortieTitre, event_date: button.dataset.sortieDate || null};
  if ((button.dataset.sortieFin || selected.event_date) >= dateParisCompte()) { show("Tu pourras confirmer ta participation après la sortie."); return; }
  run(async () => {
    if (!user) return openAccount();
    const {error} = await client.from("event_visits").upsert({user_id: user.id, ...selected}, {ignoreDuplicates: true});
    if (error) throw error;
    await openAccount();
    choisirOngletProfil("faites");
    show("Sortie ajoutée à ton carnet.");
  });
});

