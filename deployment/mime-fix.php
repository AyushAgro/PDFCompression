<?php
// MIME Type Fix for Hostinger
// This file helps fix MIME type issues with JavaScript files

// Get the requested file path
$request_uri = $_SERVER['REQUEST_URI'];
$file_path = $_SERVER['DOCUMENT_ROOT'] . $request_uri;

// Check if the file exists
if (file_exists($file_path)) {
    $extension = pathinfo($file_path, PATHINFO_EXTENSION);
    
    // Set proper MIME types
    switch ($extension) {
        case 'js':
        case 'mjs':
        case 'cjs':
            header('Content-Type: application/javascript');
            header('X-Content-Type-Options: nosniff');
            break;
        case 'css':
            header('Content-Type: text/css');
            header('X-Content-Type-Options: nosniff');
            break;
        case 'svg':
            header('Content-Type: image/svg+xml');
            header('X-Content-Type-Options: nosniff');
            break;
        case 'ico':
            header('Content-Type: image/x-icon');
            break;
        case 'pdf':
            header('Content-Type: application/pdf');
            break;
        case 'json':
            header('Content-Type: application/json');
            break;
    }
    
    // Add CORS headers for worker files
    if (strpos($file_path, 'worker') !== false) {
        header('Access-Control-Allow-Origin: *');
        header('Access-Control-Allow-Methods: GET, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type');
    }
    
    // Output the file content
    readfile($file_path);
    exit;
}

// If file doesn't exist, continue with normal processing
?>
