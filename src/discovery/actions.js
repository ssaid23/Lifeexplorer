/* ============ 6. ACTIONS ============ */
function vue(v) {
  if(v!=="rooms")window.lifeExplorerQuitterRooms?.();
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
  else if (act === "room-login") { fen.close(); ouvrirAccesCompte(); }
  else if (act === "fermer") fen.close();
});

