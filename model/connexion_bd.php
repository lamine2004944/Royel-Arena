<?php
try {
    $pdo = new PDO(
        "mysql:host=127.0.0.1;dbname=royal_arena;charset=utf8mb4",
        "root",
        "",
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]
    );
} catch (PDOException $e) {
    die("Erreur de connexion : " . $e->getMessage());
}