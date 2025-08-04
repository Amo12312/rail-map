<?php
// api/train_tracking.php
// Real-time Train Tracking API for Adani Rail Yard

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

$trains_file = __DIR__ . '/trains_data.json';

// Initialize trains database
if (!file_exists($trains_file)) {
    $initial_data = [
        'trains' => [],
        'last_updated' => time()
    ];
    file_put_contents($trains_file, json_encode($initial_data, JSON_PRETTY_PRINT));
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGetTrains();
        break;
    case 'POST':
        handleUpdateTrainPosition();
        break;
    case 'PUT':
        handleUpdateTrainInfo();
        break;
    case 'DELETE':
        handleRemoveTrain();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function handleGetTrains() {
    global $trains_file;
    
    $train_id = $_GET['train_id'] ?? null;
    $data = json_decode(file_get_contents($trains_file), true);
    
    if ($train_id) {
        if (isset($data['trains'][$train_id])) {
            echo json_encode([
                'success' => true,
                'train' => $data['trains'][$train_id]
            ]);
        } else {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'error' => 'Train not found'
            ]);
        }
    } else {
        // Get all active trains (within last 5 minutes)
        $current_time = time();
        $active_trains = [];
        
        foreach ($data['trains'] as $train_id => $train_info) {
            if (($current_time - $train_info['last_seen']) <= 300) {
                $active_trains[$train_id] = $train_info;
            }
        }
        
        echo json_encode([
            'success' => true,
            'active_trains' => $active_trains,
            'total_trains' => count($data['trains']),
            'active_count' => count($active_trains),
            'last_updated' => $data['last_updated']
        ]);
    }
}

function handleUpdateTrainPosition() {
    global $trains_file;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['train_id']) || !isset($input['position'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing required fields: train_id, position'
        ]);
        return;
    }
    
    $train_id = $input['train_id'];
    $position = $input['position'];
    $speed = $input['speed'] ?? 0;
    $direction = $input['direction'] ?? 'unknown';
    $line = $input['line'] ?? 'unknown';
    
    $data = json_decode(file_get_contents($trains_file), true);
    
    // Update or create train record
    $data['trains'][$train_id] = [
        'position' => $position,
        'speed' => $speed,
        'direction' => $direction,
        'line' => $line,
        'last_seen' => time(),
        'status' => 'active'
    ];
    $data['last_updated'] = time();
    
    file_put_contents($trains_file, json_encode($data, JSON_PRETTY_PRINT));
    
    echo json_encode([
        'success' => true,
        'message' => 'Train position updated',
        'train_id' => $train_id,
        'position' => $position,
        'timestamp' => time()
    ]);
}

function handleUpdateTrainInfo() {
    global $trains_file;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['train_id'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing train_id'
        ]);
        return;
    }
    
    $train_id = $input['train_id'];
    $data = json_decode(file_get_contents($trains_file), true);
    
    if (!isset($data['trains'][$train_id])) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Train not found'
        ]);
        return;
    }
    
    // Update train information
    if (isset($input['speed'])) {
        $data['trains'][$train_id]['speed'] = $input['speed'];
    }
    if (isset($input['direction'])) {
        $data['trains'][$train_id]['direction'] = $input['direction'];
    }
    if (isset($input['line'])) {
        $data['trains'][$train_id]['line'] = $input['line'];
    }
    if (isset($input['status'])) {
        $data['trains'][$train_id]['status'] = $input['status'];
    }
    
    $data['trains'][$train_id]['last_seen'] = time();
    $data['last_updated'] = time();
    
    file_put_contents($trains_file, json_encode($data, JSON_PRETTY_PRINT));
    
    echo json_encode([
        'success' => true,
        'message' => 'Train information updated',
        'train_id' => $train_id,
        'data' => $data['trains'][$train_id]
    ]);
}

function handleRemoveTrain() {
    global $trains_file;
    
    $train_id = $_GET['train_id'] ?? null;
    
    if (!$train_id) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing train_id parameter'
        ]);
        return;
    }
    
    $data = json_decode(file_get_contents($trains_file), true);
    
    if (isset($data['trains'][$train_id])) {
        unset($data['trains'][$train_id]);
        $data['last_updated'] = time();
        
        file_put_contents($trains_file, json_encode($data, JSON_PRETTY_PRINT));
        
        echo json_encode([
            'success' => true,
            'message' => 'Train removed',
            'train_id' => $train_id
        ]);
    } else {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Train not found'
        ]);
    }
}
?>
