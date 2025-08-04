<?php
// api/train_position_dummy.php
// Dummy API for testing - returns a random train position

header('Content-Type: application/json');

$track_length = 5;
$position = rand(0, $track_length - 1);

$response = [
    'position' => $position
];
echo json_encode($response);
