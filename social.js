import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const client = createClient("https://tdvxtxjwjzagtbkrnsuy.supabase.co", "sb_publishable_hd20usBTbSeVfkkcSlAEyQ_Xs4sC_uV");
const dialog = document.querySelector("#compte-social");
const emailForm = dialog.querySelector("#social-email");
const profile = dialog.querySelector("#social-profil");
const history = dialog.querySelector("#social-sorties");
const notice = dialog.querySelector("[role=status]");
const account = document.querySelector("#bouton-compte");
const champsPrives = ["prenom","age","quartier","statut","langues","ambiance","modeSortie"];
const imageHTTPS = valeur => {
  try { const url = new URL(valeur); return url.protocol === "https:" && !url.username && !url.password ? url.href : ""; }
  catch { return ""; }
};
function afficherIdentite(user, profil, visites) {
  const infos = user.user_metadata?.lifeexplorer || {};
  dialog.querySelector("#profil-verifie").hidden = user.app_metadata?.identity_verified !== true;

  const preferences = user.user_metadata?.lifeexplorer_preferences || {};
  const reglages = document.querySelector("#profil-preferences").elements;
  reglages.langue.value = preferences.langue === "en" ? "en" : "fr";
  for (const cle of ["room", "rappel", "message"]) reglages[cle].checked = preferences[cle] === true;
  for (const champ of champsPrives) profile.elements[champ].value = typeof infos[champ] === "string" ? infos[champ] : "";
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
  dialog.querySelector("#profil-identite").textContent = [infos.age ? infos.age + " ans" : "", infos.quartier, infos.statut, infos.langues].filter(Boolean).join(" · ");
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
  run(() => afficherSortiesPrevues(user.id));
}

const profileLink = dialog.querySelector("#social-lien");
const params = new URLSearchParams(location.search);
const publicId = params.get("profil");
const profileRequested = params.has("mon-profil");
let user = null;
let profilPret = false;
let modeEmail = "connexion";
let favoris = new Set();
const operationsFavoris = new Set();

function definirProfilPret(valeur) {
  profilPret = valeur;
  document.documentElement.dataset.profilPret = valeur ? "oui" : "non";
}

async function chargerFavoris(id) {
  const {data, error} = await client.from("event_favorites").select("event_id").eq("user_id", id);
  if (error) throw error;
  if (user?.id !== id) return;
  favoris = new Set(data.map(ligne => ligne.event_id));
  window.lifeExplorerFavoris([...favoris]);
}

async function verifierProfil(id) {
  const {data, error} = await client.from("social_profiles").select("user_id").eq("user_id", id).maybeSingle();
  if (error) throw error;
  if (user?.id !== id) return;
  definirProfilPret(Boolean(data));
  if (data) await chargerFavoris(id);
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
    li.textContent = visit.title + (visit.event_date ? " · " + visit.event_date : "");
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
      }), boutonAmi("Créer un post", () => {
        ouvrirPanneauProfil("Ajouter un post", composerProfil);
        const champ = postForm.elements.caption;
        if (!champ.value) champ.value = visit.title + " — ";
        champ.focus();
      }));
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
  }
}

async function loadAccount() {
  const id = user.id;
  const [p, premiereLecture] = await Promise.all([
    client.from("social_profiles").select("pseudo,avatar,bio,is_public").eq("user_id", id).maybeSingle(),
    client.from("event_visits").select("event_id,title,event_date,is_public,review").eq("user_id", id).order("recorded_at", {ascending: false})
  ]);
  if (p.error) throw p.error;
  let v = premiereLecture;
  if (v.error?.code === "42703") {
    v = await client.from("event_visits").select("event_id,title,event_date,is_public").eq("user_id",id).order("recorded_at",{ascending:false});
  }
  if (user?.id !== id) return;
  definirProfilPret(Boolean(p.data));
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
  afficherIdentite(user, p.data, v.data);
  renderVisits(v.data || [], true);
  if (v.error) show("Historique indisponible : " + v.error.message);
  run(() => chargerPosts(id,true));
  await chargerPhotoProfil(id);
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
    window.scrollTo(0, 0);
  }
  history.parentElement.hidden = value === "connexion";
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
  dialog.querySelector("#social-public-nom").textContent = "Profil public";
  dialog.querySelector("#social-public-bio").textContent = "";
  const {data, error} = await client.from("social_profiles").select("pseudo,avatar,bio").eq("user_id", id).eq("is_public", true).maybeSingle();
  if (error) throw error;
  if (!data) { renderVisits([], false); show("Ce profil est privé ou indisponible."); return; }
  const {data: rows, error: visitsError} = await client.from("event_visits").select("title,event_date,review")
    .eq("user_id", id).eq("is_public", true).order("event_date", {ascending: false});
  if (visitsError) throw visitsError;
  dialog.querySelector("#social-public-nom").textContent = data.avatar + " " + data.pseudo;
  dialog.querySelector("#social-public-bio").textContent = data.bio;
  renderVisits(rows, false);
  await afficherCompteurs(id, true);
  await afficherBoutonAmi(id);
  await afficherSortiesPrevues(id,true);
  run(() => chargerPosts(id,false));
  show();
}

