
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
  const evenement=ev(eventId);
  if(!evenement)throw Error("Cette sortie est indisponible.");
  const jours=joursRoom(evenement);
  if(!jours.length)throw Error("Aucune date à venir pour cette sortie.");
  const dateChoisie=datesChoisies(iso(0)).find(d=>jours.includes(d))||jours[0];
  const options=jours.map(d=>`<option value="${d}"${d===dateChoisie?" selected":""}>${esc(dateLongue(d))}${evenement.seances?.[d]?.length?` · ${esc(evenement.seances[d].join(" / "))}`:""}</option>`).join("");
  ouvrir(`<div class="pad room-creation"><div class="room-creation-visuel">${affiche(evenement,true)}<strong>${esc(evenement.titre)}</strong><small>${esc(evenement.lieu||"Paris")}</small></div>
    <div><h2>Créer une room</h2><p class="meta">Organise une sortie avec de nouvelles personnes.</p>
    <form data-room-form="new" data-id="${esc(eventId)}">
      <label>Jour<select name="jour" required>${options}</select></label>
      ${!datesSeances(evenement)&&evenement.fin>evenement.date?'<p class="meta">Période annoncée : vérifie les horaires auprès de l’organisateur.</p>':""}
      <label>Nom de la room<input name="nom" required minlength="3" maxlength="60" placeholder="Ex. Premier concert, venez !"></label>
      <label>Rendez-vous (lieu public et heure)<input name="rdv" required minlength="3" maxlength="100" placeholder="Ex. 20 h 45 devant l’entrée"></label>
      <label>Nombre de personnes<select name="max"><option>2</option><option>3</option><option selected>4</option><option>5</option><option>6</option></select></label>
      <p role="alert"></p><button class="btn">Créer la room</button></form></div></div>`);
}
document.addEventListener("click", event => {
  const b=event.target.closest("[data-room-login],[data-room-new],[data-room-join],[data-room-open],[data-room-refresh],[data-room-leave],[data-room-report],[data-room-block],[data-room-friend],[data-room-profile],[data-room-back],[data-rooms-list],[data-room-members]");
  if(!b||b.disabled)return;
  b.disabled=true;
  const d=b.dataset;
  (async()=>{
    if("roomLogin" in d || !user || !profilPret){fen.close();return openAccount();}
    if(d.roomsList){roomListMode=d.roomsList;await mesRooms();return;}
    if("roomBack" in d){$("#rooms-workspace").classList.remove("conversation-active");return;}
    if((d.roomNew||d.roomJoin)&&!majeurConfirme()){await completerProfilPourRoom();return;}
    if(d.roomNew)formulaireRoom(d.roomNew);
    else if(d.roomJoin){if(!confirm("Rejoindre cette room ?"))return;await appelRoom("join_room",{p_room:d.roomJoin});roomListMode="mes";await discussionRoom(d.roomJoin);}
    else if(d.roomOpen)await discussionRoom(d.roomOpen);
    else if(d.roomRefresh)await rafraichirDiscussion(true);
    else if(d.roomLeave){
      if(!confirm("Confirmer cette action ?"))return;
      await appelRoom("leave_room",{p_room:d.roomLeave});quitterDiscussion(true);await mesRooms();
    }else if(d.roomBlock){
      if(!confirm("Bloquer cette personne dans les rooms ?"))return;
      const {error}=await client.from("blocks").upsert({blocked_id:d.roomBlock},{ignoreDuplicates:true});if(error)throw error;
      await rafraichirDiscussion(true);signalerEtatRoom("Personne bloquée dans les rooms.");
    }else if(d.roomReport){
      const zone=$("#room-conversation");
      zone.querySelector('[data-room-form="report"]')?.remove();
      const f=document.createElement("form");f.dataset.roomForm="report";f.dataset.id=d.roomReport;f.dataset.user=d.roomUser||"";
      f.className="room-report";f.innerHTML='<label>Motif du signalement<textarea name="motif" required minlength="3" maxlength="500"></textarea></label><p role="alert"></p><button class="btn">Envoyer le signalement</button>';
      zone.querySelector(".room-chat-entete")?.after(f);f.querySelector("textarea").focus();
    }else if(d.roomFriend){await agirAmi(d.roomFriend,"request");signalerEtatRoom("Demande d’amitié envoyée.");}
    else if(d.roomProfile){await openPublic(d.roomProfile);}
    else if("roomMembers" in d){const panneau=$("#room-membres");panneau.hidden=!panneau.hidden;b.setAttribute("aria-expanded",String(!panneau.hidden));}
  })().catch(error=>signalerEtatRoom(error.message||"Action impossible.")).finally(()=>{b.disabled=false;});
});
document.addEventListener("submit",async event=>{
  const f=event.target,type=f.dataset.roomForm;
  if(!type)return;event.preventDefault();
  const d=new FormData(f),alerte=f.querySelector("[role=alert]"),bouton=f.querySelector("button[type=submit],button:not([type])");
  if(!user||!profilPret||bouton?.disabled)return;
  if(bouton)bouton.disabled=true;
  try {
    if(type==="new"){
      if(!majeurConfirme())throw Error("Complète ta date de naissance dans ton profil.");
      if(!joursRoom(ev(f.dataset.id)||{date:"",fin:""}).includes(d.get("jour")))throw Error("Choisis un jour annoncé pour cette sortie.");
      const room=await appelRoom("create_room",{p_event:f.dataset.id,p_date:d.get("jour"),p_name:d.get("nom").trim(),p_meeting:d.get("rdv").trim(),p_capacity:Number(d.get("max"))});
      roomListMode="mes";await discussionRoom(room);
    }else if(type==="msg"){
      const texte=d.get("texte").trim();if(!texte)throw Error("Écris un message.");
      const {error}=await client.from("room_messages").insert({room_id:f.dataset.id,body:texte});if(error)throw error;
      f.elements.texte.value="";await rafraichirDiscussion(false);
    }else{
      const data={room_id:f.dataset.id,reason:d.get("motif").trim()};if(f.dataset.user)data.reported_user=f.dataset.user;
      const {error}=await client.from("reports").insert(data);if(error)throw error;
      f.remove();signalerEtatRoom("Signalement envoyé.");
    }
  }catch(error){if(alerte)alerte.textContent=error.message;}finally{if(bouton)bouton.disabled=false;}
});
async function actualiserCompteurRooms(id) {
  if(!profilPret)return;
  const {count,error}=await client.from("room_members").select("room_id",{count:"exact",head:true}).eq("user_id",id);
  if(user?.id===id)dialog.querySelector("#profil-rooms-total").textContent=error?"—":String(count??0);
}
const ficheOuverte=fen.querySelector(".fiche-rooms[data-event]");
if(fen.open&&ficheOuverte)window.lifeExplorerRooms(ficheOuverte.dataset.event);
