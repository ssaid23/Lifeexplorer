import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const client = createClient("https://tdvxtxjwjzagtbkrnsuy.supabase.co", "sb_publishable_hd20usBTbSeVfkkcSlAEyQ_Xs4sC_uV");
const dialog = document.querySelector("#compte-social");
const emailForm = dialog.querySelector("#social-email");
const profile = dialog.querySelector("#social-profil");
const history = dialog.querySelector("#social-sorties");
const notice = dialog.querySelector("[role=status]");
const account = document.querySelector("#bouton-compte");
const champsPrives = ["prenom","initiale","age","quartier","statut","langues","photo","couverture","interets","ambiance","modeSortie","disponibilites","budget","taille","mobilite"];
const imageHTTPS = valeur => {
  try { const url = new URL(valeur); return url.protocol === "https:" && !url.username && !url.password ? url.href : ""; }
  catch { return ""; }
};
function afficherIdentite(user, profil, visites) {
  const infos = user.user_metadata?.lifeexplorer || {};
  dialog.querySelector("#profil-verifie").hidden = !user.email_confirmed_at;
  actualiserPresence();
  afficherSouvenirs();
  const preferences = user.user_metadata?.lifeexplorer_preferences || {};
  const reglages = dialog.querySelector("#profil-preferences").elements;
  reglages.langue.value = preferences.langue === "en" ? "en" : "fr";
  for (const cle of ["room", "rappel", "message"]) reglages[cle].checked = preferences[cle] === true;
  for (const champ of champsPrives) profile.elements[champ].value = typeof infos[champ] === "string" ? infos[champ] : "";
  const nom = [infos.prenom, infos.initiale ? infos.initiale + "." : ""].filter(Boolean).join(" ");
  dialog.querySelector("#social-nom").textContent = nom || profil?.pseudo || "Mon profil";
  dialog.querySelector("#profil-identite").textContent = [infos.age ? infos.age + " ans" : "", infos.quartier, infos.statut, infos.langues].filter(Boolean).join(" · ");
  dialog.querySelector("#profil-membre").textContent = user.created_at ? "Membre depuis " + new Date(user.created_at).toLocaleDateString("fr-FR", {month:"long",year:"numeric"}) : "";
  const avatar = dialog.querySelector("#social-avatar");
  const url = imageHTTPS(infos.photo);
  if (url) {
    const img = new Image();
    img.alt = "";
    img.referrerPolicy = "no-referrer";
    img.addEventListener("error", () => img.remove(), {once:true});
    avatar.append(img);
  }
  const couverture = imageHTTPS(infos.couverture);
  dialog.querySelector("#profil-couverture").style.backgroundImage = couverture ? "url(" + JSON.stringify(couverture) + ")" : "";
  const tags = dialog.querySelector("#profil-tags");
  tags.replaceChildren();
  for (const valeur of String(infos.interets || "").split(",").map(x => x.trim()).filter(Boolean)) {
    const tag = document.createElement("span");
    tag.textContent = valeur;
    tags.append(tag);
  }
  dialog.querySelector("#profil-sorties-total").textContent = visites.length;
  const aVenir = dialog.querySelector("#profil-a-venir");
  const dates = new Intl.DateTimeFormat("sv-SE",{timeZone:"Europe/Paris"});
  const prochaines = EVENEMENTS.filter(e => favoris.has(e.id) && e.date >= dates.format(new Date()));
  aVenir.replaceChildren();
  for (const texte of prochaines.length ? prochaines.map(e => e.titre + " · " + e.date + " · Favori") : ["Aucune sortie à venir dans tes favoris."]) {
    const li = document.createElement("li");
    if (prochaines.length) li.textContent = texte;
    else remplirEtatVide(li, "Aucune sortie à venir");
    aVenir.append(li);
  }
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
  if (!dialog.open) {
    if (dialog.classList.contains("page-compte")) dialog.show();
    else dialog.showModal();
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
      li.append(label);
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
  const [p, v] = await Promise.all([
    client.from("social_profiles").select("pseudo,avatar,bio,is_public").eq("user_id", id).maybeSingle(),
    client.from("event_visits").select("event_id,title,event_date,is_public").eq("user_id", id).order("recorded_at", {ascending: false})
  ]);
  if (p.error || v.error) throw p.error || v.error;
  if (user?.id !== id) return;
  definirProfilPret(Boolean(p.data));
  const fields = profile.elements;
  fields.pseudo.value = p.data?.pseudo || "";
  fields.avatar.value = p.data?.avatar || "🧭";
  fields.bio.value = p.data?.bio || "";
  fields.is_public.checked = Boolean(p.data?.is_public);
  dialog.querySelector("#social-avatar").textContent = fields.avatar.value;
  dialog.querySelector("#social-nom").textContent = p.data?.pseudo || "Mon profil";
  dialog.querySelector("#social-bio").textContent = fields.bio.value;
  dialog.querySelector("#social-modifier").open = !p.data;
  dialog.querySelector("#profil-edition").hidden = Boolean(p.data);
  await afficherCompteurs(id, false);
  if (!p.data) notice.textContent = "Choisis un pseudo et enregistre ton profil pour accéder à tes favoris et à tes sorties.";
  profileLink.href = pageUrl + "?profil=" + encodeURIComponent(id);
  profileLink.hidden = !p.data?.is_public;
  await chargerFavoris(id);
  if (user?.id !== id) return;
  afficherIdentite(user, p.data, v.data);
  renderVisits(v.data, true);
  await Promise.all([chargerPhotoProfil(id), chargerCouverture(id)]);
}

async function run(action) {
  try { await action(); } catch (error) { handleError(error); }
}

function mode(value) {
  const page = value === "compte";
  if (dialog.open && dialog.classList.contains("page-compte") !== page) dialog.close();
  dialog.classList.toggle("page-compte", page);
  document.body.classList.toggle("page-profil", page);
  dialog.querySelector("#social-fermer").textContent = page ? "← Retour à LifeExplorer" : "Fermer";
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
  const {data: rows, error: visitsError} = await client.from("event_visits").select("title,event_date")
    .eq("user_id", id).eq("is_public", true).order("event_date", {ascending: false});
  if (visitsError) throw visitsError;
  dialog.querySelector("#social-public-nom").textContent = data.avatar + " " + data.pseudo;
  dialog.querySelector("#social-public-bio").textContent = data.bio;
  renderVisits(rows, false);
  await afficherCompteurs(id, true);
  await afficherBoutonAmi(id);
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
async function chargerPhotoProfil(id) {
  const {data, error} = await client.storage.from("profile-photos").download(id + "/avatar");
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
dialog.querySelector("#profil-photo-fichier").addEventListener("change", event => {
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
      const {error} = await client.storage.from("profile-photos").upload(id + "/avatar", fichier, {upsert:true, contentType:fichier.type});
      if (error) throw error;
      if (user?.id === id) {
        await chargerPhotoProfil(id);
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
    const infos = Object.fromEntries(champsPrives.map(champ => [champ, fields[champ].value.trim()]));
    if ((infos.photo && !imageHTTPS(infos.photo)) || (infos.couverture && !imageHTTPS(infos.couverture))) {
      show("Les images doivent utiliser un lien HTTPS.");
      return;
    }
    const {error} = await client.from("social_profiles").upsert({
      user_id: user.id, pseudo: fields.pseudo.value.trim(), avatar: fields.avatar.value.trim() || "🧭",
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
  run(async () => {
    if (!user) return openAccount();
    const {error} = await client.from("event_visits").upsert({user_id: user.id, ...selected}, {ignoreDuplicates: true});
    if (error) throw error;
    await openAccount();
    show("Sortie ajoutée à ton carnet.");
  });
});

dialog.querySelector("#profil-reglages").addEventListener("click", () => {
  const panneau = dialog.querySelector("#profil-edition");
  panneau.hidden = !panneau.hidden;
  if (!panneau.hidden) panneau.scrollIntoView({block:"nearest"});
});
dialog.querySelector("#profil-compte").addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const form = event.target;
    const email = form.elements.email.value.trim(), password = form.elements.password.value;
    if (!email && !password) { show("Saisis un nouvel e-mail ou un nouveau mot de passe."); return; }
    const {error} = await client.auth.updateUser({...(email ? {email} : {}), ...(password ? {password} : {})}, {emailRedirectTo:redirectTo});
    if (error) throw error;
    form.reset();
    show(email ? "Vérifie ta boîte e-mail pour confirmer le changement." : "Mot de passe mis à jour.");
  });
});
dialog.querySelector("#profil-export").addEventListener("click", () => run(async () => {
  if (!user) return;
  const id = user.id;
  const tables = ["profiles","social_profiles","event_visits","event_favorites"];
  const resultats = await Promise.all(tables.map(table => client.from(table).select("*").eq("user_id", id)));
  if (user?.id !== id) return;
  const erreur = resultats.find(r => r.error);
  if (erreur) throw erreur.error;
  const donnees = {compte:{email:user.email, inscription:user.created_at, profilPrive:user.user_metadata?.lifeexplorer, preferences:user.user_metadata?.lifeexplorer_preferences, souvenirs:souvenirs()}, ...Object.fromEntries(tables.map((table,i) => [table,resultats[i].data]))};
  const url = URL.createObjectURL(new Blob([JSON.stringify(donnees,null,2)],{type:"application/json"}));
  const lien = document.createElement("a");
  lien.href = url;
  lien.download = "mes-donnees-lifeexplorer.json";
  lien.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}));

const souvenirs = () => Array.isArray(user?.user_metadata?.lifeexplorer_souvenirs) ? user.user_metadata.lifeexplorer_souvenirs : [];
let ecritureSouvenir = false;
async function sauverSouvenirs(liste) {
  if (ecritureSouvenir || !user) return;
  ecritureSouvenir = true;
  const id = user.id;
  try {
    const {data,error} = await client.auth.updateUser({data:{lifeexplorer_souvenirs:liste}});
    if (error) throw error;
    if (user?.id !== id) return;
    user = data.user;
    afficherSouvenirs();
    return true;
  } finally {
    ecritureSouvenir = false;
  }
}
function afficherSouvenirs() {
  const galerie = dialog.querySelector("#profil-souvenirs");
  galerie.replaceChildren();
  for (const item of souvenirs()) {
    const url = imageHTTPS(item?.photo);
    if (!url && !item?.fichier) continue;
    const carte = document.createElement("figure");
    const image = new Image();
    if (url) image.src = url;
    else {
      const id = user.id;
      client.storage.from("profile-photos").createSignedUrl(item.fichier, 300).then(({data}) => {
        if (data && user?.id === id && image.isConnected) image.src = data.signedUrl;
      });
    }
    image.alt = "";
    image.loading = "lazy";
    image.referrerPolicy = "no-referrer";
    const legende = document.createElement("figcaption");
    legende.textContent = item.legende;
    const retirer = document.createElement("button");
    retirer.type = "button";
    retirer.textContent = "Retirer";
    retirer.addEventListener("click", () => run(async () => {
      if (await sauverSouvenirs(souvenirs().filter(x => x.id !== item.id)) && item.fichier) {
        const {error} = await client.storage.from("profile-photos").remove([item.fichier]);
        if (error) show("Souvenir retiré de la galerie. Le fichier n’a pas pu être supprimé.");
      }
    }));
    carte.append(image, legende, retirer);
    galerie.append(carte);
  }
}
dialog.querySelector("#profil-souvenir").addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const champs = event.target.elements;
    const photo = champs.photo.files[0];
    const legende = champs.legende.value.trim();
    if (!user || !photo || !legende || ecritureDepot) return;
    if (!["image/jpeg","image/png","image/webp"].includes(photo.type) || photo.size > 2 * 1024 * 1024) {
      show("Choisis une image JPEG, PNG ou WebP de 2 Mo maximum.");
      return;
    }
    if (souvenirs().length >= 12) { show("La galerie accepte 12 souvenirs."); return; }
    const id = crypto.randomUUID(), fichier = user.id + "/souvenirs/" + id;
    const bucket = client.storage.from("profile-photos");
    ecritureDepot = true;
    try {
      const {error} = await bucket.upload(fichier,photo,{contentType:photo.type});
      if (error) throw error;
      try {
        if (!await sauverSouvenirs([...souvenirs(), {id,fichier,legende}])) throw Error("Le souvenir n’a pas pu être enregistré.");
      } catch (error) {
        await bucket.remove([fichier]);
        throw error;
      }
      event.target.reset();
      actualiserDepot();
      show("Souvenir enregistré.");
    } finally { ecritureDepot = false; }
  });
});
dialog.querySelector("#profil-preferences").addEventListener("submit", event => {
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

let couvertureLocale;
async function chargerCouverture(id) {
  const {data,error} = await client.storage.from("profile-photos").download(id + "/cover");
  if (error || user?.id !== id || !dialog.classList.contains("page-compte")) return;
  if (couvertureLocale) URL.revokeObjectURL(couvertureLocale);
  couvertureLocale = URL.createObjectURL(data);
  dialog.querySelector("#profil-couverture").style.backgroundImage = "url(" + couvertureLocale + ")";
}
dialog.querySelector("#profil-couverture-fichier").addEventListener("change", event => run(async () => {
  const champ = event.target, fichier = champ.files[0];
  if (!fichier || !user) return;
  const id = user.id;
  champ.disabled = true;
  try {
    if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type) || fichier.size > 2 * 1024 * 1024) {
      show("Choisis une image JPEG, PNG ou WebP de 2 Mo maximum.");
      return;
    }
    const {error} = await client.storage.from("profile-photos").upload(id + "/cover", fichier, {upsert:true,contentType:fichier.type});
    if (error) throw error;
    if (user?.id === id) {
      await chargerCouverture(id);
      show("Couverture enregistrée.");
    }
  } finally {
    champ.disabled = false;
    champ.value = "";
  }
}));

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
let ecritureDepot = false;
const formulaireSouvenir = dialog.querySelector("#profil-souvenir");
const depot = dialog.querySelector("#souvenir-depot");
function actualiserDepot() {
  const champs = formulaireSouvenir.elements;
  dialog.querySelector("#souvenir-fichier-nom").textContent = champs.photo.files[0]?.name || "Dépose une photo ou choisis un fichier";
  dialog.querySelector("#souvenir-compteur").textContent = champs.legende.value.length + " / 200";
}
formulaireSouvenir.addEventListener("input", actualiserDepot);
depot.addEventListener("dragover", event => {event.preventDefault();depot.classList.add("is-over");});
depot.addEventListener("dragleave", () => depot.classList.remove("is-over"));
depot.addEventListener("drop", event => {
  event.preventDefault();
  depot.classList.remove("is-over");
  const fichier = event.dataTransfer.files[0];
  if (!fichier) return;
  const transfert = new DataTransfer();
  transfert.items.add(fichier);
  formulaireSouvenir.elements.photo.files = transfert.files;
  actualiserDepot();
});
for (const [bouton, champ] of [["profil-photo-rapide","profil-photo-fichier"],["profil-banniere","profil-couverture-fichier"]]) {
  dialog.querySelector("#" + bouton).addEventListener("click", () => dialog.querySelector("#" + champ).click());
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
function actualiserPresence() {
  const statut = dialog.querySelector("#profil-presence");
  statut.textContent = !navigator.onLine ? "⚫ Hors ligne" : document.hidden ? "🟠 Absent" : "🟢 En ligne";
  statut.title = "État de ta session sur cet appareil";
}
for (const nom of ["online","offline"]) window.addEventListener(nom,actualiserPresence);
document.addEventListener("visibilitychange",actualiserPresence);
