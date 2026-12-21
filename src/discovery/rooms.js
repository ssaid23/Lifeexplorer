function rMesRooms() {
  if (window.lifeExplorerMesRooms && !$("#rooms").hidden) window.lifeExplorerMesRooms();
  else if (!window.lifeExplorerMesRooms) $("#mesRooms").innerHTML = '<p class="vide">Chargement des rooms…</p>';
}

