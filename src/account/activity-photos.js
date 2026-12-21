async function afficherPhotosSortie(li,visit,editable) {
  const id = editable ? user?.id : visit.user_id;
  if (!id) return;
  const {data,error} = await client.from("visit_photos").select("id").eq("user_id",id).eq("event_id",visit.event_id);
  if (error || !li.isConnected) return;
  const galerie = document.createElement("div");
  galerie.className = "publication-photos";
  const bucket = client.storage.from("profile-photos");
  for (const photo of data) {
    const chemin = id + "/visits/" + photo.id;
    const figure = document.createElement("figure");
    const image = new Image();
    image.alt = "Photo de la sortie";
    image.loading = "lazy";
    figure.append(image);
    galerie.append(figure);
    bucket.createSignedUrl(chemin,120).then(({data}) => {if (data && image.isConnected) image.src=data.signedUrl;});
    if (editable) figure.append(boutonAmi("Retirer",async () => {
      const {error} = await client.from("visit_photos").delete().eq("user_id",id).eq("event_id",visit.event_id).eq("id",photo.id);
      if (error) throw error;
      await bucket.remove([chemin]);
      await loadAccount();
    }));
  }
  li.append(galerie);
}
function ouvrirPhotoSortie(visit) {
  const form = document.createElement("form");
  const champ = document.createElement("input");
  champ.type="file"; champ.accept="image/jpeg,image/png,image/webp"; champ.required=true;
  const bouton = textePost("button","Ajouter la photo");
  bouton.className="btn";
  form.append(champ,bouton);
  form.addEventListener("submit",event => {
    event.preventDefault();
    run(async () => {
      const photo=champ.files[0];
      if (!user || !photo || bouton.disabled) return;
      if (!["image/jpeg","image/png","image/webp"].includes(photo.type) || photo.size>2097152) {
        show("Choisis une image JPEG, PNG ou WebP de 2 Mo maximum.");
        return;
      }
      const id=user.id, photoId=crypto.randomUUID(), chemin=id+"/visits/"+photoId;
      const bucket=client.storage.from("profile-photos");
      bouton.disabled=true;
      try {
        const {error}=await bucket.upload(chemin,photo,{contentType:photo.type});
        if (error) throw error;
        const resultat=await client.from("visit_photos").insert({user_id:id,event_id:visit.event_id,id:photoId});
        if (resultat.error) {await bucket.remove([chemin]);throw resultat.error;}
        panneauProfil.close();
        await loadAccount();
        show("Photo ajoutée à ta sortie.");
      } finally {bouton.disabled=false;}
    });
  });
  ouvrirPanneauProfil("Ajouter une photo à " + visit.title,form);
}

