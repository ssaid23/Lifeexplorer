document.addEventListener("click",e=>{
 const b=e.target.closest("[data-act]");if(!b)return;const {act,id}=b.dataset;
 if(act==="share")partager(ev(id));
 else if(act==="map" || act==="list")ouvrirCarte(act==="map");
 else if(act==="ce-soir"){rapide="auj";jourSel="";rFiltres();rListe();window.scrollTo({top:$("#jours").offsetTop-80,behavior:"smooth"});}

});
try {document.body.classList.toggle("dark",localStorage.getItem("lifeexplorer-theme")!=="light");} catch {document.body.classList.add("dark");}
$("#liste").innerHTML='<div class="grille"><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div><div class="squelette"></div></div>';
