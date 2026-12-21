document.querySelector("#profil-supprimer").addEventListener("click", () => {
  const form = document.createElement("form");
  form.innerHTML = '<p>Cette action supprime définitivement ton compte et ses données. Veux-tu continuer ?</p><label>Motif (facultatif)<select name="raison"><option value="">Ne pas répondre</option><option value="unused">Je n’utilise plus le site</option><option value="privacy">Confidentialité</option><option value="technical">Problème technique</option><option value="other">Autre</option></select></label><label>Écris SUPPRIMER pour confirmer<input name="confirmation" required autocomplete="off" pattern="SUPPRIMER"></label><button class="btn">Supprimer définitivement</button>';
  form.addEventListener("submit",event => {
    event.preventDefault();
    run(async () => {
      const bouton = form.querySelector("button");
      if (bouton.disabled) return;
      bouton.disabled = true;
      try {
        const {error} = await client.functions.invoke("delete-account",{body:{reason:form.elements.raison.value,confirmation:form.elements.confirmation.value}});
        if (error) throw Error("La suppression a échoué. Vérifie que la fonction de suppression Supabase est déployée.");
        await client.auth.signOut({scope:"local"});
        location.replace(location.pathname);
      } finally { bouton.disabled = false; }
    });
  });
  ouvrirPanneauProfil("Supprimer mon compte",form);
});

