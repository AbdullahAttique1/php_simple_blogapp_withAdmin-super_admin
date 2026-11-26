<?php

// Never print PHP warnings into the JSON response
ini_set("display_errors", "0");

const UPLOAD_DIR = __DIR__ . "/../uploads/";
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 MB

function isValidUnsplashUrl(string $url): bool
{
    return filter_var($url, FILTER_VALIDATE_URL)
        && parse_url($url, PHP_URL_SCHEME) === "https"
        && parse_url($url, PHP_URL_HOST) === "images.unsplash.com";
}

// When the upload is bigger than PHP's post_max_size, $_POST and $_FILES
// arrive empty. Catch that and answer with clean JSON.
function rejectIfPostTooLarge(): void
{
    if (empty($_POST) && empty($_FILES) && (int)($_SERVER["CONTENT_LENGTH"] ?? 0) > 0) {
        http_response_code(413);
        echo json_encode([
            "success" => false,
            "message" => "Image is too large for the server. Please choose a smaller image."
        ]);
        exit;
    }
}

function hasUploadedFile(): bool
{
    return isset($_FILES["image"])
        && $_FILES["image"]["error"] !== UPLOAD_ERR_NO_FILE;
}

// Returns [path, error]. On success error is null.
function saveUploadedImage(array $file): array
{
    if ($file["error"] === UPLOAD_ERR_INI_SIZE || $file["error"] === UPLOAD_ERR_FORM_SIZE) {
        return [null, "Image is too large (max 5 MB)"];
    }

    if ($file["error"] !== UPLOAD_ERR_OK) {
        return [null, "Image upload failed"];
    }

    if ($file["size"] > MAX_IMAGE_SIZE) {
        return [null, "Image is too large (max 5 MB)"];
    }

    $allowed = [
        "image/jpeg" => "jpg",
        "image/png"  => "png",
        "image/webp" => "webp",
        "image/gif"  => "gif"
    ];

    $info = @getimagesize($file["tmp_name"]);
    $mime = $info["mime"] ?? "";

    if ($info === false || !isset($allowed[$mime])) {
        return [null, "Only JPG, PNG, WEBP or GIF images are allowed"];
    }

    if (!is_dir(UPLOAD_DIR) && !mkdir(UPLOAD_DIR, 0755, true)) {
        return [null, "Could not create uploads folder"];
    }

    $name = bin2hex(random_bytes(16)) . "." . $allowed[$mime];

    if (!move_uploaded_file($file["tmp_name"], UPLOAD_DIR . $name)) {
        return [null, "Could not save the image"];
    }

    return ["uploads/" . $name, null];
}

// Deletes a locally uploaded image. Ignores Unsplash URLs and anything unexpected.
function deleteLocalImage(?string $path): void
{
    if (!$path || !preg_match('#^uploads/[a-f0-9]{32}\.(jpg|png|webp|gif)$#', $path)) {
        return;
    }

    $full = UPLOAD_DIR . basename($path);

    if (is_file($full)) {
        unlink($full);
    }
}

?>