<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

requireAdmin($conn);

$result = $conn->query(
    "SELECT u.id, u.name, u.email, u.role, u.created_at,
            (SELECT COUNT(*) FROM blogs b WHERE b.user_id = u.id) AS blog_count
     FROM users u ORDER BY u.id"
);

$users = [];

while ($row = $result->fetch_assoc()) {
    $users[] = $row;
}

echo json_encode(["success" => true, "users" => $users, "me" => currentUserId()]);

$conn->close();

?>