client.auth.onAuthStateChange((_event, session) => {
  const idPrecedent = user?.id;
  user = session?.user || null;
  if (idPrecedent !== user?.id) {
    definirProfilPret(false);
    favoris = new Set();
    window.lifeExplorerFavoris([]);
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
let photoLocale;
async function chargerPhotoProfil(id, nouvellePhoto) {
  const {data, error} = nouvellePhoto ? {data:nouvellePhoto} : await client.storage.from("profile-photos").download(id + "/avatar");
  if (error || user?.id !== id) return;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = URL.createObjectURL(data);
  const photo = document.querySelector("#photo-entete");
  photo.src = photoLocale;
  photo.hidden = false;
  if (!dialog.classList.contains("page-compte")) return;
  const avatar = dialog.querySelector("#social-avatar");
  avatar.querySelector("img")?.remove();
  const image = new Image();
  image.alt = "Photo de profil";
  image.src = photoLocale;
  avatar.append(image);
}
document.querySelector("#profil-photo-fichier").addEventListener("change", event => {
  const champ = event.target;
  const fichier = champ.files[0];
  if (!fichier || !user) return;
  run(async () => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type) || fichier.size > 2 * 1024 * 1024) {
      champ.value = "";
      show("Choisis une image JPEG, PNG ou WebP de 2 Mo maximum.");
      return;
    }
    const id = user.id;
    champ.disabled = true;
    try {
      const {error} = await client.storage.from("profile-photos").upload(id + "/avatar", fichier, {upsert:true, contentType:fichier.type, cacheControl:"0"});
      if (error) throw error;
      if (user?.id === id) {
        await chargerPhotoProfil(id, fichier);
        show("Photo de profil enregistrée.");
      }
    } finally {
      champ.disabled = false;
      champ.value = "";
    }
  });
});

const password = emailForm.elements.password;
const emailAction = dialog.querySelector("#social-email-action");
const lienEmail = dialog.querySelector("#social-lien-email");

function changerModeEmail(valeur) {
  modeEmail = valeur;
  const avecMotDePasse = valeur !== "lien";
  const inscription = valeur === "inscription";
  password.value = "";
  password.required = avecMotDePasse;
  password.autocomplete = inscription ? "new-password" : "current-password";
  password.minLength = inscription ? 8 : 0;
  dialog.querySelector("#social-password-label").hidden = !avecMotDePasse;
  emailAction.textContent = inscription ? "Créer mon compte" : avecMotDePasse ? "Se connecter" : "Envoyer le lien";
  lienEmail.textContent = avecMotDePasse ? "Recevoir un lien par e-mail" : "Utiliser un mot de passe";
  for (const bouton of dialog.querySelectorAll("[data-auth-mode]")) {
    bouton.setAttribute("aria-pressed", String(bouton.dataset.authMode === valeur));
  }
  notice.textContent = "";
}

for (const bouton of dialog.querySelectorAll("[data-auth-mode]")) {
  bouton.addEventListener("click", () => changerModeEmail(bouton.dataset.authMode));
}
lienEmail.addEventListener("click", () => changerModeEmail(modeEmail === "lien" ? "connexion" : "lien"));

emailForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const email = emailForm.elements.email.value.trim();
    const motDePasse = password.value;
    const action = modeEmail;
    emailAction.disabled = true;
    try {
      let resultat;
      if (action === "inscription") {
        resultat = await client.auth.signUp({email, password: motDePasse, options: {emailRedirectTo: redirectTo}});
      } else if (action === "connexion") {
        resultat = await client.auth.signInWithPassword({email, password: motDePasse});
      } else {
        resultat = await client.auth.signInWithOtp({email, options: {emailRedirectTo: redirectTo, shouldCreateUser: false}});
      }
      if (resultat.error) throw resultat.error;
      password.value = "";
      if (resultat.data.session) {
        await openAccount();
      } else {
        show(action === "inscription" ? "Vérifie ta boîte e-mail pour confirmer ton compte." : "Ouvre le lien reçu par e-mail dans ce navigateur.");
      }
    } finally {
      emailAction.disabled = false;
    }
  });
});

dialog.querySelector("#social-google").addEventListener("click", () => run(async () => {
  const {error} = await client.auth.signInWithOAuth({provider: "google", options: {redirectTo}});
  if (error) throw error;
}));

profile.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    if (!user) return openAccount();
    const fields = profile.elements;
    const infos = {...user.user_metadata?.lifeexplorer,...Object.fromEntries(champsPrives.map(champ => [champ, fields[champ].value.trim()])),interets:[...fields.interets.selectedOptions].map(x => x.value).join(", ")};
    if ((infos.photo && !imageHTTPS(infos.photo))) {
      show("Les images doivent utiliser un lien HTTPS.");
      return;
    }
    const {error} = await client.from("social_profiles").upsert({
      user_id: user.id, pseudo: fields.pseudo.value.trim(), 
      bio: fields.bio.value.trim(), is_public: fields.is_public.checked
    });
    if (error) throw error;
    const {data, error: erreurPrivee} = await client.auth.updateUser({data:{lifeexplorer:infos}});
    if (erreurPrivee) throw erreurPrivee;
    user = data.user;
    await loadAccount();
    show("Profil enregistré.");
  });
});

dialog.querySelector("#social-deconnexion").addEventListener("click", () => run(async () => {
  const {error} = await client.auth.signOut();
  if (error) throw error;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = undefined;
  profile.reset();
  history.replaceChildren();
  mode("connexion");
  show("Tu es déconnecté.");
}));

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
  if (selected.event_date >= dateParisCompte()) { show("Tu pourras confirmer ta participation après la sortie."); return; }
  run(async () => {
    if (!user) return openAccount();
    const {error} = await client.from("event_visits").upsert({user_id: user.id, ...selected}, {ignoreDuplicates: true});
    if (error) throw error;
    await openAccount();
    show("Sortie ajoutée à ton carnet.");
  });
});

dialog.querySelector("#profil-reglages").addEventListener("click", () => {
  ouvrirPanneauProfil("Paramètres", editionProfil);
});
document.querySelector("#profil-preferences").addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    if (!user) return;
    const champs = event.target.elements;
    const preferences = {langue:champs.langue.value, room:champs.room.checked, rappel:champs.rappel.checked, message:champs.message.checked};
    const {error} = await client.auth.updateUser({data:{lifeexplorer_preferences:preferences}});
    if (error) throw error;
    show("Préférences enregistrées.");
  });
});

if (publicId && /^[0-9a-f-]{36}$/i.test(publicId)) run(() => openPublic(publicId));

async function afficherCompteurs(id, publicView) {
  const bouton = dialog.querySelector("#profil-suivre");
  bouton.hidden = true;
  if (publicView) dialog.querySelector("#profil-public-compteurs").textContent = "";
  const {data,error} = await client.rpc("profile_follow_stats",{target:id});
  if (error || !data) return;
  if (!publicView) {
    dialog.querySelector("#profil-abonnes").textContent = data.followers;
    dialog.querySelector("#profil-abonnements").textContent = data.following;
    return;
  }
  dialog.querySelector("#profil-public-compteurs").textContent = data.followers + " abonnés · " + data.following + " abonnements";
  if (!user || user.id === id) return;
  bouton.hidden = false;
  bouton.textContent = data.follows ? "Se désabonner" : "S’abonner";
  bouton.onclick = () => run(async () => {
    bouton.disabled = true;
    try {
      const {error} = await client.rpc("set_profile_follow",{target:id, enabled:!data.follows});
      if (error) throw error;
      await afficherCompteurs(id,true);
    } finally {
      bouton.disabled = false;
    }
  });
}

