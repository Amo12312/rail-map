import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import './App.css';
import railYardAPI from './api.js';

// Static data structures moved outside component for performance
const SENSOR_DIRECTION_MAPS = {
  'p200': {
    'straight': ['p200', 'path-200-204', 'p204', 'path-204-straight', 'path-straight-206', 'p206'], // Point to point via ALL paths: 200 → 204 → 206
    'left': ['p201', 'path-201-200', 'p200'], // Coming from 201 to 200
  },
  'p201': {
    'straight': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203'], // Complete path via leadline: leadline → 201 → 202 → 203
    'right': ['leadline', 'p201', 'path-201-202', 'p202'], // Complete path: leadline → 201 → 202
    'left': ['leadline', 'p201', 'path-201-200', 'p200'], // Complete path: leadline → 201 → 200
  },
  'p202': {
    'straight': ['p202', 'path-202-203', 'p203', 'path-203-205', 'p205'], // Complete path: 202 → 203 → 205
    'left': ['p202', 'path-202-204', 'p204', 'path-204-straight', 'path-straight-206', 'p206'], // Complete path: 202 → 204 → 206
  },
  'p203': {
    'straight': ['p203', 'path-203-205', 'p205', 'path-205-211', 'p211'], // Complete path: 203 → 205 → 211
    'right': ['p203', 'path-203-207', 'p207', 'path-207-208', 'p208'], // Complete path: 203 → 207 → 208
  },
  'p204': {
    'straight': ['p204', 'path-204-straight', 'path-straight-206', 'p206', 'path-206-213', 'p213'], // Complete path: 204 → straight → 206 → 213
    'right': ['p204', 'path-204-straight', 'path-straight-206', 'p206', 'path-206-line1', 'line-1'], // Complete path to line: 204 → straight → 206 → line-1
    'left': ['p204', 'path-202-204', 'p202', 'path-202-203', 'p203'], // Reverse path: 204 → 202 → 203
  },
  'p205': {
    'straight': ['p205', 'path-205-211', 'p211', 'path-211-line4', 'line-4'], // Complete path to line: 205 → 211 → line-4
    'right': ['p205', 'path-205-line2', 'line-2'], // Direct to line: 205 → line-2
    'left': ['p205', 'path-205-211', 'p211'], // Point to point only: 205 → 211
  },
  'p206': {
    'straight': ['p206', 'path-206-line1', 'line-1'], // Direct to line: 206 → line-1
    'right': ['p206', 'path-206-213', 'p213', 'path-213-214', 'p214'], // Complete path: 206 → 213 → 214
  },
  'p207': {
    'straight': ['p207', 'path-207-209', 'p209', 'path-209-line6', 'line-6'], // Complete path to line: 207 → 209 → line-6
    'left': ['p207', 'path-207-208', 'p208', 'path-208-210', 'p210'], // Complete path: 207 → 208 → 210
    'right': ['p207', 'path-207-209', 'p209', 'path-209-line5', 'line-5'], // Complete path to line: 207 → 209 → line-5
  },
  'p208': {
    'straight': ['p208', 'path-208-line7', 'line-7'], // Direct to line: 208 → line-7
    'right': ['p208', 'path-208-210', 'p210', 'path-210-line8', 'line-8'], // Complete path to line: 208 → 210 → line-8
    'left': ['p208', 'path-208-210', 'p210', 'path-210-211', 'p211', 'path-211-line9', 'line-9'], // Complete path to line: 208 → 210 → 211 → line-9
  },
  'p209': {
    'left': ['p209', 'path-209-line5', 'line-5'], // Direct to line: 209 → line-5
    'right': ['p209', 'path-209-line6', 'line-6'], // Direct to line: 209 → line-6
    'straight': ['p209', 'path-207-209', 'p207'], // Reverse path: 209 → 207
  },
  'p210': {
    'straight': ['p210', 'path-210-line8', 'line-8'], // Direct to line: 210 → line-8
    'right': ['p210', 'path-210-211', 'p211', 'path-211-line9', 'line-9'], // Complete path to line: 210 → 211 → line-9
    'left': ['p210', 'path-210-211', 'p211', 'path-211-line4', 'line-4'], // Complete path to line: 210 → 211 → line-4
  },
  'p211': {
    'straight': ['p211', 'path-211-line4', 'line-4'], // Direct to line: 211 → line-4
    'right': ['p211', 'path-211-line9', 'line-9'], // Direct to line: 211 → line-9
    'left': ['p211', 'path-205-211', 'p205'], // Reverse path: 211 → 205
  },
  'p213': {
    'straight': ['p213', 'path-213-line0', 'line-0'], // Direct to line: 213 → line-0
    'left': ['p213', 'path-213-214', 'p214', 'path-214-sick1', 'sick-wagon-1'], // Complete path to line: 213 → 214 → sick-wagon-1
    'right': ['p213', 'path-206-213', 'p206'], // Reverse path: 213 → 206
  },
  'p214': {
    'straight': ['p214', 'path-214-sick1', 'sick-wagon-1'], // Direct to line: 214 → sick-wagon-1
    'left': ['p214', 'path-213-214', 'p213'], // Reverse path: 214 → 213
  }
};

