<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "auth_helper.php";

requirePost();
requireAdmin($conn);

// "order" = JSON array of blog ids, first = shown first on the home page
$ids = json_decode($_POST["order"] ?? "[]", true);

if (!is_array($ids) || count($ids) === 0) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid order"]);
    exit;
}

$total = count($ids);
$pos = 0;
$bid = 0;

$stmt = $conn->prepare("UPDATE blogs SET sort_order = ? WHERE id = ?");
$stmt->bind_param("ii", $pos, $bid);

$conn->begin_transaction();

foreach (array_values($ids) as $i => $value) {
    $bid = (int)$value;
    $pos = $total - $i;
    $stmt->execute();
}

$conn->commit();

echo json_encode(["success" => true, "message" => "Order saved"]);

$stmt->close();
$conn->close();

?>