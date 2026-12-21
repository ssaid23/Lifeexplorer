/* Nombres issus des dates du catalogue. Les autres filtres restent appliqués. */
function rPouls(base,dates,auj) {
  const jours=Array.from({length:7},(_,i)=>decalerJour(auj,i));
  const nombres=jours.map(d=>base.filter(e=>enCours(e,d)).length);
  const max=Math.max(1,...nombres);
  const pts=nombres.map((n,i)=>[50+100*i,58-50*Math.sqrt(n/max)]);
  let chemin="M0 "+pts[0][1]+" H50";
  for(let i=1;i<pts.length;i++) {
    const [x,y]=pts[i], milieu=x-50;
    chemin+=" C"+milieu+" "+pts[i-1][1]+" "+milieu+" "+y+" "+x+" "+y;
  }
  chemin+=" H700";
  const graphe=$("#pouls");
  graphe.innerHTML=`<svg viewBox="0 0 700 68" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="lueur" x1="0" x2="0" y1="0" y2="1"><stop stop-color="currentColor" stop-opacity=".53"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
    <path d="${chemin} V68 H0 Z" fill="url(#lueur)"/>
    <path d="${chemin}" fill="none" stroke="currentColor" stroke-width="2" vector-effect="non-scaling-stroke"/>
    </svg>` + jours.map((d,i)=>{
      const actif=dates.includes(d), pic=!dates.length && nombres[i]===max && nombres.indexOf(max)===i;
      const label=nombres[i]+" sortie"+(nombres[i]===1?"":"s")+" · "+jour(d);
      return `<button data-jour="${d}" class="${pic?"pic":""}" style="--niveau:${pts[i][1]}px" aria-pressed="${actif}" aria-label="${label}" title="${label}">
        <i></i><span>${court(d).split(" ")[0].replace(".","")} ${Number(d.slice(-2))}<small> · ${nombres[i]}</small></span></button>`;
    }).join("");
  const message = i => nombres[i]+" sortie"+(nombres[i]===1?"":"s")+" · "+court(jours[i]);
  const index = dates.length===1 ? jours.indexOf(dates[0]) : -1;
  const defaut = () => $("#mesure").textContent=index<0?"Sorties disponibles":message(index);
  defaut();
  graphe.querySelectorAll("button").forEach((b,i)=>{
    b.onpointerenter=b.onfocus=()=>$("#mesure").textContent=message(i);
    b.onpointerleave=b.onblur=defaut;
    b.onclick=()=>{
      rapide=""; jourSel=index===i?"":jours[i];
      rFiltres(); rListe();
      graphe.querySelectorAll("button")[i].focus({preventScroll:true});
    };
  });
}
