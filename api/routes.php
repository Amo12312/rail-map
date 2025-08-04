<?php
// api/routes.php
// Train Route Management API for Adani Rail Yard

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Database file for routes
$routes_file = __DIR__ . '/routes_data.json';

// Initialize routes database
if (!file_exists($routes_file)) {
    $initial_routes = [
        'active_routes' => [],
        'route_definitions' => [
            'leadline-to-line9' => [
                'name' => 'Leadline to Line 9',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-207', 'path-207-208', 'path-208-210', 'path-210-211', 'path-211-line9', 'line-9'],
                'priority' => 'normal'
            ],
            'leadline-to-line8' => [
                'name' => 'Leadline to Line 8',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-207', 'path-207-208', 'path-208-210', 'path-210-line8', 'line-8'],
                'priority' => 'normal'
            ],
            'leadline-to-line7' => [
                'name' => 'Leadline to Line 7',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-207', 'path-207-208', 'path-208-line7', 'line-7'],
                'priority' => 'normal'
            ],
            'leadline-to-line6' => [
                'name' => 'Leadline to Line 6',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-207', 'path-207-209', 'path-209-line6', 'line-6'],
                'priority' => 'normal'
            ],
            'leadline-to-line5' => [
                'name' => 'Leadline to Line 5',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-207', 'path-207-209', 'path-209-line5', 'line-5'],
                'priority' => 'normal'
            ],
            'leadline-to-line4' => [
                'name' => 'Leadline to Line 4',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-205', 'path-205-211', 'path-211-line4', 'line-4'],
                'priority' => 'normal'
            ],
            'leadline-to-line3' => [
                'name' => 'Leadline to Line 3 (Direct)',
                'segments' => ['leadline', 'path-201-line3', 'line-3'],
                'priority' => 'high'
            ],
            'leadline-to-line2' => [
                'name' => 'Leadline to Line 2',
                'segments' => ['leadline', 'path-201-202', 'path-202-203', 'path-203-205', 'path-205-line2', 'line-2'],
                'priority' => 'normal'
            ],
            'leadline-to-line1' => [
                'name' => 'Leadline to Line 1',
                'segments' => ['leadline', 'path-201-200', 'path-200-204', 'path-204-straight', 'path-straight-206', 'path-206-line1', 'line-1'],
                'priority' => 'normal'
            ],
            'leadline-to-line0' => [
                'name' => 'Leadline to Line 0',
                'segments' => ['leadline', 'path-201-200', 'path-200-204', 'path-204-straight', 'path-straight-206', 'path-206-213', 'path-213-line0', 'line-0'],
                'priority' => 'low'
            ],
            'shunting-to-sick1' => [
                'name' => 'Shunting to Sick Wagon',
                'segments' => ['shunting-neck', 'path-200-204', 'path-204-straight', 'path-straight-206', 'path-206-213', 'path-213-214', 'path-214-sick1', 'sick-wagon-1'],
                'priority' => 'low'
            ]
        ],
        'last_updated' => time()
    ];
    file_put_contents($routes_file, json_encode($initial_routes, JSON_PRETTY_PRINT));
}

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGetRoutes();
        break;
    case 'POST':
        handleActivateRoute();
        break;
    case 'DELETE':
        handleDeactivateRoute();
        break;
    default:
        http_response_code(405);
        echo json_encode(['error' => 'Method not allowed']);
        break;
}

function handleGetRoutes() {
    global $routes_file;
    
    $route_id = $_GET['route_id'] ?? null;
    $data = json_decode(file_get_contents($routes_file), true);
    
    if ($route_id) {
        if (isset($data['route_definitions'][$route_id])) {
            echo json_encode([
                'success' => true,
                'route' => $data['route_definitions'][$route_id]
            ]);
        } else {
            http_response_code(404);
            echo json_encode([
                'success' => false,
                'error' => 'Route not found'
            ]);
        }
    } else {
        echo json_encode([
            'success' => true,
            'active_routes' => $data['active_routes'],
            'available_routes' => $data['route_definitions'],
            'last_updated' => $data['last_updated']
        ]);
    }
}

function handleActivateRoute() {
    global $routes_file;
    
    $input = json_decode(file_get_contents('php://input'), true);
    
    if (!$input || !isset($input['route_id'])) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing route_id'
        ]);
        return;
    }
    
    $route_id = $input['route_id'];
    $train_id = $input['train_id'] ?? 'UNKNOWN';
    $data = json_decode(file_get_contents($routes_file), true);
    
    if (!isset($data['route_definitions'][$route_id])) {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Route not found'
        ]);
        return;
    }
    
    // Activate the route
    $data['active_routes'][$route_id] = [
        'train_id' => $train_id,
        'activated_at' => time(),
        'status' => 'active',
        'segments' => $data['route_definitions'][$route_id]['segments']
    ];
    $data['last_updated'] = time();
    
    file_put_contents($routes_file, json_encode($data, JSON_PRETTY_PRINT));
    
    echo json_encode([
        'success' => true,
        'message' => 'Route activated',
        'route_id' => $route_id,
        'train_id' => $train_id,
        'segments' => $data['route_definitions'][$route_id]['segments']
    ]);
}

function handleDeactivateRoute() {
    global $routes_file;
    
    $route_id = $_GET['route_id'] ?? null;
    
    if (!$route_id) {
        http_response_code(400);
        echo json_encode([
            'success' => false,
            'error' => 'Missing route_id parameter'
        ]);
        return;
    }
    
    $data = json_decode(file_get_contents($routes_file), true);
    
    if (isset($data['active_routes'][$route_id])) {
        unset($data['active_routes'][$route_id]);
        $data['last_updated'] = time();
        
        file_put_contents($data, json_encode($data, JSON_PRETTY_PRINT));
        
        echo json_encode([
            'success' => true,
            'message' => 'Route deactivated',
            'route_id' => $route_id
        ]);
    } else {
        http_response_code(404);
        echo json_encode([
            'success' => false,
            'error' => 'Active route not found'
        ]);
    }
}
?>
