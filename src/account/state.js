const profileLink = dialog.querySelector("#social-lien");
const params = new URLSearchParams(location.search);
const publicId = params.get("profil");
const profileRequested = params.has("mon-profil");
let user = null;
let profilPret = false;
let modeEmail = "connexion";
let favoris = new Set();
const operationsFavoris = new Set();

function definirProfilPret(valeur) {
  profilPret = valeur;
  document.documentElement.dataset.profilPret = valeur ? "oui" : "non";
}

