<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

$id = currentUserId();
$user = null;

if ($id !== null) {
    $stmt = $conn->prepare("SELECT id, name, role FROM users WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $user = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$user) { // account was removed
        $_SESSION = [];
        session_destroy();
    }
}

echo json_encode(["success" => true, "user" => $user ?: null]);

$conn->close();

?>