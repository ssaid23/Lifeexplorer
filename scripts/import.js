// Importe les événements « Que faire à Paris » (Ville de Paris) dans evenements.json
const fs = require("fs");

/* ===== Réglages à modifier si besoin ===== */
const JOURS = 30;   // nombre de jours à venir à importer
const SOURCE = "Que faire à Paris – Ville de Paris (opendata.paris.fr)";
const URL_API = "https://opendata.paris.fr/api/explore/v2.1/catalog/datasets/que-faire-a-paris-/records";

const jourParis = d => new Date(d).toLocaleDateString("sv-SE", {timeZone: "Europe/Paris"});
const heureParis = d => new Date(d).toLocaleTimeString("fr-FR", {timeZone: "Europe/Paris", hour: "2-digit", minute: "2-digit"});
const debut = jourParis(new Date());
const fin = jourParis(new Date(Date.now() + JOURS * 864e5));

const CATEGORIES = [
  ["Soirées & danse", /\b(danse|dance|karaok[eé]|aftershow|clubbing|bal|salsa|konpa|bachata|techno|soir[ée]e)\b/i],
  ["Cinéma", /\b(cin[ée]ma|cin[ée]matographique|cin[ée]club|projection|film|cin[ée]math[èe]que)\b/i],
  ["Spectacles", /th[ée][âa]tre|spectacle|humour|stand[- ]?up|magie|cabaret|one[- ](wo)?man|cirque/i],
  ["Concerts", /concert|musique|\bjazz\b|\brock\b|op[ée]ra|dj set|chorale|r[ée]cital/i],
  ["Expos", /\bexpo|mus[ée]e|galerie|photographie|vernissage|art contemporain/i],
  ["Ateliers créatifs", /atelier|\bstage\b|cr[ée]atif|initiation/i],
  ["Balades", /balade|visite|promenade|parcours|randonn/i],
  ["Sport & jeux", /\bsports?\b|tournoi|\bjeux?\b|course|yoga|escalade|football|futsal|capoeira|roller|basket|badminton|rugby|tennis|pilates|natation|fitness/i],
  ["Marchés", /march[ée]\b|brocante|vide[- ]grenier|friperie|\bfoire\b/i],
  ["Culture & rencontres", /\b(lecture|litt[ée]rature|conf[ée]rence|d[ée]bat|rencontre|philosophie|biblioth[èe]que)\b/i],
  ["Famille", /enfant|famille|conte|marionnette/i]
];
const STYLE = {
  "Soirées & danse": ["🎉","#8B1454","#C52F7A"], "Cinéma": ["🎬","#24316F","#654EA3"], "Culture & rencontres": ["📚","#074B54","#2B8C85"],
  "Spectacles": ["🎭", "#4A044E", "#A21CAF"], "Sport & jeux": ["🎲", "#064E3B", "#0F766E"],
  "Concerts": ["🎷", "#2A2A52", "#B0305A"], "Expos": ["🖼️", "#1F3FBF", "#6C5CE7"],
  "Ateliers créatifs": ["🎨", "#C2410C", "#BE185D"], "Balades": ["🚶", "#B45309", "#DC2626"],
  "Marchés": ["🧺", "#0F766E", "#15803D"], "Famille": ["🎈", "#7C2D12", "#1E3A8A"],
  "Autres": ["✨", "#374151", "#2B50E6"]
};

