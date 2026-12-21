async function chargerFavoris(id) {
  const {data, error} = await client.from("event_favorites").select("event_id").eq("user_id", id);
  if (error) throw error;
  if (user?.id !== id) return;
  favoris = new Set(data.map(ligne => ligne.event_id));
  window.lifeExplorerFavoris([...favoris]);
}

