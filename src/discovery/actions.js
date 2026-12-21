/* ============ 6. ACTIONS ============ */
function vue(v) {
  document.querySelectorAll("main > section").forEach(s => s.hidden = s.id !== v);
  document.querySelectorAll("nav [data-vue]").forEach(b => {
    b.classList.toggle("on",b.dataset.vue===v);
    if(b.dataset.vue===v) b.setAttribute("aria-current","page"); else b.removeAttribute("aria-current");
  });
  if (v==="evenements" && carteActive) requestAnimationFrame(()=>mapInstance?.invalidateSize());
}
document.addEventListener("click", e => {
  if (e.target === fen) { fen.close(); return; }
  const el = e.target.closest("[data-act],[data-vue]"); if (!el) return;
  const {act, id, v} = el.dataset;
  if (el.dataset.vue) {
    e.preventDefault();
    if (location.hash === "#favoris") history.replaceState(null, "", location.pathname + location.search);
    vue(el.dataset.vue);
    if (el.dataset.vue === "favoris") rFavoris();
    window.scrollTo(0, 0);
    return;
  }
  if (act === "reset") $("#effacer-filtres").click();
  else if (act === "cat") { cat = v; rFiltres(); rListe(); }
  else if (act === "rapide") { rapide = rapide === v ? "" : v; jourSel = ""; rFiltres(); rListe(); }
  else if (act === "ev") ouvrirEv(id);
  else if (act === "room") ouvrirRoom(id);
  else if (act === "nouvelle") formRoom(id);
  else if (act === "fermer") fen.close();
  else if (act === "rejoindre" && moi()) {
    const r = S.rooms.find(x => x.id === id);
    if (r && !r.participants.includes(S.pseudo) && r.participants.length < r.max) { r.participants.push(S.pseudo); save(); render(); ouvrirRoom(id); }
  }
  else if (act === "quitter") {
    const r = S.rooms.find(x => x.id === id);
    if (r) { r.participants = r.participants.filter(p => p !== S.pseudo); save(); render(); ouvrirRoom(id); }
  }
});

document.addEventListener("submit", async e => {
  const f = e.target.dataset.form; if (!f) return;
  e.preventDefault();
  if (!moi()) return;
  const d = new FormData(e.target), id = e.target.dataset.id;
  if (f === "avis") {
    const file = d.get("photo");
    S.avis.push({id:uid(), evId:id, auteur:S.pseudo, note:+d.get("note"), texte:d.get("texte"), photo:(file && file.size) ? await photo(file) : ""});
    save(); ouvrirEv(id);
  } else if (f === "room") {
    const r = {id:uid(), evId:id, nom:d.get("nom"), rdv:d.get("rdv"), orga:S.pseudo, max:Math.max(2,Math.min(20,+d.get("max") || 4)), participants:[S.pseudo], messages:[]};
    S.rooms.push(r); save(); render(); ouvrirRoom(r.id);
  } else if (f === "msg") {
    const r = S.rooms.find(x => x.id === id);
    if (r && r.participants.includes(S.pseudo)) { r.messages.push({auteur:S.pseudo, texte:d.get("texte"), date:new Date().toISOString()}); save(); ouvrirRoom(id); }
  }
});

