import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.4/+esm";

const client = createClient("https://tdvxtxjwjzagtbkrnsuy.supabase.co", "sb_publishable_hd20usBTbSeVfkkcSlAEyQ_Xs4sC_uV");
const dialog = document.querySelector("#compte-social");
const emailForm = dialog.querySelector("#social-email");
const profile = dialog.querySelector("#social-profil");
const history = dialog.querySelector("#social-sorties");
const notice = dialog.querySelector("[role=status]");
const account = document.querySelector("#bouton-compte");
const champsPrives = ["prenom","age","quartier","statut","langues","ambiance","modeSortie"];
const imageHTTPS = valeur => {
  try { const url = new URL(valeur); return url.protocol === "https:" && !url.username && !url.password ? url.href : ""; }
  catch { return ""; }
};
