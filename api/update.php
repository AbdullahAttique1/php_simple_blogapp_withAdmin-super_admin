<?php

header("Content-Type: application/json");

require_once "db.php";
require_once "image_helper.php";
require_once "auth_helper.php";

// 1. Check request method
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    echo json_encode(["success" => false, "message" => "Method not allowed"]);
    exit;
}

$userId = requireLogin();

rejectIfPostTooLarge();

// 2. Get data from frontend
$id = $_POST["id"] ?? "";
$title = trim($_POST["title"] ?? "");
$description = trim($_POST["description"] ?? "");
$image_url = trim($_POST["image_url"] ?? "");

// 3. Validate ID
if (!filter_var($id, FILTER_VALIDATE_INT) || $id <= 0) {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Invalid blog ID"]);
    exit;
}

// 4. Validate text fields
if ($title === "" || $description === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Title and description are required"]);
    exit;
}

// 5. Get the existing blog (we need its current image)
$checkStmt = $conn->prepare("SELECT image_url, user_id FROM blogs WHERE id = ?");
$checkStmt->bind_param("i", $id);
$checkStmt->execute();
$existing = $checkStmt->get_result()->fetch_assoc();
$checkStmt->close();

if (!$existing) {
    http_response_code(404);
    echo json_encode(["success" => false, "message" => "Blog not found"]);
    $conn->close();
    exit;
}

// Only the owner or the super admin may edit
if ((int)$existing["user_id"] !== $userId && !isAdmin($conn)) {
    http_response_code(403);
    echo json_encode(["success" => false, "message" => "You can only edit your own blogs"]);
    $conn->close();
    exit;
}

$oldImage = $existing["image_url"] ?? "";

// 6. Work out the new image
$image = $oldImage; // default: keep what's there

if (hasUploadedFile()) {

    [$image, $error] = saveUploadedImage($_FILES["image"]);

    if ($error !== null) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => $error]);
        $conn->close();
        exit;
    }

} elseif ($image_url !== "") {

    if (!isValidUnsplashUrl($image_url)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Please use a valid Unsplash image URL (images.unsplash.com)"
        ]);
        $conn->close();
        exit;
    }

    $image = $image_url;
}

if ($image === "" || $image === null) {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please upload an image or paste an Unsplash URL"
    ]);
    $conn->close();
    exit;
}

// 7. Update
$sql = "UPDATE blogs SET title = ?, description = ?, image_url = ? WHERE id = ?";
$stmt = $conn->prepare($sql);
$stmt->bind_param("sssi", $title, $description, $image, $id);

if ($stmt->execute()) {

    // Remove the old local file if it was replaced
    if ($image !== $oldImage) {
        deleteLocalImage($oldImage);
    }

    echo json_encode([
        "success" => true,
        "message" => "Blog updated successfully",
        "id" => $id
    ]);

} else {

    if ($image !== $oldImage) {
        deleteLocalImage($image); // roll back the new upload
    }

    http_response_code(500);

    echo json_encode(["success" => false, "message" => "Failed to update blog"]);

}

$stmt->close();
$conn->close();

?>