const ROUTE_DEFINITIONS = {
  // Complete point-to-point routes from leadline through each junction to different lines
  'leadline-to-line9': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-207', 'p207', 'path-207-208', 'p208', 'path-208-210', 'p210', 'path-210-211', 'p211', 'path-211-line9', 'line-9'],
  'leadline-to-line8': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-207', 'p207', 'path-207-208', 'p208', 'path-208-210', 'p210', 'path-210-line8', 'line-8'],
  'leadline-to-line7': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-207', 'p207', 'path-207-208', 'p208', 'path-208-line7', 'line-7'],
  'leadline-to-line6': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-207', 'p207', 'path-207-209', 'p209', 'path-209-line6', 'line-6'],
  'leadline-to-line5': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-207', 'p207', 'path-207-209', 'p209', 'path-209-line5', 'line-5'],
  'leadline-to-line4': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-205', 'p205', 'path-205-211', 'p211', 'path-211-line4', 'line-4'],
  'leadline-to-line3': ['leadline', 'p201', 'path-201-line3', 'line-3'], // Direct route - point to line
  'leadline-to-line2': ['leadline', 'p201', 'path-201-202', 'p202', 'path-202-203', 'p203', 'path-203-205', 'p205', 'path-205-line2', 'line-2'],
  'leadline-to-line1': ['leadline', 'p201', 'path-201-200', 'p200', 'path-200-204', 'p204', 'path-204-straight', 'path-straight-206', 'p206', 'path-206-line1', 'line-1'],
  'leadline-to-line0': ['leadline', 'p201', 'path-201-200', 'p200', 'path-200-204', 'p204', 'path-204-straight', 'path-straight-206', 'p206', 'path-206-213', 'p213', 'path-213-line0', 'line-0'],
  'shunting-to-sick1': ['shunting-neck', 'p200', 'path-200-204', 'p204', 'path-204-straight', 'path-straight-206', 'p206', 'path-206-213', 'p213', 'path-213-214', 'p214', 'path-214-sick1', 'sick-wagon-1'],
};

