async function verifierConnexion() {
    try {
        const reponse = await fetch("../../model/session.php");
        const resultat = await reponse.json();

        if (!resultat.connecte) {
            window.location.href = "connexion.html";
            return;
        }

        // Affiche le prénom si un élément avec id="prenom-utilisateur" existe
        const zonePrenom = document.getElementById("prenom-utilisateur");
        if (zonePrenom) {
            zonePrenom.textContent = resultat.prenom;
        }
    } catch (erreur) {
        window.location.href = "connexion.html";
    }
}

async function deconnexion() {
    await fetch("../../model/deconnexion.php");
    window.location.href = "connexion.html";
}

verifierConnexion();