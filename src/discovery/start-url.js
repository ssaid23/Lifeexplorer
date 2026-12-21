/* URL partageable : filtre de catégorie et événement. */
const paramsURL=new URLSearchParams(location.search);
if(paramsURL.has("cat")&&(["Tout",...CATEGORIES].includes(paramsURL.get("cat"))))cat=paramsURL.get("cat");
if(paramsURL.has("date")&&safeDate(paramsURL.get("date")))jourSel=paramsURL.get("date");
