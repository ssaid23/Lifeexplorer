function formRoom(id) {
  if (!moi()) return;
  const opts = Array.from({length: MAX_ROOM - 1}, (_, i) => i + 2).map(n => `<option value="${n}"${n === MAX_ROOM ? " selected" : ""}>${n} personnes</option>`).join("");
  ouvrir(`<div class="pad"><h2>Créer une room</h2><p class="meta">${esc(ev(id).titre)}</p>
    <form data-form="room" data-id="${id}">
      <label>Nom de la room<input name="nom" required maxlength="60" placeholder="Ex. On y va ensemble ?"></label>
      <label>Point et heure de rendez-vous<input name="rdv" required maxlength="100" placeholder="Ex. devant l’entrée, 10 min avant"></label>
      <label>Taille de la room<select name="max">${opts}</select></label>
      <button class="btn">Créer la room</button>
      <button type="button" class="btn clair" data-act="ev" data-id="${id}">Retour à l’événement</button>
    </form></div>`);
}

function ouvrirRoom(id) {
  const r = S.rooms.find(x => x.id === id); if (!r) return;
  const dedans = false, plein = r.participants.length >= r.max;
  ouvrir(`<div class="pad"><h2>${esc(r.nom)}</h2>
    <p class="meta">${esc(ev(r.evId).titre)} – ${quand(ev(r.evId))}</p>
    <p>RDV : ${esc(r.rdv)}<br>Participants (${r.participants.length}/${r.max}) : ${r.participants.map(esc).join(", ")}</p>
    ${dedans ? `<button class="btn clair" data-act="quitter" data-id="${id}">Quitter la room</button>`
             : `<button class="btn" data-act="rejoindre" data-id="${id}"${plein ? " disabled" : ""}>${plein ? "Room complète" : "Rejoindre la room"}</button>`}
    <button class="btn clair" data-act="ev" data-id="${r.evId}">Voir l’événement</button>
    <h3>Discussion</h3>
    ${dedans ? `<div class="chat">${r.messages.map(m => `<p><b>${esc(m.auteur)}</b> ${esc(m.texte)}</p>`).join("") || `<p class="vide">Aucun message.</p>`}</div>
    <form data-form="msg" data-id="${id}" class="ligne"><input name="texte" required maxlength="300" placeholder="Écrire un message"><button class="btn">Envoyer</button></form>`
    : `<p class="vide">Rejoins la room pour lire et écrire dans la discussion.</p>`}</div>`);
}

function rMesRooms() {
  const l = S.rooms.filter(r => r.participants.includes(S.pseudo));
  $("#mesRooms").innerHTML = '<p class="vide">Les rooms liées au compte seront disponibles ultérieurement.</p>';
}

