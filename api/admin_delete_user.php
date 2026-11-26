<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "image_helper.php";
require_once "auth_helper.php";

requirePost();

$adminId = requireAdmin($conn);

$id = $_POST["id"] ?? "";

if (!filter_var($id, FILTER_VALIDATE_INT) || $id <= 0) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid user ID"]);
    exit;
}

$id = (int)$id;

if ($id === $adminId) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "You cannot delete your own account"]);
    exit;
}

$find = $conn->prepare("SELECT role FROM users WHERE id = ?");
$find->bind_param("i", $id);
$find->execute();
$user = $find->get_result()->fetch_assoc();
$find->close();

if (!$user) {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "User not found"]);
    exit;
}

if ($user["role"] === "admin") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Admin accounts cannot be deleted here"]);
    exit;
}

// Remove the user's uploaded images, then their blogs, then the user
$imgs = $conn->prepare("SELECT image_url FROM blogs WHERE user_id = ?");
$imgs->bind_param("i", $id);
$imgs->execute();
$res = $imgs->get_result();
while ($row = $res->fetch_assoc()) {
    deleteLocalImage($row["image_url"]);
}
$imgs->close();

$delBlogs = $conn->prepare("DELETE FROM blogs WHERE user_id = ?");
$delBlogs->bind_param("i", $id);
$delBlogs->execute();
$delBlogs->close();

$stmt = $conn->prepare("DELETE FROM users WHERE id = ?");
$stmt->bind_param("i", $id);

if ($stmt->execute() && $stmt->affected_rows > 0) {
    echo json_encode(["success" => true, "message" => "User and their blogs deleted"]);
} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to delete user"]);
}

$stmt->close();
$conn->close();

?>