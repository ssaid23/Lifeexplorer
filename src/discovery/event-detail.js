function moi() {
  toast("La publication des rooms et des avis sera disponible après leur raccordement aux comptes.");
  return "";
}
const photo = f => new Promise(ok => {
  const r = new FileReader();
  r.onload = () => { const i = new Image();
    i.onload = () => { const k = Math.min(1, 600 / i.width), c = document.createElement("canvas");
      c.width = i.width * k; c.height = i.height * k; c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); ok(c.toDataURL("image/jpeg", .7)); };
    i.onerror = () => ok(""); i.src = r.result; };
  r.readAsDataURL(f);
});

/* ============ 5. FENÊTRES : ÉVÉNEMENT, ROOMS ============ */
const ouvrir = h => { fen.removeAttribute("aria-labelledby"); fen.innerHTML = `<button class="x" data-act="fermer" aria-label="Fermer">✕</button>` + h; if (!fen.open) fen.showModal(); };

const roomLigne = r => `<div class="room"><div><b>${esc(r.nom)}</b><br><small>RDV : ${esc(r.rdv)} – par ${esc(r.orga)}</small></div>
  <span class="n">${r.participants.length}/${r.max}</span><button class="btn clair" data-act="room" data-id="${r.id}">Ouvrir</button></div>`;

const avisHtml = x => `<div class="avis"><b>${esc(x.auteur)}</b> <span>★ ${x.note}</span><p>${esc(x.texte)}</p>${x.photo ? `<img src="${x.photo}" alt="Photo partagée par ${esc(x.auteur)}">` : ""}</div>`;

function ouvrirEv(id) {
  const e=ev(id);
  if (!e) return toast("Cette sortie n’est plus au catalogue.");
  const av=S.avis.filter(x=>x.evId===id).reverse();
  const termine=(e.fin||e.date)<iso(0);
  const adresse=[e.lieu,e.adresse].filter(Boolean).join(" · ");
  const position=aDesCoordonnees(e)?e.lat+","+e.lon:adresse;
  const officiel=/^https?:\/\//i.test(e.lien);
  const action=termine?"faite":"prevue";
  ouvrir(`${affiche(e,true)}<div class="pad fiche">
    <div class="fiche-haut"><span>${esc(e.categorie)}</span><strong>${e.prix==null?"Tarif à consulter":prix(e.prix)}</strong></div>
    <h2 id="titre-fiche">${esc(e.titre)}</h2>
    <p class="ligne-info">${icone("cal")}<span>${quand(e)}${e.fin && e.fin!==e.date?" · jusqu’au "+jour(e.fin):""}</span></p>
    <p class="ligne-info">${icone("pin")}<span>${esc(adresse||"Lieu à préciser")}
      ${position?`<a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(position)}" target="_blank" rel="noopener noreferrer">Itinéraire ${icone("arrow")}</a>`:""}</span></p>
    ${e.tarif?`<p class="meta">${esc(e.tarif)}</p>`:""}
    <div class="actions-fiche">
      <button class="btn" type="button" data-sortie-${action}="${esc(id)}" data-sortie-titre="${esc(e.titre)}" data-sortie-date="${e.date}" data-sortie-fin="${esc(e.fin||e.date)}">${termine?"J’y suis allé":"Ajouter à mes événements à venir"}</button>
      ${coeur(e)}
      <button type="button" class="btn clair" data-act="share" data-id="${esc(id)}" aria-label="Partager cette sortie" title="Partager">${icone("share")}</button>
    </div>
    ${officiel?`<a class="officiel" href="${esc(e.lien)}" target="_blank" rel="noopener noreferrer">Site officiel de la sortie ${icone("arrow")}</a>`:""}
    <p class="description">${esc(e.description)}</p>
    <div class="fiche-rooms"><h3>Y aller ensemble</h3>
      ${roomsDe(id).map(roomLigne).join("") || '<p class="meta">Les rooms en ligne ne sont pas encore disponibles.</p>'}
      <button type="button" class="btn clair" data-act="share" data-id="${esc(id)}">Proposer à des amis</button></div>
    ${av.length?"<h3>Avis et photos</h3>"+av.map(avisHtml).join(""):""}
    ${e.source?`<p class="meta source">${esc(e.source)}</p>`:""}
    <span role="status" id="retour-fiche"></span>
  </div>`);
  fen.setAttribute("aria-labelledby","titre-fiche");
  fen.scrollTop=0;
}
