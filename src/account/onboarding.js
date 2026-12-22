
const onboardingForm=$("#inscription-profil");
const enviesPossibles=["Rencontrer de nouvelles personnes","Découvrir Paris","Faire des sorties en groupe","Trouver des personnes aux mêmes intérêts","Essayer de nouvelles expériences"];
const interetsSupplementaires=["Voyages","Sport","Sport collectif","Balades","Musique live","Concerts","Cinéma","Expos","Photographie","Soirées","Jeux de société","Gastronomie","Culture","Danse","Théâtre","Mode","Technologie","Nature","Bénévolat"];
let inscriptionEtape=0, inscriptionInterets=new Set(), inscriptionEnvies=new Set(), inscriptionCompte=null, inscriptionCharge=false;
function ageDepuisDate(date) {
  if(typeof date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(date))return null;
  const d=new Date(date+"T12:00Z");
  if(Number.isNaN(d.getTime()) || d.toISOString().slice(0,10)!==date)return null;
  const now=iso(0),age=Number(now.slice(0,4))-Number(date.slice(0,4))-(now.slice(5)<date.slice(5)?1:0);
  return age>=0&&age<=120?age:null;
}
function majeurConfirme() {const age=ageDepuisDate(user?.user_metadata?.lifeexplorer?.naissance);return age!==null&&age>=18;}
function tagsInscription(zone,options,selection,filtre="") {
  zone.replaceChildren();
  for(const libelle of options.filter(x=>normaliser(x).includes(normaliser(filtre)))) {
    const bouton=textePost("button",libelle);bouton.type="button";bouton.setAttribute("aria-pressed",String(selection.has(libelle)));
    bouton.onclick=()=>{if(selection.has(libelle))selection.delete(libelle);else selection.add(libelle);bouton.setAttribute("aria-pressed",String(selection.has(libelle)));$("#inscription-interets-nombre").textContent=inscriptionInterets.size+" sélectionnés";};
    zone.append(bouton);
  }
}
function listeInteretsInscription(){return [...new Set([...interetsSupplementaires,...[...profile.elements.interets.options].map(x=>x.value),...inscriptionInterets])].sort((a,b)=>a.localeCompare(b,"fr"));}
function afficherEtapeInscription() {
  onboardingForm.querySelectorAll("[data-etape]").forEach(s=>s.hidden=Number(s.dataset.etape)!==inscriptionEtape);
  $("#inscription-progress").setAttribute("aria-valuenow",String(inscriptionEtape+1));
  $("#inscription-progress i").style.width=(inscriptionEtape+1)/6*100+"%";
  $("#inscription-etape").textContent="Étape "+(inscriptionEtape+1)+" sur 6";
  $("#inscription-retour").hidden=inscriptionEtape===0;
  $("#inscription-suivant").textContent=inscriptionEtape===5?"Enregistrer mon profil":"Continuer";
  $("#inscription-erreur").textContent="";
  if(inscriptionEtape===3){tagsInscription($("#inscription-interets"),listeInteretsInscription(),inscriptionInterets);$("#inscription-interets-nombre").textContent=inscriptionInterets.size+" sélectionnés";}
  if(inscriptionEtape===4)tagsInscription($("#inscription-envies"),enviesPossibles,inscriptionEnvies);
  if(inscriptionEtape===5){
    const c=onboardingForm.elements;
    $("#inscription-recap").replaceChildren(...[
      [c.pseudo.value,c.quartier.value].filter(Boolean).join(" · "),
      "Âge : "+ageDepuisDate(c.naissance.value)+" ans",
      [...inscriptionInterets].join(" · ")||"Centres d’intérêt à compléter",
      [...inscriptionEnvies].join(" · ")||"Envies à compléter"
    ].map(t=>textePost("p",t)));
  }
}
async function ouvrirInscription(profilExistant=null,ageDabord=false) {
  if(!user)return openAccount();
  if(inscriptionCompte!==user.id || !inscriptionCharge || dialog.querySelector('[data-mode="onboarding"]').hidden){
    inscriptionCompte=user.id;inscriptionCharge=true;onboardingForm.reset();
    const meta=user.user_metadata?.lifeexplorer||{},c=onboardingForm.elements;
    for(const nom of ["prenom","quartier","naissance","genre","statut","langues","ambiance","modeSortie"])c[nom].value=meta[nom]||"";
    c.prenom.value=meta.prenom||String(user.user_metadata?.full_name||user.user_metadata?.name||"").split(" ")[0].slice(0,40);
    c.quartier.value=meta.quartier||"Paris";
    c.pseudo.value=profilExistant?.pseudo||"";
    c.bio.value=profilExistant?.bio||"";
    c.is_public.checked=Boolean(profilExistant?.is_public);
    inscriptionInterets=new Set(String(meta.interets||"").split(",").map(x=>x.trim()).filter(Boolean));
    inscriptionEnvies=new Set(Array.isArray(meta.envies)?meta.envies.filter(x=>enviesPossibles.includes(x)):[]);
  }
  inscriptionEtape=ageDabord&&onboardingForm.elements.pseudo.value.trim().length>=2?1:0;
  mode("onboarding");show();afficherEtapeInscription();
}
async function completerProfilPourRoom(){
  const {data,error}=await client.from("social_profiles").select("pseudo,bio,is_public").eq("user_id",user.id).maybeSingle();
  if(error)throw error;
  fen.close();await ouvrirInscription(data,true);
}
$("#inscription-retour").onclick=()=>{if(inscriptionEtape>0){inscriptionEtape--;afficherEtapeInscription();}};
$("#inscription-recherche-interets").oninput=event=>tagsInscription($("#inscription-interets"),listeInteretsInscription(),inscriptionInterets,event.target.value);
function validerInscription(etape) {
  const c=onboardingForm.elements;
  if(etape===0){
    if(c.pseudo.value.trim().length<2||!c.quartier.value.trim())return "Indique un pseudo (2 caractères minimum) et ta ville.";
    const photo=c.photo.files[0];if(photo&&(!["image/jpeg","image/png","image/webp"].includes(photo.type)||photo.size>2*1024*1024))return "Choisis une photo JPEG, PNG ou WebP de 2 Mo maximum.";
  }
  if(etape===1){const age=ageDepuisDate(c.naissance.value);if(age===null)return "Indique une date de naissance valide.";if(age<18)return "LifeExplorer et ses rooms sont réservés aux personnes majeures.";}
  return "";
}
onboardingForm.addEventListener("submit",async event=>{
  event.preventDefault();if(!user||inscriptionCompte!==user.id)return;
  const erreur=validerInscription(inscriptionEtape);
  if(erreur){$("#inscription-erreur").textContent=erreur;return;}
  if(inscriptionEtape<5){inscriptionEtape++;afficherEtapeInscription();return;}
  for(const i of [0,1]){const e=validerInscription(i);if(e){inscriptionEtape=i;afficherEtapeInscription();$("#inscription-erreur").textContent=e;return;}}
  const bouton=$("#inscription-suivant");if(bouton.disabled)return;bouton.disabled=true;
  const c=onboardingForm.elements,id=user.id,photo=c.photo.files[0];
  try {
    const infos={...user.user_metadata?.lifeexplorer, ...Object.fromEntries(["prenom","quartier","naissance","genre","statut","langues","ambiance","modeSortie"].map(n=>[n,c[n].value.trim()])),age:String(ageDepuisDate(c.naissance.value)),interets:[...inscriptionInterets].join(", "),envies:[...inscriptionEnvies],onboarding:true};
    const prive=await client.auth.updateUser({data:{lifeexplorer:infos}});
    if(prive.error)throw prive.error;if(user?.id!==id)return;user=prive.data.user;
    const pub=await client.from("social_profiles").upsert({user_id:id,pseudo:c.pseudo.value.trim(),bio:c.bio.value.trim(),is_public:c.is_public.checked});
    if(pub.error)throw pub.error;
    if(user?.id!==id)return;
    let message="Ton profil est prêt.";
    if(photo){const resultat=await client.storage.from("profile-photos").upload(id+"/avatar",photo,{upsert:true,contentType:photo.type,cacheControl:"0"});if(resultat.error)message="Profil enregistré. Tu peux réessayer la photo depuis Mon profil.";}
    inscriptionCharge=false;mode("compte");await loadAccount();show(message);
  }catch(error){$("#inscription-erreur").textContent=error.message||"Impossible d’enregistrer le profil. Réessaie.";}
  finally{bouton.disabled=false;}
});
$("#profil-completer").onclick=()=>run(async()=>{
 if(!user)return;const {data,error}=await client.from("social_profiles").select("pseudo,bio,is_public").eq("user_id",user.id).maybeSingle();if(error)throw error;await ouvrirInscription(data);
});
