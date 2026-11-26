<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "image_helper.php";
require_once "auth_helper.php";

requirePost();

$userId = requireLogin();

$id = $_POST["id"] ?? "";

if (!filter_var($id, FILTER_VALIDATE_INT) || $id <= 0) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid blog ID"]);
    exit;
}

// Find the blog and check ownership
$find = $conn->prepare("SELECT image_url, user_id FROM blogs WHERE id = ?");
$find->bind_param("i", $id);
$find->execute();
$blog = $find->get_result()->fetch_assoc();
$find->close();

if (!$blog) {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Blog not found"]);
    exit;
}

if ((int)$blog["user_id"] !== $userId && !isAdmin($conn)) {
    http_response_code(403);
    echo json_encode(["success" => false, "message" => "You can only delete your own blogs"]);
    exit;
}

$stmt = $conn->prepare("DELETE FROM blogs WHERE id = ?");
$stmt->bind_param("i", $id);

if ($stmt->execute() && $stmt->affected_rows > 0) {

    deleteLocalImage($blog["image_url"]); // don't leave the file behind

    echo json_encode(["success" => true, "message" => "Blog deleted successfully", "id" => $id]);

} else {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Failed to delete blog"]);
}

$stmt->close();
$conn->close();

?>