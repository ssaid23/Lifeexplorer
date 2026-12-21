function afficherChoixInterets(select) {
  const conteneur = document.querySelector("#profil-interets-choix");
  conteneur.replaceChildren();
  for (const groupe of select.children) {
    if (groupe.tagName === "OPTGROUP") conteneur.append(textePost("h4",groupe.label));
    for (const option of groupe.tagName === "OPTGROUP" ? groupe.children : [groupe]) {
      const bouton = textePost("button",option.textContent);
      bouton.type = "button";
      bouton.setAttribute("aria-pressed",String(option.selected));
      bouton.addEventListener("click",() => {
        option.selected = !option.selected;
        bouton.setAttribute("aria-pressed",String(option.selected));
      });
      conteneur.append(bouton);
    }
  }
}
profileLink.addEventListener("click",event => {
  event.preventDefault();
  run(async () => {
    await navigator.clipboard.writeText(profileLink.href);
    show("Lien public copié. Ton profil complet reste accessible depuis Mon profil.");
  });
});
