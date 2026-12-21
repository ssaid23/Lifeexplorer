let photoLocale;
async function chargerPhotoProfil(id, nouvellePhoto) {
  const {data, error} = nouvellePhoto ? {data:nouvellePhoto} : await client.storage.from("profile-photos").download(id + "/avatar");
  if (error || user?.id !== id) return;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = URL.createObjectURL(data);
  const photo = document.querySelector("#photo-entete");
  photo.src = photoLocale;
  photo.hidden = false;
  if (!dialog.classList.contains("page-compte")) return;
  const avatar = dialog.querySelector("#social-avatar");
  avatar.querySelector("img")?.remove();
  const image = new Image();
  image.alt = "Photo de profil";
  image.src = photoLocale;
  avatar.append(image);
}
document.querySelector("#profil-photo-fichier").addEventListener("change", event => {
  const champ = event.target;
  const fichier = champ.files[0];
  if (!fichier || !user) return;
  run(async () => {
    if (!["image/jpeg", "image/png", "image/webp"].includes(fichier.type) || fichier.size > 2 * 1024 * 1024) {
      champ.value = "";
      show("Choisis une image JPEG, PNG ou WebP de 2 Mo maximum.");
      return;
    }
    const id = user.id;
    champ.disabled = true;
    try {
      const {error} = await client.storage.from("profile-photos").upload(id + "/avatar", fichier, {upsert:true, contentType:fichier.type, cacheControl:"0"});
      if (error) throw error;
      if (user?.id === id) {
        await chargerPhotoProfil(id, fichier);
        show("Photo de profil enregistrée.");
      }
    } finally {
      champ.disabled = false;
      champ.value = "";
    }
  });
});

