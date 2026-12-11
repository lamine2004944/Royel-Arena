const form = document.getElementById("form-connexion");
const message = document.getElementById("message");
const erreurEmail = document.getElementById("erreur-email");
const erreurMdp = document.getElementById("erreur-mdp");
const champMdp = document.getElementById("mdp");
const boutonVoir = document.getElementById("voir-mdp");

// Bouton 👁 : afficher / masquer le mot de passe
boutonVoir.addEventListener("click", function () {
    champMdp.type = champMdp.type === "password" ? "text" : "password";
});

form.addEventListener("submit", async function (e) {
    e.preventDefault();

    message.textContent = "";
    erreurEmail.textContent = "";
    erreurMdp.textContent = "";

    const email = document.getElementById("email").value.trim();
    const mdp = champMdp.value;

    // Vérifications simples côté navigateur
    let valide = true;
    if (email === "") {
        erreurEmail.textContent = "Veuillez saisir votre e-mail.";
        valide = false;
    }
    if (mdp === "") {
        erreurMdp.textContent = "Veuillez saisir votre mot de passe.";
        valide = false;
    }
    if (!valide) return;

    try {
        const reponse = await fetch("../../model/connexion.php", {
            method: "POST",
            body: new FormData(form)
        });
        const resultat = await reponse.json();

        message.textContent = resultat.message;

        if (resultat.succes) {
            window.location.href = "principale.html";
        }
    } catch (erreur) {
        message.textContent = "Erreur de communication avec le serveur.";
    }
});