// High-fidelity Adani Rail Yard Layout - Scaled Up Version with 100px spacing
const TRACK_ELEMENTS = [
  // Main parallel tracks - 100px spacing for maximum clarity
  { id: 'line-9', type: 'line', x1: 1150, y1: 100, x2: 2400, y2: 100, label: 'LINE 9', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-8', type: 'line', x1: 1150, y1: 200, x2: 2400, y2: 200, label: 'LINE 8', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-7', type: 'line', x1: 1150, y1: 300, x2: 2400, y2: 300, label: 'LINE 7', subLabel: 'ENGINE REVERSAL' },
  { id: 'line-6', type: 'line', x1: 1150, y1: 400, x2: 2400, y2: 400, label: 'LINE 6', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-5', type: 'line', x1: 1150, y1: 500, x2: 2400, y2: 500, label: 'LINE 5', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-4', type: 'line', x1: 1150, y1: 600, x2: 2400, y2: 600, label: 'LINE 4', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-3', type: 'line', x1: 1150, y1: 700, x2: 2400, y2: 700, label: 'LINE 3', subLabel: 'PRE TIPLER LINE C' },
  { id: 'line-2', type: 'line', x1: 1150, y1: 800, x2: 2400, y2: 800, label: 'LINE 2', subLabel: 'PRE HOPPER CUM' },
  { id: 'line-1', type: 'line', x1: 1150, y1: 900, x2: 2400, y2: 900, label: 'LINE 1', subLabel: 'PRE HOPPER CUM' },
  { id: 'sick-wagon-1', type: 'line', x1: 1150, y1: 1025, x2: 1800, y2: 1025, label: 'SICK WAGON LINE' },
  { id: 'sick-wagon-1-ext', type: 'line', x1: 1800, y1: 1025, x2: 2400, y2: 1025 }, // Extended sick wagon line 1
  { id: 'sick-wagon-2', type: 'line', x1: 1150, y1: 1125, x2: 2400, y2: 1125, label: 'SICK WAGON LINE' },
  { id: 'loco-shed', type: 'line', x1: 1150, y1: 1225, x2: 2400, y2: 1225, label: 'LOCO SHED' },
  { id: 'line-0', type: 'line', x1: 1150, y1: 1325, x2: 2400, y2: 1325, label: 'LINE 0' },

  // Leadline and Shunting Neck - Adjusted positioning for 100px spacing
  { id: 'leadline', type: 'line', x1: 100, y1: 700, x2: 400, y2: 700, label: 'LEADLINE' },
  { id: 'shunting-neck', type: 'line', x1: 100, y1: 937, x2: 280, y2: 937, label: 'SHUNTING NECK' },

  // Turnout ladder paths (Top half) - Updated for 100px line spacing
  // MAIN ROUTING: leadline → 201 → 202 → 203 → 205 → line 3
  { id: 'path-201-202', type: 'path', d: 'M420 700 L 560 700' }, // Connection from 201 to 202
  { id: 'path-202-203', type: 'path', d: 'M560 700 L 700 700' }, // Connection from 202 to 203
  { id: 'path-203-205', type: 'path', d: 'M700 700 L 840 700' }, // Connection from 203 to 205
  { id: 'path-205-211', type: 'path', d: 'M840 700 L 980 700' }, // Connection from 205 to new point 211
  { id: 'path-205-line3', type: 'path', d: 'M840 700 L 1150 700' }, // Connection 205 to LINE 3
  { id: 'path-211-line4', type: 'path', d: 'M980 700 L 1150 600' }, // New connection from 211 to LINE 4
  
  // Other optimized connections with 100px spacing
  { id: 'path-201-line3', type: 'path', d: 'M420 700 L 1150 700' },
  { id: 'path-203-207', type: 'path', d: 'M700 700 L 780 535' }, // From 203 to 207
  { id: 'path-207-209', type: 'path', d: 'M780 535 L 900 487' }, // From 207 to point 209
  { id: 'path-209-line6', type: 'path', d: 'M900 487 L 1150 400' }, // From point 209 to line 6
  { id: 'path-209-line5', type: 'path', d: 'M900 487 L 1150 500' }, // From point 209 to line 5
  { id: 'path-205-line2', type: 'path', d: 'M840 700 L 1150 800' },
  { id: 'path-207-208', type: 'path', d: 'M780 535 L 920 412' }, // Connection from 207 to 208
  { id: 'path-208-line7', type: 'path', d: 'M920 412 L 1150 300' },
  { id: 'path-208-210', type: 'path', d: 'M920 412 L 1000 287' }, // Connection from 208 to 210
  { id: 'path-210-line8', type: 'path', d: 'M1000 287 L 1150 200' }, // Direct connection from 210 to line 8
  { id: 'path-210-211', type: 'path', d: 'M1000 287 L 1000 212' }, // Straight upward connection from 210 to 211
  { id: 'path-211-line9', type: 'path', d: 'M1000 212 L 1150 100' }, // Turnout from 211 to line 9
  
  // Turnout ladder paths (Bottom half) - Updated for 100px spacing
  { id: 'path-200-204', type: 'path', d: 'M180 937 L 540 937' }, // Updated connection with new spacing
  { id: 'path-201-200', type: 'path', d: 'M420 700 L 180 937' }, // Line from 201 to 200
  { id: 'path-202-204', type: 'path', d: 'M560 700 L 540 937' }, // Updated connection with new spacing
  { id: 'path-204-straight', type: 'path', d: 'M540 937 L 720 937' }, // Extended straight section from 204
  { id: 'path-straight-206', type: 'path', d: 'M720 937 L 860 1050' }, // Turnout from straight section to 206
  { id: 'path-206-line1', type: 'path', d: 'M860 1050 L 1150 900' }, // Point 206 to line 1 connection
  { id: 'path-206-213', type: 'path', d: 'M860 1050 L 1000 1187' }, // From 206 down to 213
  { id: 'path-213-line0', type: 'path', d: 'M1000 1187 L 1150 1325' }, // From 213 straight to line 0
  { id: 'path-213-214', type: 'path', d: 'M1000 1187 L 1150 1025' }, // From 213 to point 214
  { id: 'path-214-sick1', type: 'path', d: 'M1150 1025 L 1800 1025' }, // From 214 to sick wagon line 1

  // Point markers - Updated for 100px line spacing
  { id: 'p200', type: 'point', x: 180, y: 937, label: '200' },
  { id: 'p201', type: 'point', x: 420, y: 700, label: '201' },
  { id: 'p202', type: 'point', x: 560, y: 700, label: '202' },
  { id: 'p203', type: 'point', x: 700, y: 700, label: '203' },
  { id: 'p204', type: 'point', x: 540, y: 937, label: '204' },
  { id: 'p205', type: 'point', x: 840, y: 700, label: '205' },
  { id: 'p211', type: 'point', x: 980, y: 700, label: '211' }, // New point 211 after 205
  { id: 'p206', type: 'point', x: 860, y: 1050, label: '206' },
  { id: 'p207', type: 'point', x: 780, y: 535, label: '207' },
  { id: 'p208', type: 'point', x: 920, y: 412, label: '208' },
  { id: 'p209', type: 'point', x: 900, y: 487, label: '209' }, // Point 209 with new spacing
  { id: 'p210', type: 'point', x: 1000, y: 287, label: '210' },
  { id: 'p213', type: 'point', x: 1000, y: 1187, label: '213' }, // Point 213 positioned between 212 and line 0
  { id: 'p214', type: 'point', x: 1150, y: 1025, label: '214' }, // Point 214 on sick wagon line 1 connection point
];

// Memoized helper component for a single track segment
const TrackSegment = memo(({ elem, isActive, isInRoute, isInSensorRoute, isDirectRoute, onClick }) => {
  // Memoize color and stroke width calculations
  const { color, strokeWidth } = useMemo(() => {
    // Priority: direct route (bright green) > sensor route (blue) > manual route (green) > active (red) > default (gray)
    const getColor = () => {
      if (isDirectRoute) return '#10b981';
      if (isInSensorRoute) return '#3b82f6';
      if (isInRoute) return '#22c55e';
      if (isActive) return '#ff6b6b';
      return '#4a5568';
    };
    
    const getStrokeWidth = () => {
      if (isDirectRoute) return '22';
      if (isInSensorRoute) return '20';
      if (isInRoute) return '18';
      if (isActive) return '15';
      return '12';
    };
    
    return { color: getColor(), strokeWidth: getStrokeWidth() };
  }, [isActive, isInRoute, isInSensorRoute, isDirectRoute]);

  const handleClick = useCallback(() => onClick(elem.id), [onClick, elem.id]);

  // Memoize sleeper generation to avoid recalculation on every render
  const sleepers = useMemo(() => {
    const sleeperArray = [];
    let x1, y1, x2, y2;
    
    if (elem.type === 'line') {
      x1 = elem.x1;
      y1 = elem.y1 + 5;
      x2 = elem.x2;
      y2 = elem.y2 + 5;
    } else if (elem.type === 'path') {
      // Parse simple path coordinates for straight lines
      const pathMatch = elem.d.match(/M(\d+)\s+(\d+)\s+L\s+(\d+)\s+(\d+)/);
      if (pathMatch) {
        x1 = parseFloat(pathMatch[1]);
        y1 = parseFloat(pathMatch[2]);
        x2 = parseFloat(pathMatch[3]);
        y2 = parseFloat(pathMatch[4]);
      } else {
        return null; // Skip complex paths
      }
    }
    
    if (x1 !== undefined && y1 !== undefined && x2 !== undefined && y2 !== undefined) {
      const length = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
      const sleeperSpacing = 30; // Closer spacing for turnouts
      const sleeperCount = Math.floor(length / sleeperSpacing);
      
      for (let i = 0; i <= sleeperCount; i++) {
        const t = i / sleeperCount;
        const x = x1 + (x2 - x1) * t;
        const y = y1 + (y2 - y1) * t;
        
        // Perpendicular sleeper lines
        const sleeperLength = elem.type === 'line' ? 20 : 16; // Shorter for turnouts
        const angle = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2;
        const sx1 = x + Math.cos(angle) * sleeperLength / 2;
        const sy1 = y + Math.sin(angle) * sleeperLength / 2;
        const sx2 = x - Math.cos(angle) * sleeperLength / 2;
        const sy2 = y - Math.sin(angle) * sleeperLength / 2;
        
        sleeperArray.push(
          <line
            key={`sleeper-${i}`}
            x1={sx1}
            y1={sy1}
            x2={sx2}
            y2={sy2}
            stroke="#8B4513"
            strokeWidth={elem.type === 'line' ? "3" : "2"}
            strokeLinecap="round"
          />
        );
      }
    }
    
    return sleeperArray;
  }, [elem]);

  // Memoize rail generation
  const rails = useMemo(() => {
    if (elem.type === 'line') {
      return (
        <>
          {/* Left rail */}
          <line
            x1={elem.x1 - 3}
            y1={elem.y1 + 5}
            x2={elem.x2 - 3}
            y2={elem.y2 + 5}
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
          />
          {/* Right rail */}
          <line
            x1={elem.x1 + 3}
            y1={elem.y1 + 5}
            x2={elem.x2 + 3}
            y2={elem.y2 + 5}
            stroke={color}
            strokeWidth="10"
            strokeLinecap="round"
          />
        </>
      );
    } else if (elem.type === 'path') {
      // Parse simple path coordinates for dual rails
      const pathMatch = elem.d.match(/M(\d+)\s+(\d+)\s+L\s+(\d+)\s+(\d+)/);
      if (pathMatch) {
        const x1 = parseFloat(pathMatch[1]);
        const y1 = parseFloat(pathMatch[2]);
        const x2 = parseFloat(pathMatch[3]);
        const y2 = parseFloat(pathMatch[4]);
        
        // Calculate perpendicular offset for dual rails
        const length = Math.sqrt((x2 - x1) ** 2 + (y2 - y1) ** 2);
        const offsetX = ((y2 - y1) / length) * 2; // Perpendicular offset
        const offsetY = -((x2 - x1) / length) * 2;
        
        return (
          <>
            {/* Left rail */}
            <line
              x1={x1 + offsetX}
              y1={y1 + offsetY}
              x2={x2 + offsetX}
              y2={y2 + offsetY}
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
            />
            {/* Right rail */}
            <line
              x1={x1 - offsetX}
              y1={y1 - offsetY}
              x2={x2 - offsetX}
              y2={y2 - offsetY}
              stroke={color}
              strokeWidth="8"
              strokeLinecap="round"
            />
          </>
        );
      } else {
        // For complex paths, use single line
        const PathComponent = elem.type;
        const pathProps = { d: elem.d };
        return (
          <PathComponent
            {...pathProps}
            stroke={color}
            strokeWidth={strokeWidth}
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      }
    }
    return null;
  }, [elem, color, strokeWidth]);

  if (elem.type === 'line' || elem.type === 'path') {
    return (
      <g onClick={handleClick} style={{ cursor: 'pointer' }}>
        {/* Railway sleepers */}
        {sleepers}
        
        {/* Railway rails */}
        {rails}
        
        {elem.label && (
          <text 
            x={elem.x1 || 100} 
            y={(elem.y1 || 0) - 10} 
            fontSize="18" 
            fill="#2d3748" 
            fontWeight="900"
          >
            {elem.label}
          </text>
        )}
        {elem.subLabel && (
          <text 
            x={elem.x2 + 20} 
            y={elem.y2 + 13} 
            fontSize="16" 
            fill="#718096"
            fontWeight="800"
          >
            {elem.subLabel}
          </text>
        )}
      </g>
    );
  }
  return null;
});

// Memoized helper component for a point marker
const PointMarker = memo(({ elem, sensorData, onSensorClick }) => {
  if (elem.type !== 'point') return null;

  const sensorInfo = sensorData[elem.id];
  const hasRecentData = useMemo(() => 
    sensorInfo && (Date.now() - sensorInfo.timestamp < 10000),
    [sensorInfo]
  );

  const handleSensorClick = useCallback(() => onSensorClick(elem.id), [onSensorClick, elem.id]);

  // Memoize triangle calculation
  const triangle = useMemo(() => 
    `${elem.x},${elem.y - 25} ${elem.x - 20},${elem.y + 15} ${elem.x + 20},${elem.y + 15}`,
    [elem.x, elem.y]
  );

  // Memoize direction arrow paths
  const directionArrow = useMemo(() => {
    if (!hasRecentData || !sensorInfo) return null;

    const { direction } = sensorInfo;
    const x = elem.x;
    const y = elem.y;

    switch (direction) {
      case 'straight':
        return (
          <path
            d={`M${x - 15},${y + 80} L${x + 15},${y + 80} M${x + 10},${y + 75} L${x + 15},${y + 80} L${x + 10},${y + 85}`}
            stroke="#22c55e"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'left':
        return (
          <path
            d={`M${x + 15},${y + 75} L${x - 15},${y + 85} M${x - 10},${y + 80} L${x - 15},${y + 85} L${x - 10},${y + 90}`}
            stroke="#f59e0b"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      case 'right':
        return (
          <path
            d={`M${x - 15},${y + 75} L${x + 15},${y + 85} M${x + 10},${y + 80} L${x + 15},${y + 85} L${x + 10},${y + 90}`}
            stroke="#8b5cf6"
            strokeWidth="4"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        );
      default:
        return null;
    }
  }, [hasRecentData, sensorInfo, elem.x, elem.y]);

  return (
    <g>
      {/* Shadow for the triangle */}
      <polygon 
        points={triangle} 
        fill="rgba(0,0,0,0.3)" 
        transform="translate(4,4)"
      />
      {/* Main triangle with sensor status color */}
      <polygon 
        points={triangle} 
        fill={hasRecentData ? "#3b82f6" : "#667eea"}
        stroke="#4c51bf"
        strokeWidth="4"
        style={{
          filter: 'drop-shadow(0 8px 16px rgba(102, 126, 234, 0.5))'
        }}
      />
      {/* Point label with enhanced styling */}
      <text 
        x={elem.x + 30} 
        y={elem.y - 25} 
        fontSize="28" 
        fill="#2d3748" 
        fontWeight="900"
        textAnchor="start"
        style={{
          textShadow: '3px 3px 6px rgba(255,255,255,0.8)',
          filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.2))'
        }}
      >
        {elem.label}
      </text>
      {/* Background circle for better visibility */}
      <circle
        cx={elem.x}
        cy={elem.y}
        r="35"
        fill={hasRecentData ? "rgba(59, 130, 246, 0.95)" : "rgba(255,255,255,0.95)"}
        stroke="#667eea"
        strokeWidth="5"
        style={{
          filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.2))',
          cursor: 'pointer'
        }}
        onClick={handleSensorClick}
      />
      {/* Centered point number */}
      <text 
        x={elem.x} 
        y={elem.y + 10} 
        fontSize="24" 
        fill={hasRecentData ? "#ffffff" : "#4c51bf"}
        fontWeight="900"
        textAnchor="middle"
        style={{ cursor: 'pointer' }}
        onClick={handleSensorClick}
      >
        {elem.label}
      </text>
      {/* Sensor status indicator with direction arrow */}
      {hasRecentData && (
        <>
          <text 
            x={elem.x} 
            y={elem.y + 60} 
            fontSize="16" 
            fill="#3b82f6" 
            fontWeight="900"
            textAnchor="middle"
          >
            📡 {sensorInfo.direction.toUpperCase()}
          </text>
          {/* Direction arrow indicator */}
          <g>
            {directionArrow}
          </g>
          {/* Movement trail indicator */}
          <circle
            cx={elem.x}
            cy={elem.y}
            r="50"
            fill="none"
            stroke="#3b82f6"
            strokeWidth="3"
            strokeDasharray="8,4"
            opacity="0.6"
            style={{
              animation: 'rotate 3s linear infinite'
            }}
          />
        </>
      )}
    </g>
  );
});

