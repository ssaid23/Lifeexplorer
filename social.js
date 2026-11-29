import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const client = createClient("https://tdvxtxjwjzagtbkrnsuy.supabase.co", "sb_publishable_hd20usBTbSeVfkkcSlAEyQ_Xs4sC_uV");
const dialog = document.querySelector("#compte-social");
const emailForm = dialog.querySelector("#social-email");
const profile = dialog.querySelector("#social-profil");
const history = dialog.querySelector("#social-sorties");
const notice = dialog.querySelector("[role=status]");
const account = document.querySelector("#bouton-compte");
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
  if (!dialog.open) dialog.showModal();
}

function handleError(error) {
  show(error?.message || "Impossible de terminer cette action. Réessaie.");
}

function renderVisits(rows, editable) {
  history.replaceChildren();
  if (!rows.length) {
    const li = document.createElement("li");
    li.textContent = "Aucune sortie enregistrée.";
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
  if (!p.data) notice.textContent = "Choisis un pseudo et enregistre ton profil pour accéder à tes favoris et à tes sorties.";
  profileLink.href = pageUrl + "?profil=" + encodeURIComponent(id);
  profileLink.hidden = !p.data?.is_public;
  renderVisits(v.data, true);
}

async function run(action) {
  try { await action(); } catch (error) { handleError(error); }
}

function mode(value) {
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
    } else if (!document.querySelector("#favoris").hidden || !document.querySelector("#rooms").hidden) {
      document.querySelector('[data-vue="evenements"]').click();
    }
  }
  account.textContent = user ? "Mon profil" : "Se connecter";
  if (_event === "INITIAL_SESSION" && profileRequested && !publicId) setTimeout(() => run(openAccount), 0);
});
account.addEventListener("click", event => {
  event.preventDefault();
  run(openAccount);
});
dialog.querySelector("#social-fermer").addEventListener("click", () => dialog.close());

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
    const {error} = await client.from("social_profiles").upsert({
      user_id: user.id, pseudo: fields.pseudo.value.trim(), avatar: fields.avatar.value.trim() || "🧭",
      bio: fields.bio.value.trim(), is_public: fields.is_public.checked
    });
    if (error) throw error;
    await loadAccount();
    await chargerFavoris(user.id);
    show("Profil enregistré.");
  });
});

dialog.querySelector("#social-deconnexion").addEventListener("click", () => run(async () => {
  const {error} = await client.auth.signOut();
  if (error) throw error;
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

if (publicId && /^[0-9a-f-]{36}$/i.test(publicId)) run(() => openPublic(publicId));
