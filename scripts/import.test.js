const {test} = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {convertir, importer, recuperer} = require("./import");

const date_start = new Date(Date.now() + 86400000).toISOString();
const event = {id: "abc-42", title: "Festival de musique", audience: "Tout public", price_type: "gratuit", date_start, lat_lon: {lat: 48.85, lon: 2.35}};
const page = (results, total_count = results.length) => ({ok: true, json: async () => ({results, total_count})});

test("ouvre le catalogue au tout public et conserve le contrat", () => {
  const e = convertir(event);
  assert.equal(e.id, "qabc-42");
  assert.equal(e.prix, 0);
  assert.equal(e.lat, 48.85);
  assert.equal(e.raisons.length, 6);
  assert.equal(e.raisons.reduce((sum, r) => sum + r.maximum, 0), 100);
  assert.ok(e.score >= 57);
  assert.equal(convertir({...event, lat_lon: "91,2"}).lat, undefined);
});

test("rejette public incompatible et dates invalides", () => {
  for (const audience of ["Enfants", "6 à 12 ans", "60 à 80 ans"]) {
    assert.equal(convertir({...event, audience}), null);
  }
  assert.equal(convertir({...event, date_end: "invalide"}), null);
  assert.equal(convertir({...event, date_end: "2000-01-01"}), null);
});

test("avance selon les lignes reçues et réessaie après un 429", async () => {
  const offsets = [];
  const records = await recuperer(async url => {
    const offset = new URL(url).searchParams.get("offset");
    offsets.push(offset);
    if (offsets.length === 1) return {ok: false, status: 429};
    return page([event], 2);
  });
  assert.equal(records.length, 2);
  assert.deepEqual(offsets, ["0", "0", "1"]);
});

test("compare et déduplique, puis préserve le fichier en cas de page manquante", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "lifeexplorer-"));
  const destination = path.join(dir, "evenements.json");
  try {
    const etudiant = {...event, id: "campus", audience: "Étudiants", title: "Atelier de danse"};
    const events = await importer({destination, fetchPage: async () => page([event, event, etudiant])});
    assert.deepEqual(events.map(e => e.id), ["qabc-42", "qcampus"]);
    const contenu = fs.readFileSync(destination, "utf8");
    await assert.rejects(importer({destination, fetchPage: async () => page([], 2)}), /Pagination/);
    await assert.rejects(importer({destination, fetchPage: async () => page([])}), /Aucun/);
    assert.equal(fs.readFileSync(destination, "utf8"), contenu);
  } finally {
    fs.rmSync(destination, {force: true});
    fs.rmdirSync(dir);
  }
});