function boutonAmi(libelle, action) {
  const bouton = document.createElement("button");
  bouton.className = "btn clair";
  bouton.type = "button";
  bouton.textContent = libelle;
  bouton.addEventListener("click", () => run(async () => {
    bouton.disabled = true;
    try { await action(); } finally { bouton.disabled = false; }
  }));
  return bouton;
}

async function chargerAmis() {
  const {data,error} = await client.rpc("profile_friends_home");
  if (error) throw error;
  return data;
}
async function agirAmi(id, action) {
  const {error} = await client.rpc("profile_friend_action",{target:id,action});
  if (error) throw error;
}
async function afficherBoutonAmi(id) {
  const bouton = dialog.querySelector("#profil-ami");
  bouton.hidden = true;
  if (!user || user.id === id || !profilPret) return;
  const {people} = await chargerAmis();
  const lien = people.find(p => p.id === id);
  bouton.hidden = false;
  bouton.textContent = !lien ? "Ajouter en ami" : lien.accepted ? "Retirer des amis" : lien.incoming ? "Accepter la demande" : "Annuler la demande";
  bouton.onclick = () => run(async () => {
    bouton.disabled = true;
    try {
      await agirAmi(id,!lien ? "request" : lien.incoming && !lien.accepted ? "accept" : "remove");
      await afficherBoutonAmi(id);
    } finally { bouton.disabled = false; }
  });
}

async function afficherFilAmis(notifications = false) {
  const etat = document.querySelector("#amis-etat");
  const fil = document.querySelector("#amis-fil");
  const personnes = document.querySelector("#amis-demandes");
  if (notifications) personnes.replaceChildren();
  else { fil.replaceChildren(); etat.textContent = "Chargement…"; }
  const id = user?.id;
  try {
    const {feed,people} = await chargerAmis();
    if (!id || user?.id !== id) return;
    if (!notifications) etat.textContent = "";
    for (const item of (notifications ? [] : feed)) {
      const li = document.createElement("li");
      li.textContent = item.pseudo + " a participé à « " + item.title + " »" + (item.event_date ? " · " + item.event_date : "");
      fil.append(li);
    }
    if (!notifications && !feed.length) {
      const li = document.createElement("li");
      li.textContent = "Les sorties que tes amis choisissent de partager apparaîtront ici.";
      fil.append(li);
    }
    if (!notifications) return;
    const demandes = people.filter(p => !p.accepted);
    for (const p of demandes) {
      const li = document.createElement("li");
      li.textContent = p.pseudo + (p.accepted ? "" : p.incoming ? " · Demande reçue" : " · Demande envoyée");
      const agir = action => async () => {await agirAmi(p.id,action); await afficherFilAmis(true);};
      if (p.incoming && !p.accepted) li.append(boutonAmi("Accepter",agir("accept")));
      li.append(boutonAmi(p.accepted ? "Retirer" : p.incoming ? "Refuser" : "Annuler",agir("remove")));
      personnes.append(li);
    }
    if (!demandes.length) {
      const li = document.createElement("li");
      li.textContent = "Aucune demande en attente.";
      personnes.append(li);
    }
  } catch {
    if (notifications) { const li = document.createElement("li"); li.textContent = "Demandes indisponibles."; personnes.append(li); return; }
    etat.textContent = "Le fil est indisponible. Vérifie que les demandes d’amitié sont activées dans Supabase.";
  }
}

document.querySelector('[data-vue="amis"]').addEventListener("click", () => {
  if (profilPret) afficherFilAmis();
});

