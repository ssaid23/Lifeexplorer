function afficherIdentite(user, profil, visites) {
  const infos = user.user_metadata?.lifeexplorer || {};
  dialog.querySelector("#profil-verifie").hidden = user.app_metadata?.identity_verified !== true;

  const preferences = user.user_metadata?.lifeexplorer_preferences || {};
  const reglages = document.querySelector("#profil-preferences").elements;
  reglages.langue.value = preferences.langue === "en" ? "en" : "fr";
  reglages.theme.value = preferences.theme || (document.body.classList.contains("dark") ? "dark" : "light");
  for (const cle of ["room", "rappel", "message"]) reglages[cle].checked = preferences[cle] === true;
  for (const champ of champsPrives) profile.elements[champ].value = typeof infos[champ] === "string" ? infos[champ] : "";
  const age=ageDepuisDate(infos.naissance);
  if(age!==null)profile.elements.age.value=age;
  const nom = infos.prenom;
  const choix = profile.elements.interets;
  const interets = String(infos.interets || "").split(",").map(x => x.trim()).filter(Boolean);
  for (const option of [...choix.options]) { if (option.dataset.ancien) option.remove(); }
  for (const valeur of interets) if (![...choix.options].some(option => option.value === valeur)) {
    const option = new Option(valeur,valeur); option.dataset.ancien = "oui"; choix.add(option);
  }
  for (const option of choix.options) option.selected = interets.includes(option.value);
  afficherChoixInterets(choix);
  dialog.querySelector("#social-nom").textContent = nom || profil?.pseudo || "Mon profil";
  dialog.querySelector("#profil-identite").textContent = [age!==null ? age + " ans" : infos.age ? infos.age + " ans" : "", infos.quartier, infos.statut, infos.langues].filter(Boolean).join(" · ");
  dialog.querySelector("#profil-membre").textContent = user.created_at ? "Membre depuis " + new Date(user.created_at).toLocaleDateString("fr-FR", {month:"long",year:"numeric"}) : "";
  const avatar = dialog.querySelector("#social-avatar");
  avatar.replaceChildren(personnagePixel(user.id));
  const url = imageHTTPS(infos.photo);
  if (url) {
    const img = new Image();
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove(), {once:true});
    avatar.append(img);
  }
  const tags = dialog.querySelector("#profil-tags");
  tags.replaceChildren();
  for (const valeur of String(infos.interets || "").split(",").map(x => x.trim()).filter(Boolean)) {
    const tag = document.createElement("span");
    tag.textContent = valeur;
    tags.append(tag);
  }
  dialog.querySelector("#profil-sorties-total").textContent = visites.length;

}

