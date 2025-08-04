<?php
// api/train_position.php
// Simple API to return train position as JSON

header('Content-Type: application/json');

// For demo: static position, you can update this value or fetch from DB/sensor
$position = 2; // 0-based index, change as needed

// Output JSON
$response = [
    'position' => $position
];
echo json_encode($response);
