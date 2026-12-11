<?php
session_start();
require "connexion_bd.php";

header("Content-Type: application/json; charset=utf-8");

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    echo json_encode(["succes" => false, "message" => "Méthode non autorisée."]);
    exit;
}

$email = trim($_POST["email"] ?? "");
$mdp   = $_POST["mot_de_passe"] ?? "";

if ($email === "" || $mdp === "") {
    echo json_encode(["succes" => false, "message" => "Veuillez remplir tous les champs."]);
    exit;
}

$req = $pdo->prepare("SELECT * FROM utilisateurs WHERE email = ?");
$req->execute([$email]);
$utilisateur = $req->fetch(PDO::FETCH_ASSOC);

if (!$utilisateur || !password_verify($mdp, $utilisateur["mot_de_passe_hash"])) {
    echo json_encode(["succes" => false, "message" => "E-mail ou mot de passe incorrect."]);
    exit;
}

// Connexion réussie : on mémorise l'utilisateur dans la session
session_regenerate_id(true);
$_SESSION["id_utilisateur"] = $utilisateur["id_utilisateur"];
$_SESSION["prenom"] = $utilisateur["prenom"];
$_SESSION["nom"] = $utilisateur["nom"];

echo json_encode(["succes" => true, "message" => "Connexion réussie !"]);