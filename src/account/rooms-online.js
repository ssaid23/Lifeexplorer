
/* Rooms en ligne (tables et fonctions : migration rooms). */
async function appelRoom(nom, args) {
  const {data, error} = await client.rpc(nom, args);
  if (error) throw error;
  return data;
}
const zoneRoom = () => fen.querySelector(".fiche-rooms");
window.lifeExplorerRooms = async eventId => {
  const zone = zoneRoom();
  if (!zone) return;
  zone.dataset.event = eventId;
  const id = user?.id;
  if ((ev(eventId)?.fin || ev(eventId)?.date || "") < iso(0)) {zone.innerHTML = '<h3>Y aller ensemble</h3><p class="meta">Cette sortie est terminée.</p>';return;}
  if (!user) { zone.innerHTML = '<h3>Y aller ensemble</h3><p class="meta">Connecte-toi pour voir les rooms de cette sortie.</p><button type="button" class="btn" data-room-login>Se connecter</button>'; return; }
  try {
    const rooms = await appelRoom("event_rooms", {p_event:eventId});
    if (!zone.isConnected || user?.id !== id) return;
    zone.innerHTML = '<h3>Y aller ensemble</h3>' + (rooms.map(r => `<div class="room"><div><b>${esc(r.name)}</b><br><small>${court(r.event_date)} · ${r.members}/${r.capacity} personnes${r.meeting ? " · " + esc(r.meeting) : ""}</small></div>
      <button type="button" class="btn ${r.joined ? "clair" : ""}" data-room-${r.joined ? "open" : "join"}="${r.id}"${!r.joined && r.members >= r.capacity ? " disabled" : ""}>${r.joined ? "Ouvrir" : r.members >= r.capacity ? "Complète" : "Rejoindre"}</button></div>`).join("") || '<p class="meta">Aucune room pour l’instant. Lance la première.</p>')
      + `<button type="button" class="btn" data-room-new="${esc(eventId)}">Créer une room</button>`;
  } catch (error) { if (!zone.isConnected || user?.id !== id) return; zone.innerHTML = '<h3>Y aller ensemble</h3><p class="meta">Les rooms sont indisponibles. Réessaie plus tard.</p>'; console.warn(error.message); }
};
function formulaireRoom(eventId) {
  const e = ev(eventId), auj = iso(0);
  if (!e || (e.fin||e.date)<auj) throw Error("Cette sortie est terminée.");
  const min = e.date > auj ? e.date : auj;
  ouvrir(`<div class="pad"><h2>Créer une room</h2><p class="meta">${esc(e.titre)}</p>
    <form data-room-form="new" data-id="${esc(eventId)}">
      <label>Jour<input type="date" name="jour" required min="${min}" max="${e.fin || e.date}" value="${min}"></label>
      <label>Nom de la room<input name="nom" required minlength="3" maxlength="60" placeholder="Ex. Premier concert, venez !"></label>
      <label>Rendez-vous (lieu public et heure)<input name="rdv" required minlength="3" maxlength="100" placeholder="Ex. 20 h 45 devant l’entrée"></label>
      <label>Nombre de personnes<select name="max"><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option></select></label>
      <label><span><input type="checkbox" name="majorite" required style="width:auto"> J’ai 18 ans ou plus</span></label>
      <p role="alert"></p><button class="btn">Créer la room</button></form></div>`);
}
async function discussionRoom(roomId) {
  const id = user?.id;
  const room = (await appelRoom("room_details",{p_room:roomId}))?.[0];
  if (!room) throw Error("Cette room est indisponible.");
  const messages = await client.from("room_messages").select("user_id,body,created_at").eq("room_id", roomId).order("created_at",{ascending:false}).limit(200);
  if (messages.error) throw messages.error;
  if(user?.id !== id) return;
  messages.data.reverse();
  const ids = [...new Set(messages.data.map(m => m.user_id))];
  const profils = ids.length ? (await client.from("social_profiles").select("user_id,pseudo").in("user_id", ids)).data || [] : [];
  if(user?.id !== id) return;
  const nom = id => id === user.id ? "Moi" : profils.find(p => p.user_id === id)?.pseudo || "Membre";
  ouvrir(`<div class="pad"><h2>${esc(room.name)}</h2><p class="meta">${court(room.event_date)} · ${esc(room.meeting)}</p><p class="meta">Retrouvez-vous dans un lieu public. Ne partage ni adresse ni argent.</p>
    <div class="chat">${messages.data.map(m => `<p><b>${esc(nom(m.user_id))}</b> ${esc(m.body)}${m.user_id === user.id ? "" : ` <button type="button" class="btn clair" data-room-block="${esc(m.user_id)}" data-room-id="${esc(room.id)}">Bloquer</button>`}</p>`).join("") || '<p class="vide">Dis bonjour : qui vient, et par quel métro ?</p>'}</div>
    <form data-room-form="msg" data-id="${room.id}"><input name="texte" required maxlength="300" aria-label="Message" placeholder="Écrire un message"><p role="alert"></p><button class="btn">Envoyer</button></form>
    <p role="alert" id="room-alert"></p><p><button type="button" class="btn clair" data-room-refresh="${room.id}">Actualiser</button> <button type="button" class="btn clair" data-room-report="${room.id}">Signaler</button> <button type="button" class="btn clair" data-room-leave="${room.id}" data-event="${esc(room.event_id)}">${room.owner_id === user.id ? "Supprimer la room" : "Quitter la room"}</button></p></div>`);
}
document.addEventListener("click", event => {
  const b = event.target.closest("[data-room-login],[data-room-new],[data-room-join],[data-room-open],[data-room-refresh],[data-room-leave],[data-room-report],[data-room-block]");
  if (!b) return;
  const d = b.dataset;
  if (b.disabled) return;
  b.disabled=true;
  (async () => {
    if ("roomLogin" in d || !user || !profilPret) { fen.close(); return openAccount(); }
    if (d.roomNew) formulaireRoom(d.roomNew);
    else if (d.roomJoin) { if (!confirm("Confirme que tu as au moins 18 ans et que tu souhaites rejoindre cette room.")) return; await appelRoom("join_room", {p_room:d.roomJoin}); await discussionRoom(d.roomJoin); }
    else if (d.roomOpen || d.roomRefresh) await discussionRoom(d.roomOpen || d.roomRefresh);
    else if (d.roomLeave) { if (!confirm("Confirmer cette action ?")) return; await appelRoom("leave_room", {p_room:d.roomLeave}); fen.close(); await mesRooms(); if (ev(d.event) && $("#rooms").hidden) ouvrirEv(d.event); }
    else if (d.roomBlock) {
      if (!confirm("Bloquer cette personne dans les rooms ?")) return;
      const {error} = await client.from("blocks").upsert({blocked_id:d.roomBlock},{ignoreDuplicates:true});
      if (error) throw error;
      await discussionRoom(d.roomId);
      const message = fen.querySelector("#room-alert"); if(message) message.textContent="Personne bloquée dans les rooms.";
    }
    else if (d.roomReport) {
      if (fen.querySelector('[data-room-form="report"]')) return;
      const zone = document.createElement("form");
      zone.dataset.roomForm = "report"; zone.dataset.id = d.roomReport;
      zone.innerHTML = '<label>Que s’est-il passé ?<textarea name="motif" required minlength="3" maxlength="500"></textarea></label><p role="alert"></p><button class="btn">Envoyer le signalement</button>';
      b.parentElement.after(zone);
    }
  })().catch(error=>{const message=fen.querySelector("#room-alert")||fen.querySelector("#retour-fiche"); if(message) message.textContent=error.message||"Action impossible.";else toast("Action impossible.");}).finally(()=>{b.disabled=false;});
});
document.addEventListener("submit", async event => {
  const f = event.target, type = f.dataset.roomForm;
  if (!type) return;
  event.preventDefault();
  const d = new FormData(f), alerte = f.querySelector("[role=alert]");
  const bouton = f.querySelector("button[type=submit],button:not([type])");
  if(!user || !profilPret || bouton?.disabled) return;
  if(bouton) bouton.disabled=true;
  try {
    if (type === "new" && !d.get("majorite")) throw Error("Confirme que tu as 18 ans ou plus.");
    if (type === "new") await discussionRoom(await appelRoom("create_room", {p_event:f.dataset.id, p_date:d.get("jour"), p_name:d.get("nom"), p_meeting:d.get("rdv"), p_capacity:Number(d.get("max"))}));
    else if (type === "msg") {
      const {error} = await client.from("room_messages").insert({room_id:f.dataset.id, body:d.get("texte")});
      if (error) throw error;
      await discussionRoom(f.dataset.id);
    } else {
      const {error} = await client.from("reports").insert({room_id:f.dataset.id, reason:d.get("motif")});
      if (error) throw error;
      f.textContent = "Signalement envoyé. Merci.";
    }
  } catch (error) { if(alerte) alerte.textContent = error.message; } finally {if(bouton) bouton.disabled=false;}
});
async function mesRooms() {
  const zone = document.querySelector("#mesRooms");
  if (!user || !profilPret) return;
  const id=user.id;
  const {data, error} = await client.from("room_members").select("rooms(id,name,event_id,event_date)").eq("user_id", user.id);
  if (user?.id!==id) return;
  if (error) { zone.textContent = "Rooms indisponibles. Réessaie plus tard."; return; }
  zone.innerHTML = data.map(x => x.rooms).filter(Boolean).sort((a,b) => a.event_date.localeCompare(b.event_date))
    .map(r => `<div class="room"><div><b>${esc(r.name)}</b><br><small>${court(r.event_date)} · ${esc(ev(r.event_id)?.titre || "Sortie terminée")}</small></div><button type="button" class="btn" data-room-open="${r.id}">Ouvrir</button></div>`).join("")
    || '<p class="vide">Aucune room pour l’instant. Ouvre une sortie puis « Créer une room ».</p>';
}
window.lifeExplorerMesRooms = () => mesRooms().catch(()=>{document.querySelector("#mesRooms").textContent="Rooms indisponibles.";});
document.querySelector('nav [data-vue="rooms"]').addEventListener("click", () => window.lifeExplorerMesRooms());
async function actualiserCompteurRooms(id) {
  if(!profilPret) return;
  const {count,error}=await client.from("room_members").select("room_id",{count:"exact",head:true}).eq("user_id",id);
  if(user?.id===id) dialog.querySelector("#profil-rooms-total").textContent=error?"—":String(count??0);
}

// Une fiche peut être affichée pendant le chargement du module de compte.
const ficheOuverte = fen.querySelector(".fiche-rooms[data-event]");
if (fen.open && ficheOuverte) window.lifeExplorerRooms(ficheOuverte.dataset.event);
