async function loadAccount() {
  const id = user.id;
  const [p, premiereLecture] = await Promise.all([
    client.from("social_profiles").select("pseudo,avatar,bio,is_public").eq("user_id", id).maybeSingle(),
    client.from("event_visits").select("event_id,title,event_date,is_public,review").eq("user_id", id).order("recorded_at", {ascending: false})
  ]);
  if (p.error) throw p.error;
  let v = premiereLecture;
  if (["42703","PGRST204"].includes(v.error?.code)) {
    v = await client.from("event_visits").select("event_id,title,event_date,is_public").eq("user_id",id).order("recorded_at",{ascending:false});
  }
  if (user?.id !== id) return;
  definirProfilPret(Boolean(p.data));
  if(!p.data) {await ouvrirInscription();return;}
  const fields = profile.elements;
  fields.pseudo.value = p.data?.pseudo || "";
  fields.bio.value = p.data?.bio || "";
  fields.is_public.checked = Boolean(p.data?.is_public);
  dialog.querySelector("#social-nom").textContent = p.data?.pseudo || "Mon profil";
  dialog.querySelector("#social-bio").textContent = fields.bio.value;

  await afficherCompteurs(id, false);
  if (!p.data) notice.textContent = "Choisis un pseudo et enregistre ton profil pour accéder à tes favoris et à tes sorties.";
  profileLink.href = pageUrl + "?profil=" + encodeURIComponent(id);
  profileLink.hidden = !p.data?.is_public;
  await chargerFavoris(id);
  if (user?.id !== id) return;
  afficherIdentite(user, p.data, v.data || []);
  renderVisits(v.data || [], true);
  if (v.error) show("Historique indisponible : " + v.error.message);
  await Promise.all([chargerPhotoProfil(id), afficherSortiesPrevues(id), actualiserCompteurRooms(id).catch(()=>{})]);
}

async function run(action) {
  try { await action(); } catch (error) { handleError(error); }
}

function mode(value) {
  const page = value === "compte";
  if (dialog.open && dialog.classList.contains("page-compte") !== page) dialog.close();
  dialog.classList.toggle("page-compte", page);

  dialog.querySelector("#social-fermer").textContent = "Fermer";
  if (page && !new URLSearchParams(location.search).has("mon-profil")) {
    const url = new URL(location.href);
    url.searchParams.set("mon-profil", "1");
    window.history.pushState(null, "", url);

  }
  history.parentElement.hidden = value === "connexion" || value === "onboarding";
  if (value === "compte") choisirOngletProfil("faites");
  if (value === "public") history.parentElement.setAttribute("aria-label","Activités réalisées");
  history.replaceChildren();
  for (const element of dialog.querySelectorAll("[data-mode]")) {
    element.hidden = element.dataset.mode !== value;
  }
}

async function openAccount() {
  if (!user) { mode("connexion"); show(); return; }
  mode("compte");
  show();
  await loadAccount();
}

async function openPublic(id) {
  mode("public");
  dialog.querySelector("#profil-public-prevues").replaceChildren();
  dialog.querySelector("#profil-public-compteurs").textContent="";
  dialog.querySelector("#profil-ami").hidden=true;
  dialog.querySelector("#profil-suivre").hidden=true;
  dialog.querySelector("#social-public-nom").textContent = "Profil public";
  dialog.querySelector("#social-public-bio").textContent = "";
  const {data, error} = await client.from("social_profiles").select("pseudo,avatar,bio").eq("user_id", id).eq("is_public", true).maybeSingle();
  if (error) throw error;
  if (!data) { renderVisits([], false); show("Ce profil est privé ou indisponible."); return; }
  const {data: rows, error: visitsError} = await client.from("event_visits").select("user_id,event_id,title,event_date,review")
    .eq("user_id", id).eq("is_public", true).order("event_date", {ascending: false});
  if (visitsError) throw visitsError;
  dialog.querySelector("#social-public-nom").textContent = data.pseudo;
  dialog.querySelector("#social-public-bio").textContent = data.bio;
  renderVisits(rows, false);
  await afficherCompteurs(id, true);
  await afficherBoutonAmi(id);
  await afficherSortiesPrevues(id,true);
  show();
}

