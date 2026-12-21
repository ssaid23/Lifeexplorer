function renderVisits(rows, editable) {
  history.replaceChildren();
  if (!rows.length) {
    const li = document.createElement("li");
    if (editable) remplirEtatVide(li, "Aucune sortie enregistrée");
    else li.textContent = "Aucune sortie enregistrée.";
    history.append(li);
  }
  for (const visit of rows) {
    const li = document.createElement("li");
    li.append(textePost("strong", visit.title));
    if (visit.event_date) li.append(" · " + dateCourteProfil(visit.event_date));
    if (visit.review) { const avis = document.createElement("blockquote"); avis.textContent = visit.review; li.append(avis); }
    if (editable) {
      const label = document.createElement("label");
      const input = document.createElement("input");
      input.type = "checkbox";
      input.checked = visit.is_public;
      input.addEventListener("change", async () => {
        input.disabled = true;
        const {error} = await client.from("event_visits").update({is_public: input.checked})
          .eq("user_id", user.id).eq("event_id", visit.event_id);
        input.disabled = false;
        if (error) { input.checked = visit.is_public; handleError(error); }
        else visit.is_public = input.checked;
      });
      label.append(input, " Afficher sur mon profil public");
      li.append(label, boutonAmi(visit.review ? "Modifier mon avis" : "Ajouter un avis", async () => {
        const texte = prompt("Ton avis sur cette sortie (500 caractères maximum)", visit.review || "");
        if (texte === null) return;
        if (texte.trim().length > 500) throw Error("L’avis est trop long.");
        const {error} = await client.from("event_visits").update({review:texte.trim() || null}).eq("user_id",user.id).eq("event_id",visit.event_id);
        if (error) throw error;
        await loadAccount();
      }));
      li.append(boutonAmi("Ajouter une photo", () => ouvrirPhotoSortie(visit)));
      const remove = document.createElement("button");
      remove.type = "button";
      remove.textContent = "Retirer";
      remove.addEventListener("click", () => run(async () => {
        const {error} = await client.from("event_visits").delete().eq("user_id", user.id).eq("event_id", visit.event_id);
        if (error) throw error;
        await loadAccount();
      }));
      li.append(remove);
    }
    history.append(li);
    afficherPhotosSortie(li,visit,editable).catch(() => {});
  }
}

