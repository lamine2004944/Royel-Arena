const form = document.getElementById("form-inscription");
const message = document.getElementById("message");

form.addEventListener("submit", async function (e) {
    e.preventDefault(); // empêche le rechargement de la page

    const donnees = new FormData(form);

    try {
        const reponse = await fetch("../../model/inscription.php", {
            method: "POST",
            body: donnees
        });
        const resultat = await reponse.json();

        message.textContent = resultat.message;

        if (resultat.succes) {
            setTimeout(function () {
                window.location.href = "connexion.html";
            }, 1500);
        }
    } catch (erreur) {
        message.textContent = "Erreur de communication avec le serveur.";
    }
});