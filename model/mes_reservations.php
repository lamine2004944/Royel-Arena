<?php
session_start();
require "connexion_bd.php";
date_default_timezone_set("Europe/Paris");
header("Content-Type: application/json; charset=utf-8");

if (!isset($_SESSION["id_utilisateur"])) {
    echo json_encode(["succes" => false, "message" => "Veuillez vous connecter."]);
    exit;
}

$req = $pdo->prepare(
    "SELECT r.id_reservation, r.date_reservation, r.heure_debut, r.heure_fin, r.annule,
            t.nom_terrain, t.capacite, t.prix, s.nom_sport
     FROM reservations r
     JOIN terrains t ON t.id_terrain = r.id_terrain
     JOIN sports s ON s.id_sport = t.id_sport
     WHERE r.id_utilisateur = ?
     ORDER BY r.date_reservation DESC, r.heure_debut DESC"
);
$req->execute([$_SESSION["id_utilisateur"]]);
$lignes = $req->fetchAll(PDO::FETCH_ASSOC);

$maintenant = time();
$reservations = [];
$prochaines = 0;
$jouees = 0;
$parSport = [];

foreach ($lignes as $l) {
    $debutTs = strtotime($l["date_reservation"] . " " . $l["heure_debut"]);
    $finTs   = strtotime($l["date_reservation"] . " " . $l["heure_fin"]);

    if ((int) $l["annule"] === 1) {
        $statut = "cancelled";
    } elseif ($finTs < $maintenant) {
        $statut = "past";
        $jouees++;
        $parSport[$l["nom_sport"]] = ($parSport[$l["nom_sport"]] ?? 0) + 1;
    } else {
        $statut = "upcoming";
        $prochaines++;
        $parSport[$l["nom_sport"]] = ($parSport[$l["nom_sport"]] ?? 0) + 1;
    }

    $reservations[] = [
        "id" => (int) $l["id_reservation"],
        "sport" => $l["nom_sport"],
        "terrain" => $l["nom_terrain"],
        "capacite" => (int) $l["capacite"],
        "prix" => $l["prix"],
        "date" => $l["date_reservation"],
        "debut" => substr($l["heure_debut"], 0, 5),
        "fin" => substr($l["heure_fin"], 0, 5),
        "statut" => $statut,
        "annulable" => $statut === "upcoming" && ($debutTs - $maintenant) >= 24 * 3600
    ];
}

arsort($parSport);
$favori = $parSport ? array_key_first($parSport) : null;

echo json_encode([
    "succes" => true,
    "reservations" => $reservations,
    "stats" => ["prochaines" => $prochaines, "jouees" => $jouees, "favori" => $favori]
]);