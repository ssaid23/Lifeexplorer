function remplirEtatVide(li, titre) {
  li.className = "profil-vide";
  li.innerHTML = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="8" y="11" width="32" height="29" rx="5"/><path d="M8 20h32M16 7v9m16-9v9m-15 14h14"/></svg>';
  const message = document.createElement("p");
  message.textContent = titre + ". Envie de rencontrer du monde ?";
  li.append(message,boutonAmi("Découvrir les événements", () => {
    quitterPageProfil();
    document.querySelector('[data-vue="evenements"]').click();
  }));
}


function dateParisCompte() {
  return new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Paris"}).format(new Date());
}
async function afficherSortiesPrevues(id, publicView = false) {
  const element = dialog.querySelector(publicView ? "#profil-public-prevues" : "#profil-a-venir");
  if (!element) return;
  let requete = client.from("event_plans").select("*")
    .eq("user_id", id).order("event_date");
  if (publicView) requete = requete.eq("is_public",true);
  const {data,error} = await requete;
  if (error) { element.textContent = "Agenda personnel indisponible : " + error.message; return; }
  if (!publicView && user?.id !== id) return;
  element.replaceChildren();
  if (!data.length && !publicView) {
    const li = document.createElement("li");
    remplirEtatVide(li,"Aucune sortie à venir");
    element.append(li);
  }
  for (const item of data) {
    const evenement = EVENEMENTS.find(e => e.id === item.event_id);
    const dateEffective = item.visit_date || item.event_date;
    const dateLimite = item.visit_date || evenement?.fin || item.event_date;
    if (publicView && dateLimite < dateParisCompte()) continue;
    const li = document.createElement("li");
    li.className = "profil-sortie-prevue";
    const date = textePost("time", dateCourteProfil(item.visit_date || item.event_date));
    date.dateTime = item.visit_date || item.event_date;
    if (evenement?.affiche) {
      const image = new Image(44,44);
      image.style.cssText = "border-radius:10px;object-fit:cover";
      image.alt = ""; image.loading="lazy"; image.referrerPolicy="no-referrer";
      image.onerror=()=>image.replaceWith(textePost("span",evenement.emoji||"◇"));
      image.src=imageHTTPS(evenement.affiche);
      li.append(image);
    } else li.append(textePost("span",evenement?.emoji||"◇"));
    li.append(textePost("strong",item.title),date);
    if (!publicView) {
      const modifier = boutonAmi("✎", () => ouvrirEditionSortie(id,item,evenement));
      modifier.innerHTML=icone("edit");
      modifier.setAttribute("aria-label","Modifier " + item.title);
      li.append(modifier);
      if (dateLimite < dateParisCompte()) {
        li.append(boutonAmi("Confirmer ma participation", async () => {
          const {error} = await client.from("event_visits").upsert({user_id:id,event_id:item.event_id,title:item.title,event_date:dateEffective},{ignoreDuplicates:true});
          if (error) throw error;
          const retrait = await client.from("event_plans").delete().eq("user_id",id).eq("event_id",item.event_id);
          if (retrait.error) throw retrait.error;
          await loadAccount();
          choisirOngletProfil("faites");
          show("Sortie ajoutée à ton historique.");
        }));
      }
    }
    element.append(li);
  }
}
document.addEventListener("click", event => {
  const bouton = event.target.closest("[data-sortie-prevue]");
  if (!bouton) return;
  run(async () => {
    if (!user || !profilPret) return openAccount();
    const {sortiePrevue,sortieTitre,sortieDate} = bouton.dataset;
    if (!sortieDate || (bouton.dataset.sortieFin || sortieDate) < dateParisCompte()) { show("Cette sortie est terminée."); return; }
    const {error} = await client.from("event_plans").upsert({
      user_id:user.id,event_id:sortiePrevue,title:sortieTitre,event_date:sortieDate
    },{ignoreDuplicates:true});
    if (error) throw error;
    await openAccount();
    choisirOngletProfil("prevues");
    show("Sortie ajoutée à tes événements à venir.");
  });
});
dialog.addEventListener("cancel", event => {
  if (!dialog.classList.contains("page-compte")) return;
  event.preventDefault();
  quitterPageProfil();
});