document.querySelector('[data-vue="notifications"]').addEventListener("click", () => {
  if (profilPret) afficherFilAmis(true);
});
document.querySelector("#recherche-membre").addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    if (!user || !profilPret) return;
    const pseudo = event.target.elements.pseudo.value.trim();
    const liste = document.querySelector("#membres-trouves");
    liste.replaceChildren();
    if (pseudo.length < 2) return;
    const {data,error} = await client.from("social_profiles").select("user_id,pseudo")
      .eq("is_public",true).neq("user_id",user.id).ilike("pseudo","%" + pseudo.replace(/[\\%_]/g,"\\$&") + "%").order("pseudo").limit(15);
    if (error) throw error;
    for (const membre of data) {
      const li = document.createElement("li");
      li.append(boutonAmi(membre.pseudo,() => openPublic(membre.user_id)));
      liste.append(li);
    }
    if (!data.length) { const li = document.createElement("li"); li.textContent = "Aucun profil public trouvé."; liste.append(li); }
  });
});
for (const [bouton, champ] of [["profil-photo-rapide","profil-photo-fichier"]]) {
  dialog.querySelector("#" + bouton).addEventListener("click", () => document.querySelector("#" + champ).click());
}
for (const bouton of dialog.querySelectorAll("[data-profil-vue],[data-profil-cible]")) {
  bouton.addEventListener("click", () => {
    if (bouton.dataset.profil-cible) dialog.querySelector("#" + bouton.dataset.profil-cible).scrollIntoView({block:"center"});
    else {
      quitterPageProfil();
      document.querySelector('[data-vue="' + bouton.dataset.profilVue + '"]').click();
    }
  });
}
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
  let requete = client.from("event_plans").select("event_id,title,event_date,is_public,visit_date")
    .eq("user_id", id).gte("event_date", dateParisCompte()).order("event_date");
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
    const li = document.createElement("li");
    li.className = "profil-sortie-prevue";
    const evenement = EVENEMENTS.find(e => e.id === item.event_id);
    const date = textePost("time", dateCourteProfil(item.visit_date || item.event_date));
    date.dateTime = item.visit_date || item.event_date;
    li.append(textePost("span", evenement?.emoji || "◇"), textePost("strong",item.title), date);
    if (!publicView) {
      const modifier = boutonAmi("✎", () => ouvrirEditionSortie(id,item,evenement));
      modifier.setAttribute("aria-label","Modifier " + item.title);
      li.append(modifier);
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
    if (!sortieDate || sortieDate < dateParisCompte()) { show("Cette sortie est terminée."); return; }
    const {error} = await client.from("event_plans").upsert({
      user_id:user.id,event_id:sortiePrevue,title:sortieTitre,event_date:sortieDate
    },{ignoreDuplicates:true});
    if (error) throw error;
    await openAccount();
    show("Sortie ajoutée à tes événements à venir.");
  });
});
dialog.addEventListener("cancel", event => {
  if (!dialog.classList.contains("page-compte")) return;
  event.preventDefault();
  quitterPageProfil();
});

