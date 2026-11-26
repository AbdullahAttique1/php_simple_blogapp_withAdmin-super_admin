<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

requirePost();

$email = strtolower(trim($_POST["email"] ?? ""));
$password = $_POST["password"] ?? "";

$stmt = $conn->prepare("SELECT id, name, role, password_hash FROM users WHERE email = ?");
$stmt->bind_param("s", $email);
$stmt->execute();
$user = $stmt->get_result()->fetch_assoc();
$stmt->close();

if (!$user || !password_verify($password, $user["password_hash"])) {
    http_response_code(401);
    echo json_encode(["success" => false, "message" => "Wrong email or password"]);
    $conn->close();
    exit;
}

session_regenerate_id(true);
$_SESSION["user_id"] = (int)$user["id"];

echo json_encode([
    "success" => true,
    "message" => "Logged in",
    "user" => ["id" => (int)$user["id"], "name" => $user["name"], "role" => $user["role"]]
]);

$conn->close();

?>