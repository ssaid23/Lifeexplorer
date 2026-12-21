/* ============ 1. TES CONTENUS (à modifier) ============ */
const CATEGORIES = ["Expos", "Concerts", "Ateliers créatifs", "Balades", "Marchés", "Famille", "Autres"];
const MAX_ROOM = 4; /* nombre maximum de personnes par room */

const dateParis = new Intl.DateTimeFormat("fr-CA", {timeZone:"Europe/Paris", year:"numeric", month:"2-digit", day:"2-digit"});
function decalerJour(date, n) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}
function iso(n, maintenant = new Date()) {
  const parts = Object.fromEntries(dateParis.formatToParts(maintenant).map(({type, value}) => [type, value]));
  return decalerJour(parts.year + "-" + parts.month + "-" + parts.day, n);
}
function datesWeekend(aujourdHui) {
  const jour = new Date(aujourdHui + "T12:00:00Z").getUTCDay();
  const samedi = decalerJour(aujourdHui, 6 - jour);
  return [samedi, decalerJour(samedi, 1)];
}

let EVENEMENTS = [];
/* ============ 2. DONNÉES ENREGISTRÉES (dans ton navigateur) ============ */
/* Tout est stocké dans le navigateur de chaque visiteur. Pour que tout le monde voie les mêmes rooms,
   il faudra une vraie base de données (étape suivante). */
const CLE = "lifeexplorer-v1";
let S = {
  pseudo: "", avis: [], favoris: [], profil:{avatar:"🧭",bio:""},
  rooms: [{id:"r1", evId:"e4", nom:"On y va à plusieurs ?", rdv:"Devant la sortie du métro, 14 h 50 (exemple)", orga:"Camille", max:4, participants:["Camille"], messages:[{auteur:"Camille", texte:"Qui veut venir avec moi ? Exemple de room."}]}]
};
try { const d = JSON.parse(localStorage.getItem(CLE)); if (d && typeof d === "object") S = {...S,...d, avis:Array.isArray(d.avis)?d.avis:[], rooms:Array.isArray(d.rooms)?d.rooms:[], favoris:Array.isArray(d.favoris)?d.favoris:[], profil:d.profil||{avatar:"🧭",bio:""}}; } catch(e) { console.warn("Données locales illisibles :",e); }
const save = () => { try { localStorage.setItem(CLE, JSON.stringify(S)); } catch(e) { alert("Espace de stockage plein : supprime des avis avec photos."); } };

/* ============ 3. OUTILS ============ */
const $ = s => document.querySelector(s);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2,6);
const prix = p => p === 0 ? "Gratuit" : p == null ? "Tarif sur la fiche de l’événement" : p + " €";
const jour = d => new Date(d + "T12:00").toLocaleDateString("fr-FR", {weekday:"long", day:"numeric", month:"long"});
const COUL = {"Tout":["#1A1033","#fff"],"Concerts":["#FF3D8B","#fff"],"Expos":["#7B3FE4","#fff"],"Ateliers créatifs":["#FF8A1F","#1A1033"],"Balades":["#14C8A8","#1A1033"],"Marchés":["#FFD23F","#1A1033"],"Famille":["#2D9CFF","#fff"],"Autres":["#5B4B8A","#fff"]};