const postForm = dialog.querySelector("#profil-post");
const mediaPosts = client.storage.from("profile-photos");
function textePost(tag, valeur) {
  const element = document.createElement(tag);
  element.textContent = valeur;
  return element;
}
async function chargerPosts(id, prive) {
  const cible = dialog.querySelector(prive ? "#posts-prives" : "#posts-publics");
  let requete = client.from("profile_posts").select("*,profile_post_likes(user_id),profile_post_comments(body,created_at)").eq("user_id",id);
  if (!prive) requete = requete.eq("is_public",true);
  const {data,error} = await requete.order("created_at",{ascending:false}).limit(30);
  if (error) { cible.textContent = "Publications indisponibles. Vérifie la migration Supabase."; return; }
  if (prive && user?.id !== id) return;
  cible.replaceChildren();
  if (!data.length && prive) cible.append(textePost("p","Aucune publication."));
  for (const post of data) {
    const article = document.createElement("article");
    article.className = "publication-profil";
    article.id = "post-" + post.id;
    const images = document.createElement("div");
    images.className = "publication-photos";
    for (let i=0;i<post.photos;i++) {
      const image = new Image();
      image.alt = "Photo " + (i + 1) + " de la publication";
      image.loading = "lazy";
      images.append(image);
      mediaPosts.createSignedUrl(id + "/posts/" + post.id + "/" + i,120).then(({data}) => {
        if (data && image.isConnected) image.src = data.signedUrl;
      });
    }
    if (post.title) article.append(textePost("h3",post.title));
    if (post.photos) article.append(images);
    article.append(textePost("p",post.caption));
    const likes = post.profile_post_likes;
    const aime = likes.some(l => l.user_id === user?.id);
    article.append(textePost("small",likes.length + " J’aime"));
    if (user && profilPret && post.is_public) {
      article.append(boutonAmi(aime ? "Retirer J’aime" : "J’aime",async () => {
        const table = client.from("profile_post_likes");
        const {error} = aime ? await table.delete().eq("post_id",post.id).eq("user_id",user.id)
          : await table.insert({post_id:post.id,user_id:user.id});
        if (error) throw error;
        await chargerPosts(id,prive);
      }));
    }
    if (post.is_public) article.append(boutonAmi("Partager",async () => {
      const lien = new URL(location.pathname,location.origin);
      lien.searchParams.set("profil",id);
      lien.searchParams.set("post",post.id);
      await navigator.clipboard.writeText(lien.href);
      show("Lien copié. Il est accessible tant que le profil et la publication sont publics.");
    }));
    if (prive) article.append(boutonAmi(post.is_public ? "Rendre privé" : "Rendre public",async () => {
      const {error} = await client.from("profile_posts").update({is_public:!post.is_public}).eq("id",post.id).eq("user_id",id);
      if (error) throw error;
      await chargerPosts(id,prive);
    }));
    for (const c of post.profile_post_comments) article.append(textePost("p",c.body));
    if (user && profilPret && post.is_public) {
      const form = document.createElement("form");
      const input = document.createElement("input");
      input.required = true; input.maxLength = 500; input.placeholder = "Ajouter un commentaire";
      input.setAttribute("aria-label","Commentaire");
      const bouton = textePost("button","Commenter");
      form.append(input,bouton);
      form.addEventListener("submit",event => {
        event.preventDefault();
        run(async () => {
          if (!input.value.trim() || bouton.disabled) return;
          bouton.disabled = true;
          try {
            const {error} = await client.from("profile_post_comments").insert({post_id:post.id,user_id:user.id,body:input.value.trim()});
            if (error) throw error;
            await chargerPosts(id,prive);
          } finally { bouton.disabled = false; }
        });
      });
      article.append(form);
    }
    cible.append(article);
  }
  const postId = new URLSearchParams(location.search).get("post");
  if (!prive && postId) document.getElementById("post-" + postId)?.scrollIntoView({block:"nearest"});
}
postForm.addEventListener("submit",event => {
  event.preventDefault();
  run(async () => {
    const bouton = postForm.querySelector("button"), fields = postForm.elements;
    if (bouton.disabled) return;
    if (!user || !profilPret) { show("Enregistre d’abord ton profil avant de publier."); return; }
    const photos = [...fields.photos.files], caption = fields.caption.value.trim();
    if (!caption || photos.length > 4 || photos.some(p => !["image/jpeg","image/png","image/webp"].includes(p.type) || p.size > 2097152)) {
      show("Ajoute une description. Tu peux joindre jusqu’à 4 images de 2 Mo chacune.");
      return;
    }
    const userId = user.id, id = crypto.randomUUID(), fichiers = [];
    bouton.disabled = true;
    try {
      for (const [i,photo] of photos.entries()) {
        const chemin = userId + "/posts/" + id + "/" + i;
        const {error} = await mediaPosts.upload(chemin,photo,{contentType:photo.type});
        if (error) throw error;
        fichiers.push(chemin);
      }
      const titre = fields.titre.value.trim();
      let {error} = await client.from("profile_posts").insert({id,user_id:userId,caption,title:titre || null,photos:photos.length,is_public:fields.public.checked});
      if (error?.code === "PGRST204" && photos.length) {
        ({error} = await client.from("profile_posts").insert({id,user_id:userId,caption:[titre,caption].filter(Boolean).join("\n").slice(0,800),photos:photos.length,is_public:fields.public.checked}));
      }
      if (error) throw error;
    } catch (error) {
      if (fichiers.length) await mediaPosts.remove(fichiers);
      throw error;
    } finally { bouton.disabled = false; }
    postForm.reset();
    actualiserMiniatures();
    panneauProfil.close();
    await chargerPosts(userId,true);
    show("Publication enregistrée.");
  });
});

const panneauProfil = document.querySelector("#profil-panneau");
const contenuPanneau = document.querySelector("#profil-panneau-contenu");
const editionProfil = dialog.querySelector("#profil-edition");
const composerProfil = dialog.querySelector("#composer-post");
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
dialog.querySelector("#ajouter-post").addEventListener("click",() => ouvrirPanneauProfil("Ajouter un post",composerProfil));
let miniatures = [];
function actualiserMiniatures() {
  miniatures.forEach(url => URL.revokeObjectURL(url));
  miniatures = [];
  const conteneur = document.querySelector("#post-miniatures");
  conteneur.replaceChildren();
  for (const fichier of [...postForm.elements.photos.files].slice(0,4)) {
    if (!["image/jpeg","image/png","image/webp"].includes(fichier.type) || fichier.size > 2097152) continue;
    const img = new Image();
    img.alt = "Aperçu de " + fichier.name;
    img.src = URL.createObjectURL(fichier);
    miniatures.push(img.src);
    conteneur.append(img);
  }
}
postForm.elements.photos.addEventListener("change",actualiserMiniatures);
function dateCourteProfil(date) {
  return new Intl.DateTimeFormat("fr-FR",{day:"numeric",month:"short",timeZone:"UTC"}).format(new Date(date+"T12:00:00Z"));
}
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

