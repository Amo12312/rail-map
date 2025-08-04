# Adani Rail Yard API Documentation

## Overview
Complete REST API system for IoT sensor management, train tracking, and route management in the Adani Rail Yard system.

## Base URL
```
http://localhost:5174/api/
```

## API Endpoints

### 1. Sensor Data API (`sensor_data.php`)

#### Get All Active Sensors
```http
GET /api/sensor_data.php
```

**Response:**
```json
{
  "success": true,
  "active_sensors": {
    "p201": {
      "direction": "straight",
      "train_id": "TRAIN_001",
      "speed": 25,
      "timestamp": 1691234567,
      "status": "active"
    }
  },
  "total_points": 15,
  "active_count": 1,
  "last_updated": 1691234567
}
```

#### Get Specific Point Data
```http
GET /api/sensor_data.php?point_id=p201
```

#### Record Sensor Data
```http
POST /api/sensor_data.php
Content-Type: application/json

{
  "point_id": "p201",
  "direction": "straight",
  "train_id": "TRAIN_001",
  "speed": 25
}
```

#### Update Sensor Data
```http
PUT /api/sensor_data.php
Content-Type: application/json

{
  "point_id": "p201",
  "direction": "left",
  "speed": 15,
  "status": "active"
}
```

#### Delete Sensor Data
```http
DELETE /api/sensor_data.php?point_id=p201
```

### 2. Routes API (`routes.php`)

#### Get All Routes
```http
GET /api/routes.php
```

**Response:**
```json
{
  "success": true,
  "active_routes": {
    "leadline-to-line3": {
      "train_id": "TRAIN_001",
      "activated_at": 1691234567,
      "status": "active",
      "segments": ["leadline", "path-201-line3", "line-3"]
    }
  },
  "available_routes": {
    "leadline-to-line3": {
      "name": "Leadline to Line 3 (Direct)",
      "segments": ["leadline", "path-201-line3", "line-3"],
      "priority": "high"
    }
  }
}
```

#### Activate Route
```http
POST /api/routes.php
Content-Type: application/json

{
  "route_id": "leadline-to-line3",
  "train_id": "TRAIN_001"
}
```

#### Deactivate Route
```http
DELETE /api/routes.php?route_id=leadline-to-line3
```

### 3. Train Tracking API (`train_tracking.php`)

#### Get All Active Trains
```http
GET /api/train_tracking.php
```

**Response:**
```json
{
  "success": true,
  "active_trains": {
    "TRAIN_001": {
      "position": "leadline",
      "speed": 25,
      "direction": "straight",
      "line": "line-3",
      "last_seen": 1691234567,
      "status": "active"
    }
  },
  "total_trains": 3,
  "active_count": 1
}
```

#### Update Train Position
```http
POST /api/train_tracking.php
Content-Type: application/json

{
  "train_id": "TRAIN_001",
  "position": "path-201-line3",
  "speed": 30,
  "direction": "straight",
  "line": "line-3"
}
```

#### Update Train Info
```http
PUT /api/train_tracking.php
Content-Type: application/json

{
  "train_id": "TRAIN_001",
  "speed": 0,
  "status": "stopped"
}
```

#### Remove Train
```http
DELETE /api/train_tracking.php?train_id=TRAIN_001
```

## Direction Values
- `straight`: Continue on main path
- `left`: Take left branch at junction
- `right`: Take right branch at junction

## Point IDs
Available point IDs: `p200`, `p201`, `p202`, `p203`, `p204`, `p205`, `p206`, `p207`, `p208`, `p209`, `p210`, `p211`, `p213`, `p214`

## Route IDs
Available route IDs:
- `leadline-to-line9`
- `leadline-to-line8`
- `leadline-to-line7`
- `leadline-to-line6`
- `leadline-to-line5`
- `leadline-to-line4`
- `leadline-to-line3` (Direct route)
- `leadline-to-line2`
- `leadline-to-line1`
- `leadline-to-line0`
- `shunting-to-sick1`

## Error Handling
All APIs return standard HTTP status codes:
- `200`: Success
- `400`: Bad Request (missing/invalid parameters)
- `404`: Not Found
- `405`: Method Not Allowed
- `500`: Internal Server Error

## Data Retention
- Sensor data: Automatically expires after 30 seconds
- Train data: Automatically expires after 5 minutes
- Route data: Persists until manually deactivated

## Testing Examples

### Simulate IoT Sensor Detection
```bash
curl -X POST http://localhost:5174/api/sensor_data.php \
  -H "Content-Type: application/json" \
  -d '{"point_id":"p201","direction":"straight","train_id":"TRAIN_001","speed":25}'
```

### Activate a Route
```bash
curl -X POST http://localhost:5174/api/routes.php \
  -H "Content-Type: application/json" \
  -d '{"route_id":"leadline-to-line3","train_id":"TRAIN_001"}'
```

### Update Train Position
```bash
curl -X POST http://localhost:5174/api/train_tracking.php \
  -H "Content-Type: application/json" \
  -d '{"train_id":"TRAIN_001","position":"line-3","speed":0,"status":"arrived"}'
```
