<?php

if (session_status() === PHP_SESSION_NONE) {
    session_set_cookie_params([
        "path"     => "/",
        "httponly" => true,
        "samesite" => "Lax"
    ]);
    session_start();
}

function currentUserId(): ?int
{
    return isset($_SESSION["user_id"]) ? (int)$_SESSION["user_id"] : null;
}

// Stops the request with a 401 JSON response if nobody is logged in.
function requireLogin(): int
{
    $id = currentUserId();

    if ($id === null) {
        http_response_code(401);
        echo json_encode(["success" => false, "message" => "Please log in first"]);
        exit;
    }

    return $id;
}

function isAdmin(mysqli $conn): bool
{
    $id = currentUserId();
    if ($id === null) return false;

    $stmt = $conn->prepare("SELECT role FROM users WHERE id = ?");
    $stmt->bind_param("i", $id);
    $stmt->execute();
    $row = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    return ($row["role"] ?? "") === "admin";
}

// Stops the request with 401/403 unless the user is the super admin.
function requireAdmin(mysqli $conn): int
{
    $id = requireLogin();

    if (!isAdmin($conn)) {
        http_response_code(403);
        echo json_encode(["success" => false, "message" => "Admins only"]);
        exit;
    }

    return $id;
}

function requirePost(): void
{
    if ($_SERVER["REQUEST_METHOD"] !== "POST") {
        http_response_code(405);
        echo json_encode(["success" => false, "message" => "Method not allowed"]);
        exit;
    }
}

?>