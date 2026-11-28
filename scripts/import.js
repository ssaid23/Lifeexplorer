// Importe les événements « Que faire à Paris » (Ville de Paris) dans evenements.json
const fs = require("fs");

/* ===== Réglages à modifier si besoin ===== */
const JOURS = 30;   // nombre de jours à venir à importer
const MAX = 1500;   // nombre maximum d'événements gardés
const SOURCE = "Que faire à Paris – Ville de Paris (opendata.paris.fr)";
const URL_API = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records";

const jourParis = d => new Date(d).toLocaleDateString("sv-SE", {timeZone: "Europe/Paris"});
const heureParis = d => new Date(d).toLocaleTimeString("fr-FR", {timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit"});
const debut = jourParis(new Date());
const fin = jourParis(new Date(Date.now() + JOURS * 864e5));

const CATEGORIES = [
  ["Concerts", /concert|musique|jazz|rock|opéra|opera|dj set|live/i],
  ["Expos", /expo|musée|musee|galerie|photo|vernissage|art contemporain/i],
  ["Ateliers créatifs", /atelier|stage|créatif|creatif|initiation/i],
  ["Balades", /balade|visite|promenade|parcours|randonn/i],
  ["Marchés", /marché|marche|brocante|vide-grenier|foire|salon/i],
  ["Famille", /enfant|famille|jeune public|conte|marionnette/i]
];
const STYLE = {
  "Concerts": ["🎷", "#2A2A52", "#B0305A"], "Expos": ["🖼️", "#1F3FBF", "#6C5CE7"],
  "Ateliers créatifs": ["🎨", "#C2410C", "#BE185D"], "Balades": ["🚶", "#B45309", "#DC2626"],
  "Marchés": ["🧺", "#0F766E", "#15803D"], "Famille": ["🎈", "#7C2D12", "#1E3A8A"],
  "Autres": ["✨", "#374151", "#2B50E6"]
};

const txt = h => String(h ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/&#39;|&rsquo;/g, "’").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/* ===== Filtre 18-25 ans : seuls les événements qui visent cette tranche d'âge sont gardés ===== */
let nbJeunes = 0, nbEcartes = 0;

function ciblesJeunes(texte) {
  for (const m of texte.matchAll(/(\d{1,2})\s*(?:-|–|—|à|et)\s*(\d{1,2})\s*ans/gi)) {
    const a = +m[1], b = +m[2];
    if (a >= 15 && a <= 26 && b >= 24 && b <= 35) return true;
  }
  return /moins de (2[5-9]|30) ans|jeunes? adultes?|étudiant|etudiant|campus|universitaire/i.test(texte);
}

/* ===== Lien du site de l'activité (jamais celui de la Ville de Paris) ===== */
const HOTES_A_EVITER = /(^|\.)(quefaire|opendata)\.paris\.fr$/i;
const urlOk = v => {
  try { const u = new URL(String(v ?? "").trim()); return /^https?:$/.test(u.protocol) && !HOTES_A_EVITER.test(u.hostname) ? u.href : ""; }
  catch { return ""; }
};
function lienOfficiel(r) {
  for (const k of ["access_link", "contact_url"]) { const u = urlOk(r[k]); if (u) return u; }
  for (const [k, v] of Object.entries(r)) {
    if (typeof v !== "string" || /cover|image|photo|facebook|twitter|instagram|youtube|mail|^url$|^id$/i.test(k)) continue;
    const u = urlOk(v); if (u) return u;
  }
  return "";
}

async function recuperer() {
  const tous = [];
  for (let offset = 0; offset < 9900; offset += 100) {
    const params = new URLSearchParams({
      limit: "100", offset: String(offset), order_by: "date_start",
      where: `date_end >= date'${debut}' AND date_start <= date'${fin}'`
    });
    const rep = await fetch(`${URL_API}?${params}`);
    if (!rep.ok) throw new Error(`Erreur ${rep.status} : ${(await rep.text()).slice(0, 600)}`);
    const data = await rep.json();
    if (offset === 0) {
      console.log("Total annoncé par l'API :", data.total_count);
      console.log("Premier enregistrement reçu :", JSON.stringify(data.results?.[0], null, 2)?.slice(0, 2000));
    }
    tous.push(...(data.results || []));
    if (!data.results || data.results.length < 100) break;
  }
  return tous;
}

function convertir(r) {
  if (!r.title || !r.date_start) return null;
  const jDebut = jourParis(r.date_start);
  const jFin = r.date_end ? jourParis(r.date_end) : jDebut;
  if (jFin < debut || jDebut > fin) return null;
  const h = heureParis(r.date_start);
  const tags = Array.isArray(r.tags) ? r.tags.join(" ") : txt(r.tags);
  const texteCible = [r.audience, tags, r.title, r.lead_text, r.description].map(txt).join(" ");
  const vise = ciblesJeunes(texteCible);
  if (!vise) { nbEcartes++; return null; }
  if (vise) nbJeunes++;
  const categorie = (CATEGORIES.find(([, re]) => re.test(tags + " " + r.title)) || ["Autres"])[0];
  const [emoji, c1, c2] = STYLE[categorie];
  const cp = txt(r.address_zipcode);
  const n = Number(cp.slice(3));
  const quartier = /^750\d\d$/.test(cp) ? n + (n === 1 ? "er" : "e") + " arr." : txt(r.address_city);
  const type = txt(r.price_type).toLowerCase();
  const detail = txt(r.price_detail);
  const nombre = detail.match(/(\d+(?:[.,]\d+)?)\s*(€|euro)/i);
  const prix = (type.includes("gratuit") && !type.includes("condition")) ? 0 : nombre ? Number(nombre[1].replace(",", ".")) : null;
  const affiche = typeof r.cover_url === "string" ? r.cover_url : (r.cover_url && r.cover_url.url) || "";
  return {
    id: "q" + String(r.id ?? r.title + jDebut).replace(/[^a-zA-Z0-9]/g, "-"),
    titre: txt(r.title).slice(0, 150), categorie,
    date: jDebut < debut ? debut : jDebut, fin: jFin,
    heure: h === "00:00" ? "" : h,
    lieu: txt(r.address_name) || "Lieu précisé sur la fiche",
    adresse: [r.address_street, cp, r.address_city].map(txt).filter(Boolean).join(", "),
    quartier, prix, tarif: detail.slice(0, 200), emoji, c1, c2,
    affiche, lien: lienOfficiel(r) || (/^https?:\/\//i.test(String(r.url ?? "")) ? String(r.url).trim() : ""), cible: "18-25",
    description: txt([r.lead_text, r.description].filter(Boolean).join(" ")).slice(0, 1500),
    source: SOURCE
  };
}

(async () => {
  const brut = await recuperer();
  const unique = new Map();
  for (const r of brut) { const e = convertir(r); if (e && !unique.has(e.id)) unique.set(e.id, e); }
  const liste = [...unique.values()].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)).slice(0, MAX);
  if (!liste.length) throw new Error("Aucun événement 18-25 ans trouvé sur la période : envoie le journal pour ajuster la détection.");
  fs.writeFileSync("evenements.json", JSON.stringify(liste));
  console.log(`${liste.length} événements enregistrés dans evenements.json`);
  console.log(`${nbJeunes} événements visent les 18-25 ans (conservés), ${nbEcartes} écartés.`);
  console.log("Exemples conservés :", liste.slice(0, 8).map(e => e.titre));
  console.log("Avec site de l'activité :", liste.filter(e => e.lien).length, "sur", liste.length);
})().catch(e => { console.error(e); process.exit(1); });
