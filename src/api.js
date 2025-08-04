// API service for Adani Rail Yard IoT system
const API_BASE_URL = '/api';

class RailYardAPI {
  // Sensor Data API methods
  async getSensorData(pointId = null) {
    const url = pointId 
      ? `${API_BASE_URL}/sensor_data.php?point_id=${pointId}`
      : `${API_BASE_URL}/sensor_data.php`;
    
    try {
      const response = await fetch(url);
      return await response.json();
    } catch (error) {
      console.error('Error fetching sensor data:', error);
      return { success: false, error: error.message };
    }
  }

  async recordSensorData(pointId, direction, trainId = 'UNKNOWN', speed = 0) {
    try {
      const response = await fetch(`${API_BASE_URL}/sensor_data.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          point_id: pointId,
          direction: direction,
          train_id: trainId,
          speed: speed
        })
      });
      return await response.json();
    } catch (error) {
      console.error('Error recording sensor data:', error);
      return { success: false, error: error.message };
    }
  }

  async updateSensorData(pointId, data) {
    try {
      const response = await fetch(`${API_BASE_URL}/sensor_data.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          point_id: pointId,
          ...data
        })
      });
      return await response.json();
    } catch (error) {
      console.error('Error updating sensor data:', error);
      return { success: false, error: error.message };
    }
  }

  async deleteSensorData(pointId) {
    try {
      const response = await fetch(`${API_BASE_URL}/sensor_data.php?point_id=${pointId}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      console.error('Error deleting sensor data:', error);
      return { success: false, error: error.message };
    }
  }

  // Routes API methods
  async getRoutes() {
    try {
      const response = await fetch(`${API_BASE_URL}/routes.php`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching routes:', error);
      return { success: false, error: error.message };
    }
  }

  async activateRoute(routeId, trainId = 'UNKNOWN') {
    try {
      const response = await fetch(`${API_BASE_URL}/routes.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route_id: routeId,
          train_id: trainId
        })
      });
      return await response.json();
    } catch (error) {
      console.error('Error activating route:', error);
      return { success: false, error: error.message };
    }
  }

  async deactivateRoute(routeId) {
    try {
      const response = await fetch(`${API_BASE_URL}/routes.php?route_id=${routeId}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      console.error('Error deactivating route:', error);
      return { success: false, error: error.message };
    }
  }

  // Train Tracking API methods
  async getTrains() {
    try {
      const response = await fetch(`${API_BASE_URL}/train_tracking.php`);
      return await response.json();
    } catch (error) {
      console.error('Error fetching trains:', error);
      return { success: false, error: error.message };
    }
  }

  async updateTrainPosition(trainId, position, speed = 0, direction = 'unknown', line = 'unknown') {
    try {
      const response = await fetch(`${API_BASE_URL}/train_tracking.php`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          train_id: trainId,
          position: position,
          speed: speed,
          direction: direction,
          line: line
        })
      });
      return await response.json();
    } catch (error) {
      console.error('Error updating train position:', error);
      return { success: false, error: error.message };
    }
  }

  async updateTrainInfo(trainId, data) {
    try {
      const response = await fetch(`${API_BASE_URL}/train_tracking.php`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          train_id: trainId,
          ...data
        })
      });
      return await response.json();
    } catch (error) {
      console.error('Error updating train info:', error);
      return { success: false, error: error.message };
    }
  }

  async removeTrain(trainId) {
    try {
      const response = await fetch(`${API_BASE_URL}/train_tracking.php?train_id=${trainId}`, {
        method: 'DELETE'
      });
      return await response.json();
    } catch (error) {
      console.error('Error removing train:', error);
      return { success: false, error: error.message };
    }
  }

  // Utility methods
  async pollSensorData(callback, interval = 2000) {
    const poll = async () => {
      const data = await this.getSensorData();
      if (data.success) {
        callback(data.active_sensors);
      }
    };
    
    // Initial call
    await poll();
    
    // Set up polling
    return setInterval(poll, interval);
  }

  async pollTrainData(callback, interval = 3000) {
    const poll = async () => {
      const data = await this.getTrains();
      if (data.success) {
        callback(data.active_trains);
      }
    };
    
    // Initial call
    await poll();
    
    // Set up polling
    return setInterval(poll, interval);
  }
}

// Create singleton instance
const railYardAPI = new RailYardAPI();

export default railYardAPI;
