<?php
session_start();
require "connexion_bd.php";
date_default_timezone_set("Europe/Paris");
header("Content-Type: application/json; charset=utf-8");

function repondre($succes, $message, $extra = []) {
    echo json_encode(array_merge(["succes" => $succes, "message" => $message], $extra));
    exit;
}

if (!isset($_SESSION["id_utilisateur"])) repondre(false, "Veuillez vous connecter.");
if ($_SERVER["REQUEST_METHOD"] !== "POST") repondre(false, "Méthode non autorisée.");

$sport = strtolower(trim($_POST["sport"] ?? ""));
$date  = $_POST["date"] ?? "";
$debut = $_POST["heure_debut"] ?? "";

$d = DateTime::createFromFormat("Y-m-d", $date);
if (!$d || $d->format("Y-m-d") !== $date) repondre(false, "Date invalide.");

if (!preg_match("/^\d{2}:00$/", $debut)) repondre(false, "Créneau invalide.");
$h = (int) substr($debut, 0, 2);
if ($h < 8 || $h > 22) repondre(false, "Créneau invalide.");

if (strtotime("$date $debut") <= time()) repondre(false, "Ce créneau est déjà passé.");

$fin = sprintf("%02d:00:00", $h + 1);
$debut .= ":00";

try {
    $pdo->beginTransaction();

    // FOR UPDATE : deux personnes ne peuvent pas prendre le même terrain en même temps
    $req = $pdo->prepare(
        "SELECT t.id_terrain, t.nom_terrain, t.prix, t.capacite
         FROM terrains t
         JOIN sports s ON s.id_sport = t.id_sport
         WHERE LOWER(s.nom_sport) = ?
         ORDER BY t.id_terrain
         FOR UPDATE"
    );
    $req->execute([$sport]);
    $terrains = $req->fetchAll(PDO::FETCH_ASSOC);

    if (!$terrains) {
        $pdo->rollBack();
        repondre(false, "Sport inconnu.");
    }

    $verif = $pdo->prepare(
        "SELECT COUNT(*) FROM reservations
         WHERE id_terrain = ? AND date_reservation = ? AND annule = 0
           AND heure_debut < ? AND heure_fin > ?"
    );
    $choisi = null;
    foreach ($terrains as $t) {
        $verif->execute([$t["id_terrain"], $date, $fin, $debut]);
        if ((int) $verif->fetchColumn() === 0) {
            $choisi = $t;
            break;
        }
    }

    if (!$choisi) {
        $pdo->rollBack();
        repondre(false, "Ce créneau n'est plus disponible.");
    }

    $ins = $pdo->prepare(
        "INSERT INTO reservations (date_reservation, heure_debut, heure_fin, id_utilisateur, id_terrain)
         VALUES (?, ?, ?, ?, ?)"
    );
    $ins->execute([$date, $debut, $fin, $_SESSION["id_utilisateur"], $choisi["id_terrain"]]);

    $pdo->commit();
    repondre(true, "Réservation confirmée !", [
        "terrain" => $choisi["nom_terrain"],
        "prix" => $choisi["prix"],
        "capacite" => $choisi["capacite"]
    ]);
} catch (PDOException $e) {
    if ($pdo->inTransaction()) $pdo->rollBack();
    repondre(false, "Erreur serveur.");
}