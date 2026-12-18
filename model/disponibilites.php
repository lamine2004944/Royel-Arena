<?php
session_start();
require "connexion_bd.php";
date_default_timezone_set("Europe/Paris");
header("Content-Type: application/json; charset=utf-8");

if (!isset($_SESSION["id_utilisateur"])) {
    echo json_encode(["succes" => false, "message" => "Veuillez vous connecter."]);
    exit;
}

$sport = strtolower(trim($_GET["sport"] ?? ""));
$date  = $_GET["date"] ?? "";

$d = DateTime::createFromFormat("Y-m-d", $date);
if (!$d || $d->format("Y-m-d") !== $date) {
    echo json_encode(["succes" => false, "message" => "Date invalide."]);
    exit;
}

$req = $pdo->prepare("SELECT id_sport FROM sports WHERE LOWER(nom_sport) = ?");
$req->execute([$sport]);
$idSport = $req->fetchColumn();
if (!$idSport) {
    echo json_encode(["succes" => false, "message" => "Sport inconnu."]);
    exit;
}

// Terrains du sport (capacité et prix pour l'affichage)
$req = $pdo->prepare("SELECT capacite, prix FROM terrains WHERE id_sport = ? ORDER BY id_terrain");
$req->execute([$idSport]);
$terrains = $req->fetchAll(PDO::FETCH_ASSOC);
$nbTerrains = count($terrains);
if ($nbTerrains === 0) {
    echo json_encode(["succes" => false, "message" => "Aucun terrain pour ce sport."]);
    exit;
}

// Réservations actives ce jour-là pour ce sport
$req = $pdo->prepare(
    "SELECT r.heure_debut, r.heure_fin
     FROM reservations r
     JOIN terrains t ON t.id_terrain = r.id_terrain
     WHERE t.id_sport = ? AND r.date_reservation = ? AND r.annule = 0"
);
$req->execute([$idSport, $date]);
$prises = $req->fetchAll(PDO::FETCH_ASSOC);

$aujourdhui = date("Y-m-d");
$heureActuelle = (int) date("G");

$creneaux = [];
for ($h = 8; $h <= 22; $h++) {
    $debut = sprintf("%02d:00:00", $h);
    $fin   = sprintf("%02d:00:00", $h + 1);

    $occupes = 0;
    foreach ($prises as $p) {
        if ($p["heure_debut"] < $fin && $p["heure_fin"] > $debut) {
            $occupes++;
        }
    }

    $passe = ($date < $aujourdhui) || ($date === $aujourdhui && $h <= $heureActuelle);

    $creneaux[] = [
        "debut" => substr($debut, 0, 5),
        "disponible" => !$passe && $occupes < $nbTerrains,
        "terrains_libres" => max(0, $nbTerrains - $occupes)
    ];
}

echo json_encode([
    "succes" => true,
    "capacite" => (int) $terrains[0]["capacite"],
    "prix" => $terrains[0]["prix"],
    "creneaux" => $creneaux
]);