const txt = h => String(h ?? "").replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&")
  .replace(/&#39;|&rsquo;/g, "’").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

const normal = value => txt(value).normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
const SEUIL = 60;
const HORS_CIBLE = /\b(?:sport seniors?|clubs? seniors?|seniors? connectes?|seniors? en|pour (?:les )?seniors?|aux seniors?|bebes?|tout[- ]petits?|jeune public|(?:pour|aux) (?:les )?enfants|parents?[- /]enfants?|pour (?:les )?ados|pour (?:les )?adolescents|groupe de parole futurs parents|visite[- ]atelier [0-9]+[ /-][0-9]+ ans)\b/i;
function pertinence(r, prix, heure, gps) {
  const publicCible = normal(r.audience);
  const titre = normal(r.title);
  const sujet = normal([r.title, r.tags, r.lead_text].join(" "));
  const limites = publicCible + " " + titre + " " + normal(r.lead_text);
  if (/\b(?:reserve(?:e|s|es)? (?:aux enfants|aux scolaires|aux seniors)|enfants uniquement|public scolaire uniquement|seniors uniquement)\b/.test(limites)) return null;
  const tranche = publicCible.match(/\b(\d{1,2})\s*(?:a|[-–])\s*(\d{1,2})\s*ans\b/);
  if (tranche && (+tranche[2] < 18 || +tranche[1] > 25)) return null;
  if (/\b(?:enfants|jeune public|scolaires)\b/.test(publicCible) && !/famille|adultes|tout public|accompagn/.test(publicCible)) return null;
  const jeune = ciblesJeunes(publicCible + " " + titre);
  const raisons = [
    ["thématique", /\b(concert|festival|musique|dj|cinema|expo\w*|atelier|danse|sport|theatre|humour|jeux|friperie|brocante)\b/.test(sujet) ? 30 : 15, 30],
    ["prix", prix == null ? 10 : prix === 0 ? 20 : prix <= 10 ? 17 : prix <= 20 ? 12 : prix <= 35 ? 6 : 2, 20],
    ["social", /\b(rencontre\w*|collectif|participatif|atelier|tournoi|debat|bal)\b/.test(sujet) ? 15 : 7.5, 15],
    ["public", jeune ? 15 : /tout public|adultes/.test(publicCible) ? 12 : 7.5, 15],
    ["originalité", /\b(insolite|immersif|vernissage|nocturne|initiation|plein air|ephemere)\b/.test(sujet) ? 10 : 5, 10],
    ["horaires et accès", (heure >= "17:00" ? 5 : 2.5) + (gps || /metro|pmr|accessible/.test(normal(r.transport || r.accessibility)) ? 5 : 2.5), 10]
  ].map(([critere, points, maximum]) => ({critere, points, maximum}));
  return {score: Math.round(raisons.reduce((total, raison) => total + raison.points, 0)), raisons};
}

function coordonnees(r) {
  const point = r.lat_lon;
  const [lat, lon] = typeof point === "string" ? point.split(",") : [point?.lat, point?.lon];
  if ([lat, lon].some(v => !["number", "string"].includes(typeof v) || String(v).trim() === "")) return null;
  const a = Number(lat), b = Number(lon);
  return Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 ? {lat: a, lon: b} : null;
}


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

async function lirePage(url, fetchPage) {
  for (let tentative = 0; tentative < 3; tentative++) {
    try {
      const rep = await fetchPage(url, {signal: AbortSignal.timeout(12000)});
      if (rep.ok) return await rep.json();
      if (rep.status !== 429 && rep.status < 500) return null;
    } catch (error) {
      if (tentative === 2) throw error;
    }
    if (tentative < 2) await new Promise(resolve => setTimeout(resolve, 500 * 2 ** tentative));
  }
  throw new Error("API indisponible après trois tentatives");
}

async function recuperer(fetchPage = fetch) {
  const tous = [];
  let total;
  do {
    const offset = tous.length;
    if (offset >= 10000) throw new Error("Fenêtre de pagination dépassée");
    const params = new URLSearchParams({
      limit: "100", offset: String(offset), order_by: "date_start, id",
      where: "(date_end >= date'" + debut + "' OR (date_end IS NULL AND date_start >= date'" + debut + "')) AND date_start <= date'" + fin + "'"
    });
    const data = await lirePage(URL_API + "?" + params, fetchPage);
    if (!Number.isSafeInteger(data?.total_count) || !Array.isArray(data.results) ||
        data.results.length > 100 || data.total_count < offset + data.results.length ||
        (total !== undefined && data.total_count !== total) ||
        (!data.results.length && offset < data.total_count)) {
      throw new Error("Pagination API incohérente à la position " + offset);
    }
    total = data.total_count;
    tous.push(...data.results);
  } while (tous.length < total);
  return tous;
}

function lireSeances(occurrences) {
  const seances = {};
  if (typeof occurrences !== "string" || !occurrences.trim()) return null;
  for (const segment of occurrences.split(";")) {
    if (!segment.trim()) continue;
    const match = segment.trim().match(/^(\d{4}-\d{2}-\d{2})T([0-2]\d:[0-5]\d)(?::[0-5]\d)?(?:Z|[+-]\d{2}:\d{2})_/);
    if (!match || !Number.isFinite(Date.parse(match[1]+"T12:00Z")) || match[2]>"23:59") return null;
    const [_,jour,heure]=match;
    if (new Date(jour+"T12:00Z").toISOString().slice(0,10)!==jour) return null;
    (seances[jour] ||= []).push(heure);
  }
  for(const d of Object.keys(seances)) seances[d]=[...new Set(seances[d])].sort();
  return Object.keys(seances).length ? seances : null;
}

function convertir(r) {
  if (!r || !txt(r.title) || typeof r.date_start !== "string") return null;
  const start = Date.parse(r.date_start);
  const end = r.date_end ? Date.parse(r.date_end) : start;
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  const seancesBrutes=lireSeances(r.occurrences);
  const jours=seancesBrutes ? Object.keys(seancesBrutes).sort() : [];
  if(end<start && !jours.length) return null;
  const jDebut = jours[0] || jourParis(r.date_start);
  const jFin = jours.at(-1) || (r.date_end ? jourParis(r.date_end) : jDebut);
  if (jFin < debut || jDebut > fin) return null;
  const seances = seancesBrutes ? Object.fromEntries(Object.entries(seancesBrutes).filter(([d])=>d>=debut)) : null;
  if(seances && !Object.keys(seances).some(d=>d<=fin)) return null;
  const h = seances ? (seances[Object.keys(seances).sort()[0]][0] || "") : heureParis(r.date_start);
  const tags = Array.isArray(r.tags) ? r.tags.join(" ") : txt(r.tags);
  const categorie = (CATEGORIES.find(([, re]) => re.test(r.title)) || CATEGORIES.find(([, re]) => re.test(tags)) || CATEGORIES.find(([, re]) => re.test(txt(r.lead_text))) || ["Autres"])[0];
  const [emoji, c1, c2] = STYLE[categorie];
  const cp = txt(r.address_zipcode);
  const n = Number(cp.slice(3));
  const quartier = /^750\d\d$/.test(cp) ? n + (n === 1 ? "er" : "e") + " arr." : txt(r.address_city);
  const type = txt(r.price_type).toLowerCase();
  const detail = txt(r.price_detail);
  const nombre = detail.match(/(\d+(?:[.,]\d+)?)\s*(€|euro)/i);
  const prix = (type.includes("gratuit") && !type.includes("condition")) ? 0 : nombre ? Number(nombre[1].replace(",", ".")) : null;
  const gps = coordonnees(r);
  const evaluation = pertinence(r, prix, h === "00:00" ? "" : h, gps);
  if (!evaluation || evaluation.score < SEUIL) return null;
  if (HORS_CIBLE.test(normal(r.title))) return null;
  const affiche = typeof r.cover_url === "string" ? r.cover_url : (r.cover_url && r.cover_url.url) || "";
  return {
    id: "q" + String(r.id ?? r.title + jourParis(r.date_start)).replace(/[^a-zA-Z0-9]/g, "-"),
    titre: txt(r.title).slice(0, 150), categorie,
    date: seances ? Object.keys(seances).sort()[0] : jDebut < debut ? debut : jDebut, fin: jFin, date_origine:jDebut, ...(seances ? {seances} : {}),
    heure: h === "00:00" ? "" : h,
    lieu: txt(r.address_name) || "Lieu précisé sur la fiche",
    adresse: [r.address_street, cp, r.address_city].map(txt).filter(Boolean).join(", "),
    quartier, prix, tarif: detail.slice(0, 200), emoji, c1, c2,
    ...evaluation, ...(gps || {}),
    affiche, lien: lienOfficiel(r) || (/^https?:\/\//i.test(String(r.url ?? "")) ? String(r.url).trim() : ""), cible: "18-25",
    description: txt([r.lead_text, r.description].filter(Boolean).join(" ")).slice(0, 1500),
    source: SOURCE
  };
}

async function importer({fetchPage = fetch, destination = "evenements.json", simulation = false, decisionsPath = require("node:path").join(__dirname, "../data/decisions.json")} = {}) {
  const brut = await recuperer(fetchPage);
  const ancien = new Set();
  const unique = new Map();
  for (const r of brut) {
    if (!r || !txt(r.title) || !Number.isFinite(Date.parse(r.date_start))) continue;
    if (ciblesJeunes([r.audience, r.tags, r.title, r.lead_text, r.description].map(txt).join(" "))) {
      ancien.add("q" + String(r.id ?? r.title + jourParis(r.date_start)).replace(/[^a-zA-Z0-9]/g, "-"));
    }
    const e = convertir(r);
    if (e && !unique.has(e.id)) unique.set(e.id, e);
  }
  /* Relecture 18-25 : data/decisions.json contient {"id": true ou false}. Vide = relecture pas encore commencée. */
  let decisions = {};
  try { decisions = JSON.parse(fs.readFileSync(decisionsPath, "utf8")); } catch (error) { if (error.code !== "ENOENT") throw error; }
  if (!decisions || Array.isArray(decisions) || typeof decisions !== "object" || Object.values(decisions).some(v => typeof v !== "boolean")) throw Error("Décisions éditoriales invalides");
  if (!simulation && destination === "evenements.json") fs.writeFileSync("a-relire.json", JSON.stringify([...unique.values()].filter(e => !(e.id in decisions))
    .map(({id, titre, lieu, prix, description}) => ({id, titre, lieu, prix, description: description.slice(0, 300)})), null, 1));
  const liste = [...unique.values()].filter(e => decisions[e.id] !== false).sort((a, b) => (a.date + a.heure).localeCompare(b.date + b.heure));
  if (!liste.length) throw new Error("Aucun événement valide et pertinent sur la période");
  if (!simulation) {
    const temporaire = destination + "." + require("node:crypto").randomUUID() + ".tmp";
    try {
      fs.writeFileSync(temporaire, JSON.stringify(liste), {flag: "wx"});
      fs.renameSync(temporaire, destination);
    } finally {
      fs.rmSync(temporaire, {force: true});
    }
  }
  const nouveaux = liste.filter(e => !ancien.has(e.id));
  console.log({reçus: brut.length, ancienFiltre: ancien.size, nouveauFiltre: liste.length,
    exemplesNouveaux: nouveaux.slice(0, 8).map(({titre, score, raisons}) => ({titre, score, raisons}))});
  return liste;
}

module.exports = {lireSeances, convertir, recuperer, importer, pertinence, coordonnees};
if (require.main === module) {
  importer({simulation: process.argv.includes("--dry-run")}).catch(error => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
