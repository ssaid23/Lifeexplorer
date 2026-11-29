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
  const fields = profile.elements;
  fields.pseudo.value = p.data?.pseudo || "";
  fields.avatar.value = p.data?.avatar || "🧭";
  fields.bio.value = p.data?.bio || "";
  fields.is_public.checked = Boolean(p.data?.is_public);
  dialog.querySelector("#social-avatar").textContent = fields.avatar.value;
  dialog.querySelector("#social-nom").textContent = p.data?.pseudo || "Mon profil";
  dialog.querySelector("#social-bio").textContent = fields.bio.value;
  dialog.querySelector("#social-modifier").open = !p.data;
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
  user = session?.user || null;
  account.textContent = user ? "Mon profil" : "Se connecter";
  if (_event === "INITIAL_SESSION" && profileRequested && !publicId) setTimeout(() => run(openAccount), 0);
});
account.addEventListener("click", event => {
  event.preventDefault();
  run(openAccount);
});
dialog.querySelector("#social-fermer").addEventListener("click", () => dialog.close());

emailForm.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    const email = new FormData(emailForm).get("email");
    const {error} = await client.auth.signInWithOtp({email, options: {emailRedirectTo: redirectTo}});
    if (error) throw error;
    mode("connexion");
    show("Ouvre le lien reçu par e-mail dans ce navigateur.");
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