function App() {
  const [activeSegment, setActiveSegment] = useState(null);
  const [activeRoute, setActiveRoute] = useState(new Set());
  const [trainPosition, setTrainPosition] = useState(null);
  const [sensorData, setSensorData] = useState({}); // Store IoT sensor data
  const [activeSensorRoutes, setActiveSensorRoutes] = useState(new Set()); // Routes activated by sensors
  const [activeDirectRoutes, setActiveDirectRoutes] = useState(new Set()); // Direct routes (green tracks)
  const [selectedPointForSensor, setSelectedPointForSensor] = useState(null); // Point selected for sensor simulation
  const [apiConnected, setApiConnected] = useState(false);
  const [trains, setTrains] = useState({});

  // Memoize sensor data callback to prevent unnecessary re-renders
  const handleSensorDataUpdate = useCallback((activeSensors) => {
    setSensorData(activeSensors);
    
    // Update active sensor routes and direct routes based on API data
    const activeRoutes = new Set();
    const directRoutes = new Set();
    
    Object.entries(activeSensors).forEach(([pointId, data]) => {
      const directionMap = SENSOR_DIRECTION_MAPS[pointId];
      if (directionMap && directionMap[data.direction]) {
        const routePaths = directionMap[data.direction];
        
        // Check if this is a direct route to a line (contains line- in the path)
        const hasDirectLine = routePaths.some(path => path.startsWith('line-'));
        
        if (hasDirectLine) {
          // This is a direct route - make it green
          routePaths.forEach(path => directRoutes.add(path));
        } else {
          // This is a regular sensor route - make it blue
          routePaths.forEach(path => activeRoutes.add(path));
        }
      }
    });
    
    setActiveSensorRoutes(activeRoutes);
    setActiveDirectRoutes(directRoutes);
    setApiConnected(true);
  }, []);

  // Memoize train data callback
  const handleTrainDataUpdate = useCallback((activeTrains) => {
    setTrains(activeTrains);
  }, []);

  // Poll API for real-time data
  useEffect(() => {
    let sensorPolling, trainPolling;

    const startPolling = async () => {
      try {
        // Start sensor data polling
        sensorPolling = await railYardAPI.pollSensorData(handleSensorDataUpdate);

        // Start train data polling
        trainPolling = await railYardAPI.pollTrainData(handleTrainDataUpdate);

      } catch (error) {
        console.error('Failed to start API polling:', error);
        setApiConnected(false);
      }
    };

    startPolling();

    // Cleanup polling on unmount
    return () => {
      if (sensorPolling) clearInterval(sensorPolling);
      if (trainPolling) clearInterval(trainPolling);
    };
  }, [handleSensorDataUpdate, handleTrainDataUpdate]);

  // Memoized sensor data handlers for performance
  const handleSensorData = useCallback(async (pointId, direction) => {
    const directionMap = SENSOR_DIRECTION_MAPS[pointId];
    if (!directionMap || !directionMap[direction]) {
      console.log(`No route found for point ${pointId} direction ${direction}`);
      return;
    }

    try {
      // Record sensor data via API
      const response = await railYardAPI.recordSensorData(
        pointId, 
        direction, 
        `TRAIN_${Date.now().toString().slice(-4)}`, // Generate train ID
        Math.floor(Math.random() * 50) + 10 // Random speed 10-60
      );

      if (response.success) {
        console.log(`IoT Sensor API: Point ${pointId} indicates ${direction} direction`);
        
        // The polling will automatically update the UI with the new sensor data
        // No need to manually update state here as the API polling handles it
        
      } else {
        console.error('Failed to record sensor data:', response.error);
        // Fallback to local simulation if API fails
        handleLocalSensorData(pointId, direction);
      }
    } catch (error) {
      console.error('API call failed:', error);
      // Fallback to local simulation if API fails
      handleLocalSensorData(pointId, direction);
    }
  }, []);

  // Fallback local sensor simulation (when API is unavailable)
  const handleLocalSensorData = useCallback((pointId, direction) => {
    const directionMap = SENSOR_DIRECTION_MAPS[pointId];
    const routePaths = directionMap[direction];
    
    // Check if this is a direct route to a line
    const hasDirectLine = routePaths.some(path => path.startsWith('line-'));
    
    if (hasDirectLine) {
      // This is a direct route - make it bright green and keep it active
      setActiveDirectRoutes(new Set(routePaths));
      
      // Start train simulation to destination with complete route highlighting
      const fullRoute = routePaths; // Use the sensor-detected route
      simulateLocalTrainRoute('sensor-route', fullRoute);
      
      // Auto-clear direct route after train completes journey (25 seconds)
      setTimeout(() => {
        setActiveDirectRoutes(new Set());
      }, 25000);
    } else {
      // This is a regular sensor route - make it blue and keep it active
      setActiveSensorRoutes(new Set(routePaths));
      
      // Start train simulation to destination with complete route highlighting
      const fullRoute = routePaths; // Use the sensor-detected route
      simulateLocalTrainRoute('sensor-route', fullRoute);
      
      // Auto-clear sensor route after train completes journey (20 seconds)
      setTimeout(() => {
        setActiveSensorRoutes(new Set());
      }, 20000);
    }
    
    setSensorData(prev => ({
      ...prev,
      [pointId]: { direction, timestamp: Date.now() }
    }));
  }, []);
  // Optimized train simulation functions with memoization
  const simulateTrainRoute = useCallback(async (routeName) => {
    const route = ROUTE_DEFINITIONS[routeName];
    if (!route) return;

    try {
      // Activate route via API
      const trainId = `TRAIN_${Date.now().toString().slice(-4)}`;
      const response = await railYardAPI.activateRoute(routeName, trainId);
      
      if (response.success) {
        console.log(`Route activated via API: ${routeName} for ${trainId}`);
        
        // Set local route for immediate visual feedback
        setActiveRoute(new Set(route));
        setTrainPosition(route[0]);

        // Animate train movement along the route - stop only at sensor-active points
        let currentIndex = 0;
        const moveToNextPoint = async () => {
          currentIndex++;
          if (currentIndex < route.length) {
            const newPosition = route[currentIndex];
            setTrainPosition(newPosition);
            
            // Update train position via API
            await railYardAPI.updateTrainPosition(
              trainId,
              newPosition,
              0, // Stop at sensor points only
              'forward',
              route[route.length - 1] // Final destination
            );
            
            // Check if this is a point with active sensor - only stop if sensor detected
            const element = TRACK_ELEMENTS.find(elem => elem.id === newPosition);
            const isPoint = element && element.type === 'point';
            const hasSensor = sensorData[newPosition] && (Date.now() - sensorData[newPosition].timestamp < 10000);
            const shouldStop = isPoint && hasSensor;
            const stopDuration = shouldStop ? 2000 : 500; // 2 seconds at sensor points, 0.5 second otherwise
            
            console.log(`Train ${trainId} ${shouldStop ? 'stopped at sensor point' : 'passing through'} ${newPosition}`);
            
            // Continue to next point after delay
            setTimeout(moveToNextPoint, stopDuration);
          } else {
            // Train has reached final destination (tipler/line)
            const finalDestination = route[route.length - 1];
            console.log(`🎯 Train ${trainId} arrived at final destination: ${finalDestination}`);
            
            // Mark train as arrived
            await railYardAPI.updateTrainInfo(trainId, {
              speed: 0,
              status: 'arrived'
            });
            
            // Deactivate route after completion
            await railYardAPI.deactivateRoute(routeName);
            
            // Keep the route highlighted for 5 more seconds after arrival to show completion
            setTimeout(() => {
              setActiveRoute(new Set());
              setTrainPosition(null);
              console.log(`✅ Route cleared - train ${trainId} journey complete to ${finalDestination}`);
            }, 5000); // 5 seconds after reaching tipler
          }
        };
        
        // Start movement after 1 second
        setTimeout(moveToNextPoint, 1000);
        
      } else {
        console.error('Failed to activate route:', response.error);
        // Fallback to local simulation
        simulateLocalTrainRoute(routeName);
      }
    } catch (error) {
      console.error('API call failed:', error);
      // Fallback to local simulation
      simulateLocalTrainRoute(routeName);
    }
  }, [sensorData]);

  // Fallback local train simulation (when API is unavailable)
  const simulateLocalTrainRoute = useCallback((routeName, customRoute = null) => {
    const route = customRoute || ROUTE_DEFINITIONS[routeName];
    if (!route) return;

    // Keep the complete route highlighted throughout the journey
    setActiveRoute(new Set(route));
    setTrainPosition(route[0]);

    // Animate train movement along the route - stop only at sensor-active points
    let currentIndex = 0;
    const moveToNextPoint = () => {
      currentIndex++;
      if (currentIndex < route.length) {
        const newPosition = route[currentIndex];
        setTrainPosition(newPosition);
        
        // Check if this is a point with active sensor - only stop if sensor detected
        const element = TRACK_ELEMENTS.find(elem => elem.id === newPosition);
        const isPoint = element && element.type === 'point';
        const hasSensor = sensorData[newPosition] && (Date.now() - sensorData[newPosition].timestamp < 10000);
        const shouldStop = isPoint && hasSensor;
        const stopDuration = shouldStop ? 2000 : 500; // 2 seconds at sensor points, 0.5 second otherwise
        
        console.log(`Train ${shouldStop ? 'stopped at sensor point' : 'passing through'} ${newPosition}`);
        
        // Continue to next point after delay
        setTimeout(moveToNextPoint, stopDuration);
      } else {
        // Train has reached final destination (tipler/line)
        const finalDestination = route[route.length - 1];
        console.log(`🎯 Train arrived at final destination: ${finalDestination}`);
        
        // Keep the route highlighted for 5 more seconds after arrival to show completion
        setTimeout(() => {
          setActiveRoute(new Set());
          setTrainPosition(null);
          console.log(`✅ Route cleared - train journey complete to ${finalDestination}`);
        }, 5000); // 5 seconds after reaching tipler
      }
    };
    
    // Start movement after 1 second
    setTimeout(moveToNextPoint, 1000);
  }, [sensorData]);

  // Memoized function to get train position coordinates
  const getTrainPosition = useCallback((elementId) => {
    const element = TRACK_ELEMENTS.find(elem => elem.id === elementId);
    if (!element) return { x: 0, y: 0 };

    if (element.type === 'line') {
      // Return start position of line
      return { x: element.x1, y: element.y1 };
    } else if (element.type === 'path') {
      // Parse path to get start position
      const pathMatch = element.d.match(/M(\d+)\s+(\d+)/);
      if (pathMatch) {
        return { x: parseFloat(pathMatch[1]), y: parseFloat(pathMatch[2]) };
      }
    } else if (element.type === 'point') {
      return { x: element.x, y: element.y };
    }
    return { x: 0, y: 0 };
  }, []);

  // Memoized event handlers for performance
  const handleSegmentClick = useCallback((id) => {
    setActiveSegment(id);
  }, []);

  const handleSensorClick = useCallback((pointId) => {
    setSelectedPointForSensor(pointId);
  }, []);

  const simulateSensorDirection = useCallback((pointId, direction) => {
    handleSensorData(pointId, direction);
    setSelectedPointForSensor(null);
  }, [handleSensorData]);

  // Memoized filtered track elements for performance
  const { lineAndPathElements, pointElements } = useMemo(() => {
    const lines = TRACK_ELEMENTS.filter(elem => elem.type === 'line' || elem.type === 'path');
    const points = TRACK_ELEMENTS.filter(elem => elem.type === 'point');
    return { lineAndPathElements: lines, pointElements: points };
  }, []);

  // Memoized sensor data for popup
  const availableSensorDirections = useMemo(() => {
    if (!selectedPointForSensor) return [];
    return Object.keys(SENSOR_DIRECTION_MAPS[selectedPointForSensor] || {});
  }, [selectedPointForSensor]);

  // Memoized filtered sensor data for control panel
  const filteredSensorData = useMemo(() => {
    return Object.entries(sensorData).filter(([pointId, data]) => {
      return apiConnected || (Date.now() - data.timestamp < 10000);
    });
  }, [sensorData, apiConnected]);

  return (
    <div style={{
      width: "100vw",
      height: "100vh",
      background: "#ffffff",
      display: "flex",
      flexDirection: "column",
      fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
      margin: 0,
      padding: 0,
      overflow: "auto",
      position: "relative"
    }}>
        {/* Add CSS animations for direction indicators */}
        <style>{`
          @keyframes rotate {
            0% { transform: rotate(0deg); }
            100% { transform: rotate(360deg); }
          }
          
          @keyframes pulse {
            0%, 100% { opacity: 0.6; }
            50% { opacity: 1; }
          }
          
          .direction-indicator {
            animation: pulse 2s ease-in-out infinite;
          }
          
          .movement-trail {
            animation: rotate 3s linear infinite;
          }
        `}</style>
        <h1 style={{
          margin: "10px 0",
          color: "#2d3748",
          fontSize: "36px",
          fontWeight: "900",
          textAlign: "center",
          textShadow: "2px 2px 4px rgba(0,0,0,0.1)",
          background: "linear-gradient(45deg, #667eea, #764ba2)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          letterSpacing: "2px",
          height: "60px",
          lineHeight: "60px"
        }}>
          🚂 Adani Rail Yard - Track Layout
        </h1>

        <svg
          width="100%"
          height="calc(100vh - 120px)"
          viewBox="0 0 2600 1500"
          preserveAspectRatio="xMidYMid meet"
          style={{
            background: "#ffffff",
            flex: 1,
            maxWidth: "100%",
            display: "block",
            margin: "0 auto"
          }}
        >
        <g>
          {lineAndPathElements.map((elem) => (
            <TrackSegment
              key={elem.id}
              elem={elem}
              isActive={elem.id === activeSegment}
              isInRoute={activeRoute.has(elem.id)}
              isInSensorRoute={activeSensorRoutes.has(elem.id)}
              isDirectRoute={activeDirectRoutes.has(elem.id)}
              onClick={handleSegmentClick}
            />
          ))}
          {pointElements.map((elem) => (
            <PointMarker 
              key={elem.id} 
              elem={elem} 
              sensorData={sensorData}
              onSensorClick={handleSensorClick}
            />
          ))}
          
          {/* Train marker */}
          {trainPosition && (
            <circle
              cx={getTrainPosition(trainPosition).x}
              cy={getTrainPosition(trainPosition).y}
              r="15"
              fill="#ff6b6b"
              stroke="#ffffff"
              strokeWidth="3"
              style={{
                filter: 'drop-shadow(0 4px 8px rgba(255, 107, 107, 0.5))'
              }}
            >
              <animate
                attributeName="r"
                values="15;20;15"
                dur="1s"
                repeatCount="indefinite"
              />
            </circle>
          )}
        </g>
        </svg>
        
        {/* IoT Sensor Simulation Popup */}
        {selectedPointForSensor && (
          <div style={{
            position: "fixed",
            top: "50%",
            left: "50%",
            transform: "translate(-50%, -50%)",
            background: "rgba(255, 255, 255, 0.98)",
            padding: "25px",
            borderRadius: "20px",
            boxShadow: "0 8px 32px rgba(0,0,0,0.3)",
            zIndex: 2000,
            minWidth: "300px",
            border: "3px solid #3b82f6"
          }}>
            <h3 style={{ 
              margin: "0 0 20px 0", 
              color: "#1e40af", 
              fontSize: "20px",
              fontWeight: "900",
              textAlign: "center"
            }}>
              📡 IoT Sensor at Point {selectedPointForSensor.replace('p', '')}
            </h3>
            <p style={{ 
              margin: "0 0 20px 0", 
              color: "#374151", 
              fontSize: "16px",
              textAlign: "center"
            }}>
              Select train direction detected by sensor:
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {availableSensorDirections.map(direction => (
                <button 
                  key={direction}
                  onClick={() => simulateSensorDirection(selectedPointForSensor, direction)}
                  style={{
                    padding: "12px 20px",
                    background: direction === 'straight' ? "#22c55e" : (direction === 'left' ? "#f59e0b" : "#8b5cf6"),
                    color: "white",
                    border: "none",
                    borderRadius: "12px",
                    fontSize: "16px",
                    fontWeight: "700",
                    cursor: "pointer",
                    textTransform: "capitalize"
                  }}
                >
                  🚂 {direction.toUpperCase()} Direction
                </button>
              ))}
              <button 
                onClick={() => setSelectedPointForSensor(null)}
                style={{
                  padding: "12px 20px",
                  background: "#6b7280",
                  color: "white",
                  border: "none",
                  borderRadius: "12px",
                  fontSize: "16px",
                  fontWeight: "700",
                  cursor: "pointer"
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Unified Railway Control Panel */}
        <div style={{
          position: "fixed",
          top: "80px",
          left: "20px",
          background: apiConnected ? "rgba(59, 130, 246, 0.95)" : "rgba(239, 68, 68, 0.95)",
          padding: "15px",
          borderRadius: "15px",
          boxShadow: "0 4px 15px rgba(0,0,0,0.2)",
          zIndex: 1000,
          minWidth: "320px",
          maxWidth: "400px",
          color: "white",
          maxHeight: "calc(100vh - 200px)",
          overflowY: "auto"
        }}>
          {/* Header Section */}
          <div style={{ marginBottom: "15px" }}>
            <h3 style={{ 
              margin: "0 0 8px 0", 
              color: "white", 
              fontSize: "18px",
              fontWeight: "900"
            }}>
              � Railway Control Center {apiConnected ? '🟢' : '🔴'}
            </h3>
            <p style={{ 
              margin: "0 0 8px 0", 
              fontSize: "13px",
              opacity: 0.9
            }}>
              {apiConnected ? 'Connected to API - Real-time data' : 'API Offline - Local simulation'}
            </p>
            <p style={{ 
              margin: "0", 
              fontSize: "11px",
              opacity: 0.8
            }}>
              🟢 Direct | 🔵 Via Points | ➡️ Direction | Click points to simulate
            </p>
          </div>

          {/* Current Selection */}
          {(activeSegment || trainPosition) && (
            <div style={{
              padding: "10px",
              background: "rgba(255,255,255,0.15)",
              borderRadius: "10px",
              marginBottom: "15px",
              border: "2px solid rgba(255,255,255,0.3)"
            }}>
              <div style={{ fontSize: "14px", fontWeight: "800", marginBottom: "5px", color: "#fbbf24" }}>
                📍 Current Status
              </div>
              {activeSegment && (
                <div style={{ fontSize: "13px", fontWeight: "600" }}>
                  Selected: <span style={{ color: "#22c55e", fontWeight: "800" }}>{activeSegment.toUpperCase()}</span>
                </div>
              )}
              {trainPosition && (
                <div style={{ fontSize: "13px", fontWeight: "600", marginTop: activeSegment ? "3px" : "0" }}>
                  🚂 Train at: <span style={{ color: "#fbbf24", fontWeight: "800" }}>{trainPosition.toUpperCase()}</span>
                </div>
              )}
            </div>
          )}

          {/* Active Sensors Section */}
          <div style={{ marginBottom: Object.keys(trains).length > 0 ? "15px" : "0" }}>
            <h4 style={{ 
              margin: "0 0 10px 0", 
              color: "white", 
              fontSize: "16px",
              fontWeight: "800"
            }}>
              📡 Active Sensors ({filteredSensorData.length})
            </h4>
          {filteredSensorData.length === 0 ? (
            <div style={{ 
              padding: "10px", 
              background: "rgba(255,255,255,0.2)", 
              borderRadius: "8px",
              fontSize: "14px",
              textAlign: "center"
            }}>
              No active sensors
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
              {filteredSensorData.map(([pointId, data]) => {
                // Check if this is a direct route
                const directionMap = SENSOR_DIRECTION_MAPS[pointId];
                const routePaths = directionMap && directionMap[data.direction] ? directionMap[data.direction] : [];
                const isDirectRoute = routePaths.some(path => path.startsWith('line-'));
                
                return (
                  <div key={pointId} style={{
                    padding: "8px 12px",
                    background: isDirectRoute ? "rgba(16, 185, 129, 0.3)" : "rgba(255,255,255,0.2)",
                    borderRadius: "8px",
                    fontSize: "14px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    border: isDirectRoute ? "2px solid #10b981" : "none"
                  }}>
                    <span>Point {pointId.replace('p', '')}</span>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "end" }}>
                      <span style={{ fontWeight: "900" }}>
                        {isDirectRoute ? '�' : '🔵'} {data.direction.toUpperCase()}
                      </span>
                      {isDirectRoute && (
                        <span style={{ fontSize: "10px", color: "#10b981", fontWeight: "800" }}>
                          DIRECT TO LINE
                        </span>
                      )}
                      {data.train_id && (
                        <span style={{ fontSize: "10px", opacity: 0.8 }}>
                          🚂 {data.train_id}
                        </span>
                      )}
                      {data.speed && (
                        <span style={{ fontSize: "10px", opacity: 0.8 }}>
                          ⚡ {data.speed} km/h
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
          </div>
          
          {/* Active Trains Section */}
          {Object.keys(trains).length > 0 && (
            <div>
              <hr style={{ margin: "15px 0", border: "1px solid rgba(255,255,255,0.3)" }} />
              <h4 style={{ 
                margin: "0 0 10px 0", 
                color: "white", 
                fontSize: "16px",
                fontWeight: "800"
              }}>
                🚂 Active Trains ({Object.keys(trains).length})
              </h4>
              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                {Object.entries(trains).map(([trainId, trainData]) => (
                  <div key={trainId} style={{
                    padding: "6px 10px",
                    background: "rgba(255,255,255,0.15)",
                    borderRadius: "6px",
                    fontSize: "12px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center"
                  }}>
                    <span style={{ fontWeight: "700" }}>{trainId}</span>
                    <div style={{ display: "flex", flexDirection: "column", alignItems: "end" }}>
                      <span>{trainData.line}</span>
                      <span style={{ opacity: 0.8 }}>
                        {trainData.speed} km/h • {trainData.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
    </div>
  );
}

export default App;

