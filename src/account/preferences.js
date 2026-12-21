dialog.querySelector("#profil-reglages").addEventListener("click", () => {
  ouvrirPanneauProfil("Paramètres", document.querySelector("#profil-parametres"));
});
document.querySelector("#profil-preferences").addEventListener("submit", event => {
  event.preventDefault();
  run(async () => {
    if (!user) return;
    const champs = event.target.elements;
    const preferences = {langue:champs.langue.value, theme:champs.theme.value, room:champs.room.checked, rappel:champs.rappel.checked, message:champs.message.checked};
    const {error} = await client.auth.updateUser({data:{lifeexplorer_preferences:preferences}});
    if (error) throw error;
    appliquerThemeCompte(preferences.theme);
    show("Préférences enregistrées.");
  });
});

if (publicId && /^[0-9a-f-]{36}$/i.test(publicId)) run(() => openPublic(publicId));

