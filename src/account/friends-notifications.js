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
    if (bouton.dataset.profilCible) { choisirOngletProfil("faites"); dialog.querySelector("#" + bouton.dataset.profilCible).scrollIntoView({block:"center"}); }
    else {
      quitterPageProfil();
      document.querySelector('[data-vue="' + bouton.dataset.profilVue + '"]').click();
    }
  });
}
