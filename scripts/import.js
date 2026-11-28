// Importe les événements « Que faire à Paris » (Ville de Paris) dans evenements.json
const fs = require("fs");

/* ===== Réglages à modifier si besoin ===== */
const JOURS = 14;   // nombre de jours à venir à importer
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
    affiche, lien: r.url || "",
    description: txt([r.lead_text, r.description].filter(Boolean).join(" ")).slice(0, 1500),
    source: SOURCE
  };
}

(async () => {
  const brut = await recuperer();
  const unique = new Map();
  for (const r of brut) { const e = convertir(r); if (e && !unique.has(e.id)) unique.set(e.id, e); }
  const liste = [...unique.values()].sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure)).slice(0, MAX);
  if (!liste.length) throw new Error("Aucun événement converti : les noms de champs ont peut-être changé.");
  fs.writeFileSync("evenements.json", JSON.stringify(liste));
  console.log(`${liste.length} événements enregistrés dans evenements.json`);
})().catch(e => { console.error(e); process.exit(1); });
