<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

requirePost();

$name = trim($_POST["name"] ?? "");
$email = strtolower(trim($_POST["email"] ?? ""));
$password = $_POST["password"] ?? "";

if ($name === "" || mb_strlen($name) > 100) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Please enter your name (max 100 characters)"]);
    exit;
}

if (!filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email) > 255) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Please enter a valid email"]);
    exit;
}

if (strlen($password) < 8) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Password must be at least 8 characters"]);
    exit;
}

// Email already taken?
$check = $conn->prepare("SELECT id FROM users WHERE email = ?");
$check->bind_param("s", $email);
$check->execute();
$exists = $check->get_result()->fetch_assoc();
$check->close();

if ($exists) {
    http_response_code(409);
    echo json_encode(["success" => false, "message" => "An account with this email already exists"]);
    exit;
}

$hash = password_hash($password, PASSWORD_DEFAULT);

$stmt = $conn->prepare("INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)");
$stmt->bind_param("sss", $name, $email, $hash);

if ($stmt->execute()) {

    session_regenerate_id(true);
    $_SESSION["user_id"] = $conn->insert_id;

    echo json_encode([
        "success" => true,
        "message" => "Account created",
        "user" => ["id" => $conn->insert_id, "name" => $name, "role" => "user"]
    ]);

} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to create account"]);
}

$stmt->close();
$conn->close();

?>