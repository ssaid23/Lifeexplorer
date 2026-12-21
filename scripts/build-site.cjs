// Assemblage déterministe : conserve l’ordre et la portée des scripts existants.
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = file => fs.readFileSync(path.join(root, file), "utf8");
const manifest = JSON.parse(read("src/manifest.json"));
const check = process.argv.includes("--check");
for (const [output, sources] of Object.entries(manifest)) {
  const contenu = sources.map(read).join("");
  if (check) {
    if (read(output) !== contenu) {
      console.error(output + " diffère des sources. Lance node scripts/build-site.cjs.");
      process.exitCode = 1;
    } else console.log(output + " : identique aux sources");
  } else {
    fs.writeFileSync(path.join(root, output), contenu, "utf8");
    console.log("Généré : " + output);
  }
}
