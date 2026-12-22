profile.addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    if (!user) return openAccount();
    const fields = profile.elements;
    const infos = {...user.user_metadata?.lifeexplorer,...Object.fromEntries(champsPrives.map(champ => [champ, fields[champ].value.trim()])),interets:[...fields.interets.selectedOptions].map(x => x.value).join(", ")};
    const age=ageDepuisDate(infos.naissance);if(age!==null)infos.age=String(age);
    if ((infos.photo && !imageHTTPS(infos.photo))) {
      show("Les images doivent utiliser un lien HTTPS.");
      return;
    }
    const {error} = await client.from("social_profiles").upsert({
      user_id: user.id, pseudo: fields.pseudo.value.trim(), 
      bio: fields.bio.value.trim(), is_public: fields.is_public.checked
    });
    if (error) throw error;
    const {data, error: erreurPrivee} = await client.auth.updateUser({data:{lifeexplorer:infos}});
    if (erreurPrivee) throw erreurPrivee;
    user = data.user;
    await loadAccount();
    show("Profil enregistré.");
  });
});

dialog.querySelector("#social-deconnexion").addEventListener("click", () => run(async () => {
  const {error} = await client.auth.signOut();
  if (error) throw error;
  if (photoLocale) URL.revokeObjectURL(photoLocale);
  photoLocale = undefined;
  profile.reset();
  history.replaceChildren();
  mode("connexion");
  show("Tu es déconnecté.");
}));

