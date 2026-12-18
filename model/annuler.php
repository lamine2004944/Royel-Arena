<?php
session_start();
require "connexion_bd.php";
date_default_timezone_set("Europe/Paris");
header("Content-Type: application/json; charset=utf-8");

function repondre($succes, $message) {
    echo json_encode(["succes" => $succes, "message" => $message]);
    exit;
}

if (!isset($_SESSION["id_utilisateur"])) repondre(false, "Veuillez vous connecter.");
if ($_SERVER["REQUEST_METHOD"] !== "POST") repondre(false, "Méthode non autorisée.");

$id = (int) ($_POST["id_reservation"] ?? 0);

// On ne retrouve que les réservations de l'utilisateur connecté
$req = $pdo->prepare(
    "SELECT date_reservation, heure_debut, annule
     FROM reservations WHERE id_reservation = ? AND id_utilisateur = ?"
);
$req->execute([$id, $_SESSION["id_utilisateur"]]);
$r = $req->fetch(PDO::FETCH_ASSOC);

if (!$r) repondre(false, "Réservation introuvable.");
if ((int) $r["annule"] === 1) repondre(false, "Déjà annulée.");

$debutTs = strtotime($r["date_reservation"] . " " . $r["heure_debut"]);
if ($debutTs - time() < 24 * 3600) {
    repondre(false, "Annulation impossible : moins de 24h avant le créneau.");
}

$maj = $pdo->prepare("UPDATE reservations SET annule = 1 WHERE id_reservation = ? AND id_utilisateur = ?");
$maj->execute([$id, $_SESSION["id_utilisateur"]]);

repondre(true, "Réservation annulée.");