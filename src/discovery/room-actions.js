function profilRoom(id){const r=S.rooms.find(x=>x.id===id);if(!r)return; if(r.orga!==S.pseudo){toast("Seul le créateur peut modifier cette room.");return;}
 ouvrir(`<div class="pad"><h2>Gérer la room</h2><form data-form="edit-room" data-id="${id}"><label>Nom<input name="nom" maxlength="60" required value="${esc(r.nom)}"></label><label>Rendez-vous<input name="rdv" maxlength="100" required value="${esc(r.rdv)}"></label><label>Capacité (2 à 20)<input name="max" type="number" min="2" max="20" value="${Math.max(2,Math.min(20,+r.max||4))}"></label><button class="btn">Enregistrer</button><button type="button" class="btn clair" data-act="supprimer-room" data-id="${id}">Supprimer la room</button></form></div>`);
}
const originalOuvrirRoom=ouvrirRoom;
ouvrirRoom=function(id){originalOuvrirRoom(id);const r=S.rooms.find(x=>x.id===id);if(!r)return;const pad=fen.querySelector(".pad");if(!pad)return;
 if(r.orga===S.pseudo){const b=document.createElement("button");b.className="btn clair";b.textContent="Modifier / gérer la room";b.dataset.act="gerer-room";b.dataset.id=id;pad.insertBefore(b,pad.children[2]||null);}
 const chat=pad.querySelector(".chat");if(chat){chat.innerHTML=r.messages.map(m=>`<p><b>${esc(m.auteur)}</b> ${esc(m.texte)}<br><small class="msg-date">${m.date?new Date(m.date).toLocaleString("fr-FR"):""}</small></p>`).join("")||'<p class="vide">Aucun message.</p>';chat.scrollTop=chat.scrollHeight;}
};
document.addEventListener("click",e=>{
 const b=e.target.closest("[data-act]");if(!b)return;const {act,id}=b.dataset;
 if(act==="share")partager(ev(id));
 else if(act==="map" || act==="list")ouvrirCarte(act==="map");
 else if(act==="ce-soir"){rapide="auj";jourSel="";rFiltres();rListe();window.scrollTo({top:$("#jours").offsetTop-80,behavior:"smooth"});}
 else if(act==="gerer-room")profilRoom(id);
 else if(act==="supprimer-room"){const r=S.rooms.find(x=>x.id===id);if(r&&r.orga===S.pseudo&&confirm("Supprimer définitivement cette room ?")){S.rooms=S.rooms.filter(x=>x.id!==id);save();fen.close();render();toast("Room supprimée");}}
});
/* Étend le gestionnaire de formulaires sans remplacer les parcours existants. */
document.addEventListener("submit",e=>{
 const f=e.target.dataset.form;if(!f)return;
 if(f==="edit-room"){e.preventDefault();const r=S.rooms.find(x=>x.id===e.target.dataset.id);if(!r||r.orga!==S.pseudo)return;const d=new FormData(e.target);r.nom=String(d.get("nom")).slice(0,60);r.rdv=String(d.get("rdv")).slice(0,100);r.max=Math.max(r.participants.length,Math.min(20,Math.max(2,+d.get("max")||4)));save();ouvrirRoom(r.id);toast("Room mise à jour");}
},true);
/* Compatibilité des messages horodatés et limite de taille photo. */
/* Contrôle de capacité des rooms : 2 à 20 personnes. */
const ancienFormRoom=formRoom;
formRoom=function(id){if(!moi())return;ouvrir(`<div class="pad"><h2>Créer une room</h2><p class="meta">${esc(ev(id).titre)}</p><form data-form="room" data-id="${esc(id)}"><label>Nom de la room<input name="nom" required maxlength="60" placeholder="Ex. On y va ensemble ?"></label><label>Point et heure de rendez-vous<input name="rdv" required maxlength="100" placeholder="Ex. devant l’entrée, 10 min avant"></label><label>Taille de la room (2 à 20)<input name="max" type="number" min="2" max="20" value="4"></label><button class="btn">Créer la room</button><button type="button" class="btn clair" data-act="ev" data-id="${esc(id)}">Retour à l’événement</button></form></div>`);};
try {document.body.classList.toggle("dark",localStorage.getItem("lifeexplorer-theme")!=="light");} catch {document.body.classList.add("dark");}
$("#liste").innerHTML='<div class="grille"><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div></div>';
