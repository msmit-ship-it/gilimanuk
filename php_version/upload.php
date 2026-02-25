<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);
session_start();
require_once 'config.php';

if (!isset($_SESSION['user']) || $_SESSION['role'] != 'ADMIN') {
    die("Unauthorized");
}

if ($_SERVER['REQUEST_METHOD'] == 'POST' && isset($_FILES['file'])) {
    $file = $_FILES['file'];
    if ($file['error'] === UPLOAD_ERR_OK) {
        $name = 'upload_' . time() . '.csv';
        move_uploaded_file($file['tmp_name'], UPLOAD_DIR . $name);
        copy(UPLOAD_DIR . $name, DATA_FILE);
        header("Location: index.php?upload=success");
        exit;
    }
}
header("Location: index.php?upload=error");

