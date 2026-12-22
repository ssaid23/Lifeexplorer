
/* Comptage des séances connues et des activités de longue durée, sans gonfler les temps forts. */
function rPouls(base,dates,auj) {
  const debut=dates.length===1 && (dates[0]<auj || dates[0]>decalerJour(auj,6)) ? dates[0] : auj;
  const jours=Array.from({length:7},(_,i)=>decalerJour(debut,i));
  const compte=jours.map(d=>{const items=base.filter(e=>enCours(e,d));return {ponctuelles:items.filter(e=>!longueDuree(e)).length,longues:items.filter(longueDuree).length};});
  const max=Math.max(1,...compte.map(c=>c.ponctuelles));
  const graphe=$("#pouls");
  graphe.innerHTML=jours.map((d,i)=>{
    const c=compte[i], actif=dates.includes(d);
    return `<button type="button" data-jour="${d}" aria-pressed="${actif}" aria-label="${esc(dateLongue(d))}, ${c.ponctuelles} séances et sorties ponctuelles, ${c.longues} activités de longue durée"><span>${d===auj?"Aujourd’hui":court(d).split(" ")[0]}</span><strong>${Number(d.slice(-2))}</strong><span class="jour-barre" aria-hidden="true"><i style="width:${c.ponctuelles/max*100}%"></i></span><b>${c.ponctuelles} <small>séances</small></b><small>+ ${c.longues} longue durée</small></button>`;
  }).join("");
  $("#mesure").textContent="Séances annoncées et activités sur une période";
  graphe.querySelectorAll("button").forEach((b,i)=>b.onclick=()=>{
    rapide="";jourSel=dates.length===1&&dates[0]===jours[i]?"":jours[i];
    rFiltres();rListe();graphe.querySelectorAll("button")[i]?.focus({preventScroll:true});
  });
}
