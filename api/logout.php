<?php

header("Content-Type: application/json");

require_once "auth_helper.php";

requirePost();

$_SESSION = [];
session_destroy();

echo json_encode(["success" => true, "message" => "Logged out"]);

?>
