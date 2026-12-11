<?php
require "connexion_bd.php";

header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode(["succes" => false, "message" => "Méthode non autorisée."]);
    exit;
}

$nom       = trim($_POST["nom"] ?? "");
$prenom    = trim($_POST["prenom"] ?? "");
$email     = trim($_POST["email"] ?? "");
$telephone = trim($_POST["telephone"] ?? "");
$mdp       = $_POST["mot_de_passe"] ?? "";
$confirm   = $_POST["confirmation"] ?? "";

// Vérifications
if ($nom === "" || $prenom === "" || $email === "" || $telephone === "" || $mdp === "") {
    echo json_encode(["succes" => false, "message" => "Tous les champs sont obligatoires."]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    echo json_encode(["succes" => false, "message" => "Adresse e-mail invalide."]);
    exit;
}

if (strlen($mdp) < 8) {
    echo json_encode(["succes" => false, "message" => "Le mot de passe doit contenir au moins 8 caractères."]);
    exit;
}

if ($mdp !== $confirm) {
    echo json_encode(["succes" => false, "message" => "Les mots de passe ne correspondent pas."]);
    exit;
}

// L'e-mail existe déjà ?
$verif = $pdo->prepare("SELECT id_utilisateur FROM utilisateurs WHERE email = ?");
$verif->execute([$email]);
if ($verif->fetch()) {
    echo json_encode(["succes" => false, "message" => "Cet e-mail est déjà utilisé."]);
    exit;
}

// Enregistrement
$hash = password_hash($mdp, PASSWORD_DEFAULT);

$insert = $pdo->prepare(
    "INSERT INTO utilisateurs (nom, prenom, email, telephone, mot_de_passe_hash)
     VALUES (?, ?, ?, ?, ?)"
);
$insert->execute([$nom, $prenom, $email, $telephone, $hash]);

echo json_encode(["succes" => true, "message" => "Inscription réussie !"]);