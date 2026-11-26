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

$userId = requireLogin(); // must be logged in to add a blog

rejectIfPostTooLarge();

// 2. Get data
$title = trim($_POST["title"] ?? "");
$description = trim($_POST["description"] ?? "");
$image_url = trim($_POST["image_url"] ?? "");

// 3. Validate text fields
if ($title === "" || $description === "") {
    http_response_code(400);
    echo json_encode(["success" => false, "message" => "Title and description are required"]);
    exit;
}

// 4. Work out the image: uploaded file wins, otherwise Unsplash URL
$image = "";

if (hasUploadedFile()) {

    [$image, $error] = saveUploadedImage($_FILES["image"]);

    if ($error !== null) {
        http_response_code(400);
        echo json_encode(["success" => false, "message" => $error]);
        exit;
    }

} elseif ($image_url !== "") {

    if (!isValidUnsplashUrl($image_url)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Please use a valid Unsplash image URL (images.unsplash.com)"
        ]);
        exit;
    }

    $image = $image_url;

} else {
    http_response_code(400);
    echo json_encode([
        "success" => false,
        "message" => "Please upload an image or paste an Unsplash URL"
    ]);
    exit;
}

// 5. Insert (new blogs start at the top of the ranking)
$sortOrder = (int)$conn->query("SELECT COALESCE(MAX(sort_order), 0) + 1 AS n FROM blogs")->fetch_assoc()["n"];

$sql = "INSERT INTO blogs (title, description, image_url, user_id, sort_order) VALUES (?, ?, ?, ?, ?)";
$stmt = $conn->prepare($sql);
$stmt->bind_param("sssii", $title, $description, $image, $userId, $sortOrder);

if ($stmt->execute()) {

    echo json_encode([
        "success" => true,
        "message" => "Blog added successfully",
        "id" => $conn->insert_id
    ]);

} else {

    deleteLocalImage($image); // don't leave an orphan file behind

    http_response_code(500);

    echo json_encode([
        "success" => false,
        "message" => "Failed to add blog"
    ]);

}

$stmt->close();
$conn->close();

?>