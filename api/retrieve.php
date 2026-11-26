<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

// Anyone can read blogs; $userId is null for visitors who are not logged in
$userId = currentUserId();
$admin = isAdmin($conn);

$id = filter_input(INPUT_GET, "id", FILTER_VALIDATE_INT);

$sql = "SELECT b.*, u.name AS author
        FROM blogs b
        LEFT JOIN users u ON u.id = b.user_id";

if ($id) {
    $stmt = $conn->prepare($sql . " WHERE b.id = ?");
    $stmt->bind_param("i", $id);
} else {
    // Admin ranking first (higher sort_order = higher up), then newest
    $stmt = $conn->prepare($sql . " ORDER BY b.sort_order DESC, b.id DESC");
}

$stmt->execute();
$result = $stmt->get_result();

$blogs = [];

while ($row = $result->fetch_assoc()) {
    $isOwner = $userId !== null && $row["user_id"] !== null && (int)$row["user_id"] === $userId;
    $row["can_manage"] = $admin || $isOwner;
    unset($row["user_id"]);
    $blogs[] = $row;
}

echo json_encode(["success" => true, "blogs" => $blogs]);

$stmt->close();
$conn->close();

?>