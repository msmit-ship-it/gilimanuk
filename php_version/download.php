<?php
error_reporting(E_ALL);
ini_set('display_errors', 1);
session_start();
require_once 'config.php';

if (!isset($_SESSION['user'])) {
    die("Unauthorized");
}

if (file_exists(DATA_FILE)) {
    $handle = fopen(DATA_FILE, "r");
    $headers = fgetcsv($handle);
    
    $dateStr = date('Ymd');
    header('Content-Type: text/csv');
    header('Content-Disposition: attachment; filename="settlement_sukses_'.$dateStr.'.csv"');
    
    $output = fopen('php://output', 'w');
    fputcsv($output, $headers);
    
    while (($row = fgetcsv($handle)) !== FALSE) {
        $item = array_combine($headers, $row);
        if (strtolower($item['settlement_status']) == 'sukses') {
            fputcsv($output, $row);
        }
    }
    fclose($handle);
    fclose($output);
    exit;
}

