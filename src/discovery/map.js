const adressesCarte = new Map();
let generationCarte = 0;
function geocoderAdresse(adresse) {
  const cle = adresse.trim().toLowerCase();
  if (!adressesCarte.has(cle)) {
    const recherche = new URL("https://data.geopf.fr/geocodage/search");
    recherche.search = new URLSearchParams({q: adresse, index: "address", limit: "1"});
    const demande = fetch(recherche, {signal: AbortSignal.timeout(7000)})
      .then(rep => { if (!rep.ok) throw Error("Géocodage indisponible"); return rep.json(); })
      .then(data => {
        const resultat = data.features?.[0];
        const p = resultat?.properties;
        const code = adresse.match(/\b\d{5}\b/)?.[0];
        const numero = adresse.match(/^\s*(\d+)/)?.[1];
        if (p?.type !== "housenumber" || p.score < 0.75 || !numero ||
            String(p.housenumber).match(/^\d+/)?.[0] !== numero || (code && p.postcode !== code)) return null;
        const [lon, lat] = resultat.geometry?.coordinates || [];
        return Number.isFinite(lat) && Number.isFinite(lon) ? {lat, lon} : null;
      }).catch(() => { adressesCarte.delete(cle); return null; });
    adressesCarte.set(cle, demande);
  }
  return adressesCarte.get(cle);
}
function aDesCoordonnees(e) {
  if (e.lat == null || e.lon == null || e.lat === "" || e.lon === "") return false;
  const lat = Number(e.lat), lon = Number(e.lon);
  return Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;
}
async function chargerCarte(sorties) {
  const generation = ++generationCarte;
  const placees = sorties.filter(aDesCoordonnees);
  const adresses = sorties.filter(e => !aDesCoordonnees(e) && /^\s*\d+\s*[^,]+/i.test(e.adresse || ""));
  tracerSorties(placees);
  if (!adresses.length) return;
  $("#etat-carte").textContent = "Recherche des adresses restantes…";
  let suivant = 0;
  await Promise.all(Array.from({length: Math.min(4, adresses.length)}, async () => {
    while (carteActive && generation === generationCarte && suivant < adresses.length) {
      const e = adresses[suivant++];
      const point = await geocoderAdresse(e.adresse);
      if (point) placees.push({...e, ...point});
    }
  }));
  if (carteActive && generation === generationCarte) tracerSorties(placees);
}
let dernieresPositions=[];
function tracerSorties(sorties) {
  dernieresPositions=sorties;
  marqueurs.clearLayers();
  const lieux = new Map();
  for (const e of sorties) {
    if (e.lat == null || e.lon == null || e.lat === "" || e.lon === "") continue;
    const lat = Number(e.lat), lon = Number(e.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 90 || Math.abs(lon) > 180) continue;
    const cle = lat + "," + lon;
    if (!lieux.has(cle)) lieux.set(cle, {lat, lon, sorties: []});
    lieux.get(cle).sorties.push(e);
  }
  // Les lieux identiques restent empilés, les voisins se séparent au zoom.
  const groupes = [];
  const zoom = mapInstance.getZoom();
  for (const lieu of lieux.values()) {
    const point = mapInstance.project([lieu.lat,lieu.lon],zoom);
    let voisin = groupes.find(g => Math.abs(g.point.x-point.x)<55 && Math.abs(g.point.y-point.y)<61);
    if (!voisin) {
      voisin={point,lieux:[],sorties:[]};
      groupes.push(voisin);
    }
    voisin.lieux.push(lieu);
    voisin.sorties.push(...lieu.sorties);
  }
  for (const groupe of groupes) {
    const {lat,lon}=groupe.lieux[0];
    const {sorties}=groupe;
    const voisins=groupe.lieux.length>1;
    if (voisins && zoom<mapInstance.getMaxZoom()) {
      const centre=L.latLngBounds(groupe.lieux.map(l=>[l.lat,l.lon])).getCenter();
      const nom=sorties.length+" sorties à proximité, zoomer";
      const bouton=L.marker(centre,{title:nom,icon:L.divIcon({
        className:"repere-sortie",html:'<span class="groupe-proche">'+sorties.length+'</span>',iconSize:[40,40],iconAnchor:[20,20]
      })}).addTo(marqueurs);
      bouton.getElement()?.setAttribute("aria-label",nom);
      bouton.on("click",()=>mapInstance.setView(centre,Math.min(mapInstance.getMaxZoom(),zoom+2)));
      continue;
    }

    const texte = sorties.length === 1 ? sorties[0].titre : sorties.length + " sorties";
    const e = sorties[0];
    const vignette = /^https:\/\//i.test(e.affiche || "") ? `<img src="${esc(e.affiche)}" alt="" referrerpolicy="no-referrer">` : "";
    const marker = L.marker([lat, lon], {
      title: texte,
      icon: L.divIcon({className:sorties.length > 1 ? "repere-sortie repere-sortie-groupe" : "repere-sortie", html:`<span class="repere-vignette" aria-hidden="true"><b>${esc(e.emoji || "📍")}</b>${vignette}${sorties.length > 1 ? `<small>${sorties.length}</small>` : ""}</span>`, iconSize:[46,54], iconAnchor:[23,54]})
    }).addTo(marqueurs);
    marker.getElement()?.setAttribute("aria-label", texte);
    if (sorties.length === 1) {
      marker.on("click", () => ouvrirEv(sorties[0].id));
      continue;
    }
    const liste = document.createElement("div");
    liste.className = "sorties-carte";
    const entete = document.createElement("header");
    const titre = document.createElement("strong");
    titre.textContent = texte;
    const adresse = document.createElement("p");
    adresse.textContent = voisins?"À proximité":sorties[0].lieu || sorties[0].adresse || "Au même endroit";
    entete.append(titre, adresse);
    const cartes = document.createElement("div");
    cartes.className = "sorties-carte-liste";
    for (const e of sorties) {
      const bouton = document.createElement("button");
      bouton.type = "button";
      bouton.className = "bouton-sortie-carte";
      const visuel = document.createElement("span");
      visuel.className = "sortie-carte-photo";
      visuel.textContent = e.emoji || "📍";
      visuel.setAttribute("aria-hidden", "true");
      if (/^https:\/\//i.test(e.affiche || "")) {
        const photo = document.createElement("img");
        photo.src = e.affiche;
        photo.alt = "";
        photo.referrerPolicy = "no-referrer";
        photo.addEventListener("error", () => photo.remove(), {once: true});
        visuel.append(photo);
      }
      const texteSortie = document.createElement("span");
      const nom = document.createElement("strong");
      nom.textContent = e.titre;
      const infos = document.createElement("small");
      infos.textContent = [voisins ? e.lieu : "",court(e.date), e.heure, prix(e.prix)].filter(Boolean).join(" · ");
      texteSortie.append(nom, infos);
      bouton.append(visuel, texteSortie);
      bouton.addEventListener("click", () => { marker.closePopup(); ouvrirEv(e.id); });
      cartes.append(bouton);
    }
    liste.append(entete, cartes);
    marker.bindPopup(liste, {className:"popup-sorties", minWidth:200, maxWidth:290});
  }
  $("#etat-carte").textContent = lieux.size ? sorties.length+" sortie"+(sorties.length===1?"":"s")+" sur la carte · Clique sur un nombre pour zoomer ou sur une photo pour voir la fiche." : "Aucune sortie de cette sélection ne dispose de coordonnées.";
}
function ouvrirCarte(afficher) {
  if (afficher===carteActive) return;
  if (!window.L) { toast("Carte indisponible. Vérifie ta connexion internet."); return; }
  carteActive = !carteActive;
  const el = $("#carteMap");
  el.hidden = !carteActive;
  $("#etat-carte").hidden = !carteActive;
  $("#bouton-carte").setAttribute("aria-pressed", String(carteActive));
  $('[data-act="list"]').setAttribute("aria-pressed", String(!carteActive));
  if (carteActive && !mapInstance) {
    mapInstance = L.map(el).setView([48.8566, 2.3522], 12);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {attribution:"© OpenStreetMap"}).addTo(mapInstance);
    marqueurs = L.layerGroup().addTo(mapInstance);
    mapInstance.on("zoomend",()=>{if(carteActive)tracerSorties(dernieresPositions);});
  }
  rListe();
  if (carteActive) requestAnimationFrame(() => {mapInstance.invalidateSize(); if(dernieresPositions.length && dernieresPositions.length<12)mapInstance.fitBounds(dernieresPositions.map(e=>[e.lat,e.lon]),{maxZoom:13,padding:[50,60],animate:false});});
}
