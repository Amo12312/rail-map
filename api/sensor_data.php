<?php
// api/sensor_data.php
// IoT Sensor Data API for Adani Rail Yard

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Database file for persistent storage
$db_file = __DIR__ . '/sensor_data.json';

// Initialize database if it doesn't exist
if (!file_exists($db_file)) {
    $initial_data = [
        'sensors' => [],
        'last_updated' => time()
    ];
    file_put_contents($db_file, json_encode($initial_data, JSON_PRETTY_PRINT));
}

// Get request method
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGetRequest();
        break;
    case 'POST':
        handlePostRequest();
        break;
    case 'PUT':
        handlePutRequest();
        break;
    case 'DELETE':
        handleDeleteRequest();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function handleGetRequest() {
    global $db_file;
    
    $pointId = $_GET['point_id'] ?? null;
    $data = json_decode(file_get_contents($db_file), true);
    
    if ($pointId) {
        // Get specific point data
        $sensor_data = $data['sensors'][$pointId] ?? null;
        if ($sensor_data) {
            echo json_encode([
                'success' => true,
                'point_id' => $pointId,
                'data' => $sensor_data
            ]);
        } else {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'error' => 'Point not found'
            ]);
        }
    } else {
        // Get all active sensors (within last 30 seconds)
        $current_time = time();
        $active_sensors = [];
        
        foreach ($data['sensors'] as $point_id => $sensor_info) {
            if (($current_time - $sensor_info['timestamp']) <= 30) {
                $active_sensors[$point_id] = $sensor_info;
            }
        }
        
        echo json_encode([
            'success' => true,
            'active_sensors' => $active_sensors,
            'total_points' => count($data['sensors']),
            'active_count' => count($active_sensors),
            'last_updated' => $data['last_updated']
        ]);
    }
}

function handlePostRequest() {
    global $db_file;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['point_id']) || !isset($input['direction'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing required fields: point_id, direction'
        ]);
        return;
    }
    
    $point_id = $input['point_id'];
    $direction = $input['direction'];
    $train_id = $input['train_id'] ?? 'UNKNOWN';
    $speed = $input['speed'] ?? 0;
    
    // Validate direction
    $valid_directions = ['straight', 'left', 'right'];
    if (!in_array($direction, $valid_directions)) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Invalid direction. Must be: straight, left, or right'
        ]);
        return;
    }
    
    // Load current data
    $data = json_decode(file_get_contents($db_file), true);
    
    // Add new sensor reading
    $data['sensors'][$point_id] = [
        'direction' => $direction,
        'train_id' => $train_id,
        'speed' => $speed,
        'timestamp' => time(),
        'status' => 'active'
    ];
    $data['last_updated'] = time();
    
    // Save to file
    file_put_contents($db_file, json_encode($data, JSON_PRETTY_PRINT));
    
    echo json_encode([
        'success' => true,
        'message' => 'Sensor data recorded',
        'point_id' => $point_id,
        'direction' => $direction,
        'timestamp' => time()
    ]);
}

function handlePutRequest() {
    global $db_file;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['point_id'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing point_id'
        ]);
        return;
    }
    
    $point_id = $input['point_id'];
    $data = json_decode(file_get_contents($db_file), true);
    
    if (!isset($data['sensors'][$point_id])) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Point not found'
        ]);
        return;
    }
    
    // Update existing sensor data
    if (isset($input['direction'])) {
        $data['sensors'][$point_id]['direction'] = $input['direction'];
    }
    if (isset($input['train_id'])) {
        $data['sensors'][$point_id]['train_id'] = $input['train_id'];
    }
    if (isset($input['speed'])) {
        $data['sensors'][$point_id]['speed'] = $input['speed'];
    }
    if (isset($input['status'])) {
        $data['sensors'][$point_id]['status'] = $input['status'];
    }
    
    $data['sensors'][$point_id]['timestamp'] = time();
    $data['last_updated'] = time();
    
    file_put_contents($db_file, json_encode($data, JSON_PRETTY_PRINT));
    
    echo json_encode([
        'success' => true,
        'message' => 'Sensor data updated',
        'point_id' => $point_id,
        'data' => $data['sensors'][$point_id]
    ]);
}

function handleDeleteRequest() {
    global $db_file;
    
    $point_id = $_GET['point_id'] ?? null;
    
    if (!$point_id) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing point_id parameter'
        ]);
        return;
    }
    
    $data = json_decode(file_get_contents($db_file), true);
    
    if (isset($data['sensors'][$point_id])) {
        unset($data['sensors'][$point_id]);
        $data['last_updated'] = time();
        
        file_put_contents($db_file, json_encode($data, JSON_PRETTY_PRINT));
        
        echo json_encode([
            'success' => true,
            'message' => 'Sensor data deleted',
            'point_id' => $point_id
        ]);
    } else {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Point not found'
        ]);
    }
}
?>
