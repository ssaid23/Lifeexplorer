function ouvrirEditionSortie(id,item,evenement) {
  const form = document.createElement("form");
  const label = textePost("label","Date prévue");
  const date = document.createElement("input");
  date.type = "date";
  date.value = item.visit_date || "";
  date.min = [item.event_date,dateParisCompte()].sort().at(-1);
  date.max = evenement?.fin || item.event_date;
  label.append(date);
  const partage = document.createElement("input");
  partage.type = "checkbox";
  partage.checked = item.is_public;
  const visibilite = textePost("label"," Rendre public sur mon profil");
  visibilite.prepend(partage);
  const sauver = textePost("button","Enregistrer");
  sauver.className = "btn";
  form.append(label,visibilite,sauver,boutonAmi("Retirer de mon agenda",async () => {
    const {error} = await client.from("event_plans").delete().eq("user_id",id).eq("event_id",item.event_id);
    if (error) throw error;
    panneauProfil.close();
    await afficherSortiesPrevues(id);
  }));
  form.addEventListener("submit",event => {
    event.preventDefault();
    run(async () => {
      const {error} = await client.from("event_plans").update({is_public:partage.checked,visit_date:date.value || null}).eq("user_id",id).eq("event_id",item.event_id);
      if (error) throw error;
      panneauProfil.close();
      await afficherSortiesPrevues(id);
    });
  });
  ouvrirPanneauProfil(item.title,form);
}