function personnagePixel(id) {
  const n = [...id].reduce((total,c) => total + c.charCodeAt(0),0);
  const palette = ["#d99373","#a86a47","#f4c398","#784d3e"];
  const svg = document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 12 12");
  svg.setAttribute("aria-hidden","true");
  svg.classList.add("pixel-avatar");
  for (const [x,y,w,h,fill] of [[3,1,6,3,"#282037"],[3,3,6,5,palette[n%4]],[4,4,1,1,"#282037"],[7,4,1,1,"#282037"],[5,7,2,1,"#a44b55"],[2,9,8,3,["#e765af","#8169ef","#53bdb6"][n%3]]]) {
    const rect = document.createElementNS(svg.namespaceURI,"rect");
    for (const [cle,valeur] of Object.entries({x,y,width:w,height:h,fill})) rect.setAttribute(cle,valeur);
    svg.append(rect);
  }
  return svg;
}
document.querySelector("#profil-supprimer").addEventListener("click", () => {
  const form = document.createElement("form");
  form.innerHTML = '<p>Cette action supprime définitivement ton compte et ses données. Veux-tu continuer ?</p><label>Motif (facultatif)<select name="raison"><option value="">Ne pas répondre</option><option value="unused">Je n’utilise plus le site</option><option value="privacy">Confidentialité</option><option value="technical">Problème technique</option><option value="other">Autre</option></select></label><label>Écris SUPPRIMER pour confirmer<input name="confirmation" required autocomplete="off" pattern="SUPPRIMER"></label><button class="btn">Supprimer définitivement</button>';
  form.addEventListener("submit",event => {
    event.preventDefault();
    run(async () => {
      const bouton = form.querySelector("button");
      if (bouton.disabled) return;
      bouton.disabled = true;
      try {
        const {error} = await client.functions.invoke("delete-account",{body:{reason:form.elements.raison.value,confirmation:form.elements.confirmation.value}});
        if (error) throw Error("La suppression a échoué. Vérifie que la fonction de suppression Supabase est déployée.");
        await client.auth.signOut({scope:"local"});
        location.replace(location.pathname);
      } finally { bouton.disabled = false; }
    });
  });
  ouvrirPanneauProfil("Supprimer mon compte",form);
});

function afficherChoixInterets(select) {
  const conteneur = document.querySelector("#profil-interets-choix");
  conteneur.replaceChildren();
  for (const groupe of select.children) {
    if (groupe.tagName === "OPTGROUP") conteneur.append(textePost("h4",groupe.label));
    for (const option of groupe.tagName === "OPTGROUP" ? groupe.children : [groupe]) {
      const bouton = textePost("button",option.textContent);
      bouton.type = "button";
      bouton.setAttribute("aria-pressed",String(option.selected));
      bouton.addEventListener("click",() => {
        option.selected = !option.selected;
        bouton.setAttribute("aria-pressed",String(option.selected));
      });
      conteneur.append(bouton);
    }
  }
}
profileLink.addEventListener("click",event => {
  event.preventDefault();
  run(async () => {
    await navigator.clipboard.writeText(profileLink.href);
    show("Lien public copié. Ton profil complet reste accessible depuis Mon profil.");
  });
});
document.querySelector("#profil-retirer-photo").addEventListener("click", () => run(async () => {
  if (!user) return;
  const id = user.id;
  const {error} = await client.storage.from("profile-photos").remove([id + "/avatar"]);
  if (error) throw error;
  const infos = user.user_metadata?.lifeexplorer;
  if (infos?.photo) {
    const {error} = await client.auth.updateUser({data:{lifeexplorer:{...infos,photo:null}}});
    if (error) throw error;
  }
  if (user?.id !== id) return;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = undefined;
  const photo = document.querySelector("#photo-entete");
  photo.hidden = true;
  photo.removeAttribute("src");
  dialog.querySelector("#social-avatar").replaceChildren(personnagePixel(id));
  show("Photo retirée.");
}));
