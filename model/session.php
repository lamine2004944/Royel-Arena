<?php
session_start();
header("Content-Type: application/json; charset=utf-8");

if (isset($_SESSION["id_utilisateur"])) {
    echo json_encode([
        "connecte" => true,
        "prenom" => $_SESSION["prenom"],
        "nom" => $_SESSION["nom"]
    ]);
} else {
    echo json_encode(["connecte" => false]);
}