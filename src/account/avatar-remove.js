document.querySelector("#profil-retirer-photo").addEventListener("click", () => run(async () => {
  if (!user) return;
  const id = user.id;
  const {error} = await client.storage.from("profile-photos").remove([id + "/avatar"]);
  if (error) throw error;
  const infos = user.user_metadata?.lifeexplorer;
  if (infos?.photo) {
    const {error} = await client.auth.updateUser({data:{lifeexplorer:{...infos,photo:null}}});
    if (error) throw error;
  }
  if (user?.id !== id) return;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = undefined;
  const photo = document.querySelector("#photo-entete");
  photo.hidden = true;
  photo.removeAttribute("src");
  dialog.querySelector("#social-avatar").replaceChildren(personnagePixel(id));
  show("Photo retirée.");
}));

