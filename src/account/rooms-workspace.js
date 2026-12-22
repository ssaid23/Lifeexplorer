
let roomListMode="mes", roomCourante=null, roomGeneration=0, roomCanal=null, roomIntervalle=null, roomActualisation=null;
const workspace=$("#rooms-workspace"), conversation=$("#room-conversation");
const etatRoomVide=conversation.innerHTML;
function signalerEtatRoom(message){
  const cible=fen.open&&(fen.querySelector("#retour-fiche")||fen.querySelector("[role=alert]")) || $("#room-alert");
  if(cible)cible.textContent=message;else toast(message);
}
function quitterDiscussion(effacer=false){
  roomGeneration++;roomCourante=null;
  if(roomIntervalle){clearInterval(roomIntervalle);roomIntervalle=null;}
  if(roomCanal){client.removeChannel?.(roomCanal);roomCanal=null;}
  if(effacer){workspace.classList.remove("conversation-active");conversation.innerHTML=etatRoomVide;}
}
window.lifeExplorerQuitterRooms=()=>quitterDiscussion(true);
function miniatureRoom(eventId) {
  const evenement=ev(eventId);
  return evenement?affiche(evenement):'<div class="visuel" style="--teinte:var(--violet)"><span>Room</span></div>';
}
async function mesRooms(){
  if(!user||!profilPret)return;
  const id=user.id,mode=roomListMode,zone=$("#mesRooms");
  document.querySelectorAll("[data-rooms-list]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.roomsList===mode)));
  let rooms;
  try {
    if(mode==="disponibles")rooms=await appelRoom("available_rooms",{});
    else{
      const {data,error}=await client.from("room_members").select("rooms(id,name,event_id,event_date,capacity)").eq("user_id",id);
      if(error)throw error;rooms=data.map(x=>x.rooms).filter(Boolean);
    }
    if(user?.id!==id||roomListMode!==mode)return;
    rooms.sort((a,b)=>a.event_date.localeCompare(b.event_date));
    zone.innerHTML=rooms.map(r=>`<button type="button" class="room-liste-item" data-room-${mode==="mes"?"open":"join"}="${esc(r.id)}" ${roomCourante?.id===r.id?'aria-current="true"':""}>${miniatureRoom(r.event_id)}<span><strong>${esc(r.name)}</strong><small>${esc(court(r.event_date))} · ${esc(ev(r.event_id)?.titre||"Événement")}</small>${mode==="disponibles"?`<small>${Number(r.members)} / ${Number(r.capacity)} personnes</small>`:""}</span><span aria-hidden="true">›</span></button>`).join("")||`<div class="room-liste-vide"><p>${mode==="mes"?"Aucune room pour le moment.":"Aucune room disponible pour l’instant."}</p><button class="btn clair" data-vue="evenements">Découvrir les sorties</button></div>`;
  }catch(err){if(user?.id===id&&roomListMode===mode)zone.textContent="Rooms indisponibles. Réessaie plus tard.";}
}
window.lifeExplorerMesRooms=()=>mesRooms();
document.addEventListener("click",event=>{if(event.target.closest('[data-vue="rooms"]')&&profilPret)mesRooms();});
function nomRoom(id,profils){
  if(id===user?.id)return "Moi";
  return profils.find(p=>p.user_id===id)?.pseudo||"Membre privé";
}
function renduMembres(membres,profils,bloques){
  return membres.map(m=>{
    const id=m.user_id,nom=nomRoom(id,profils),bloque=bloques.includes(id),moi=id===user?.id;
    return `<div class="room-membre"><span class="room-initiale">${esc(nom.slice(0,1).toUpperCase())}</span><div><strong>${esc(nom)}${id===roomCourante.owner_id?" · Organisateur":""}</strong>${bloque?'<small>Bloqué dans les rooms</small>':""}</div>${moi||bloque?"":`<details><summary aria-label="Actions pour ${esc(nom)}">⋯</summary><div class="room-membre-actions"><button type="button" data-room-profile="${esc(id)}">Voir le profil</button><button type="button" data-room-friend="${esc(id)}">Ajouter en ami</button><button type="button" data-room-block="${esc(id)}">Bloquer</button><button type="button" data-room-report="${esc(roomCourante.id)}" data-room-user="${esc(id)}">Signaler</button></div></details>`}</div>`;
  }).join("");
}
async function discussionRoom(roomId){
  const id=user?.id;
  quitterDiscussion(false);const generation=roomGeneration;
  const room=(await appelRoom("room_details",{p_room:roomId}))?.[0];
  if(user?.id!==id||generation!==roomGeneration)return;
  if(!room)throw Error("Cette room est indisponible.");
  roomCourante=room;
  fen.close();vue("rooms");workspace.classList.add("conversation-active");
  const titre=ev(room.event_id)?.titre||"Sortie";
  conversation.innerHTML=`<header class="room-chat-entete"><button class="btn clair room-retour" type="button" data-room-back aria-label="Retour aux rooms">←</button>${miniatureRoom(room.event_id)}<div class="room-entete-texte"><h3>${esc(room.name)}</h3><p>${esc(titre)} · ${esc(dateLongue(room.event_date))}</p><p class="meta">${esc(room.meeting)}</p></div><button class="btn clair" type="button" data-room-members aria-expanded="false" aria-controls="room-membres">Participants <span id="room-nombre"></span></button><details class="room-options"><summary aria-label="Options de la room">⋯</summary><div><button data-room-refresh type="button">Actualiser</button><button data-room-report="${esc(room.id)}" type="button">Signaler</button><button data-room-leave="${esc(room.id)}" type="button">${room.owner_id===id?"Supprimer la room":"Quitter la room"}</button></div></details></header><div id="room-membres" hidden></div><div class="room-chat-info"><span id="room-live" class="meta">Connexion…</span><span class="meta">Privilégie un rendez-vous dans un lieu public.</span></div><div class="room-messages" id="room-messages" role="log" aria-live="polite"><p class="meta">Chargement des messages…</p></div><p id="room-alert" role="alert"></p><form class="room-composer" data-room-form="msg" data-id="${esc(room.id)}"><input name="texte" aria-label="Message" maxlength="300" required placeholder="Écrire un message…" autocomplete="off"><button type="submit" class="btn">Envoyer</button><p role="alert"></p></form>`;
  await Promise.all([mesRooms(),rafraichirDiscussion(true)]);
  if(generation!==roomGeneration||!roomCourante)return;
  $("#room-live").textContent="Actualisation automatique";
  roomIntervalle=setInterval(()=>{if(!document.hidden&&!$("#rooms").hidden)rafraichirDiscussion(false).catch(()=>{});},8000);
  if(typeof client.channel==="function"){
    roomCanal=client.channel("room-"+room.id+"-"+generation).on("postgres_changes",{event:"INSERT",schema:"public",table:"room_messages",filter:"room_id=eq."+room.id},()=>rafraichirDiscussion(false).catch(()=>{})).subscribe(st=>{
      if(generation===roomGeneration&&$("#room-live"))$("#room-live").textContent=st==="SUBSCRIBED"?"Connecté · actualisation automatique":"Actualisation automatique";
    });
  }
}
async function rafraichirDiscussion(force=false){
  if(!roomCourante||roomActualisation===roomGeneration||!user)return;
  const roomId=roomCourante.id,id=user.id,generation=roomGeneration;
  roomActualisation=generation;
  try{
    const [messages,membres,bloques]=await Promise.all([
      client.from("room_messages").select("id,user_id,body,created_at").eq("room_id",roomId).order("created_at",{ascending:false}).limit(200),
      client.from("room_members").select("user_id").eq("room_id",roomId),
      client.from("blocks").select("blocked_id").eq("blocker_id",id)
    ]);
    if(messages.error||membres.error)throw messages.error||membres.error;
    if(generation!==roomGeneration||user?.id!==id)return;
    if(!membres.data.some(m=>m.user_id===id)){quitterDiscussion(true);await mesRooms();return;}
    const ids=[...new Set([...membres.data.map(m=>m.user_id),...messages.data.map(m=>m.user_id)])];
    const profils=ids.length?(await client.from("social_profiles").select("user_id,pseudo").in("user_id",ids)).data||[]:[];
    if(generation!==roomGeneration||user?.id!==id)return;
    const chat=$("#room-messages"),ancien=chat.scrollTop,bas=chat.scrollHeight-chat.clientHeight-ancien<80;
    const bloc=(bloques.data||[]).map(b=>b.blocked_id);
    const html=[...messages.data].reverse().map(m=>`<div class="room-message ${m.user_id===id?"mine":""}"><small>${esc(nomRoom(m.user_id,profils))} · ${esc(new Date(m.created_at).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"}))}</small><p>${esc(m.body)}</p></div>`).join("")||'<div class="room-chat-vide"><h3>Dis bonjour !</h3><p>Propose un point de rendez-vous ou parle de la sortie.</p></div>';
    if(chat.innerHTML!==html){chat.innerHTML=html;chat.scrollTop=force||bas?chat.scrollHeight:ancien;}
    const membre=$("#room-membres");if(!membre.querySelector("details[open]")||force)membre.innerHTML=renduMembres(membres.data,profils,bloc);
    $("#room-nombre").textContent="("+membres.data.length+")";
  }catch(error){if(generation===roomGeneration)signalerEtatRoom(error.message||"Discussion indisponible.");}
  finally{if(roomActualisation===generation)roomActualisation=null;}
}
