
const cacheSeances = new WeakMap();
function datesSeances(e) { if (!cacheSeances.has(e)) { const jours=Object.keys(e.seances||{}).sort(); cacheSeances.set(e,jours.length?jours:null); } return cacheSeances.get(e); }
const enCours = (e,d) => {const jours=datesSeances(e);return jours?Object.hasOwn(e.seances,d):e.date<=d && d<=(e.fin||e.date);};
function longueDuree(e) {
  const origine=e.date_origine||e.date, fin=e.fin||e.date;
  const duree=Math.round((Date.parse(fin)-Date.parse(origine))/86400000)+1;
  if(duree<=1) return false;
  const jours=datesSeances(e);
  if(!jours) return true;
  const intervalle=Math.round((Date.parse(jours.at(-1))-Date.parse(jours[0]))/86400000)+1;
  return intervalle>=7 && jours.length/intervalle>=0.6;
}
function premierJour(e,dates,auj) {
  return dates.find(d=>enCours(e,d)) || datesSeances(e)?.find(d=>d>=auj) || (e.date<auj?auj:e.date);
}
function dateLongue(d) {return new Intl.DateTimeFormat("fr-FR",{weekday:"long",day:"numeric",month:"long",year:"numeric",timeZone:"UTC"}).format(new Date(d+"T12:00Z"));}
function joursRoom(e,auj=iso(0)) {
  const connus=datesSeances(e);
  if(connus) return connus.filter(d=>d>=auj&&d<=(e.fin||e.date));
  const jours=[];
  for(let d=e.date>auj?e.date:auj;d<=(e.fin||e.date);d=decalerJour(d,1)) jours.push(d);
  return jours;
}
