import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { v4 as uuidv4 } from "uuid";
import { DatabaseSync } from "node:sqlite";

// Setup database
const db = new DatabaseSync('geoaid.db');

db.exec(`
  CREATE TABLE IF NOT EXISTS resources (
    id TEXT PRIMARY KEY,
    type TEXT,
    name TEXT,
    latitude REAL,
    longitude REAL,
    availability TEXT,
    lastUpdated TEXT
  );
  
  CREATE TABLE IF NOT EXISTS distributions (
    id TEXT PRIMARY KEY,
    providerName TEXT,
    message TEXT,
    latitude REAL,
    longitude REAL,
    timestamp INTEGER
  );

  CREATE TABLE IF NOT EXISTS sos_events (
    id TEXT PRIMARY KEY,
    deviceId TEXT,
    username TEXT,
    type TEXT,
    message TEXT,
    latitude REAL,
    longitude REAL,
    timestamp INTEGER
  );

  CREATE TABLE IF NOT EXISTS active_users (
    deviceId TEXT PRIMARY KEY,
    timestamp INTEGER
  );

  CREATE TABLE IF NOT EXISTS globe_messages (
    id TEXT PRIMARY KEY,
    username TEXT,
    message TEXT,
    latitude REAL,
    longitude REAL,
    reactions TEXT,
    timestamp INTEGER
  );
`);

try {
  db.exec("ALTER TABLE sos_events ADD COLUMN message TEXT;");
} catch (e) {
  // Column might already exist
}

// Seed data if empty
const countStmt = db.prepare("SELECT COUNT(*) as count FROM resources");
const row = countStmt.get() as { count: number };
if (row && row.count === 0) {
  const insertStmt = db.prepare("INSERT INTO resources VALUES (?, ?, ?, ?, ?, ?, ?)");
  insertStmt.run('1', 'medical', 'City Hospital', 37.425, -122.085, 'High', '10 mins ago');
  insertStmt.run('2', 'medical', 'First Aid Post', 37.418, -122.079, 'Medium', '2 mins ago');
}

// Haversine formula for distance in km
function getDistanceInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.get('/api/resources', (req, res) => {
    const { type } = req.query;
    try {
      const query = type ? `SELECT * FROM resources WHERE type = ?` : `SELECT * FROM resources`;
      const stmt = db.prepare(query);
      const rows = type ? stmt.all(type as string) : stmt.all();
      res.json(rows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/distributions', (req, res) => {
    try {
      const stmt = db.prepare("SELECT * FROM distributions ORDER BY timestamp DESC");
      const rows = stmt.all() as any[];
      const now = Date.now();
      const formattedRows = rows.map(r => ({
        ...r,
        timestamp: Math.floor((now - r.timestamp) / 60000) + ' mins ago'
      }));
      res.json(formattedRows);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/distributions', (req, res) => {
    const { message, lat, lng, username } = req.body;
    const newDist = {
      id: uuidv4(),
      providerName: username,
      message,
      latitude: lat,
      longitude: lng,
      timestamp: Date.now()
    };
    try {
      const stmt = db.prepare("INSERT INTO distributions VALUES (?, ?, ?, ?, ?, ?)");
      stmt.run(newDist.id, newDist.providerName, newDist.message, newDist.latitude, newDist.longitude, newDist.timestamp);
      res.status(201).json({ ...newDist, timestamp: 'Just now' });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/location', (req, res) => {
    const { deviceId } = req.body;
    if (deviceId) {
      try {
        const stmt = db.prepare("INSERT INTO active_users (deviceId, timestamp) VALUES (?, ?) ON CONFLICT(deviceId) DO UPDATE SET timestamp=excluded.timestamp");
        stmt.run(deviceId, Date.now());
      } catch (err) {
        console.error(err);
      }
    }
    res.status(200).json({ success: true });
  });

  app.post('/api/sos', (req, res) => {
    const event = {
      id: uuidv4(),
      ...req.body,
      timestamp: Date.now()
    };
    try {
      const stmt = db.prepare("INSERT INTO sos_events (id, deviceId, username, type, message, latitude, longitude, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
      stmt.run(event.id, event.deviceId, event.username, event.type, event.message || '', event.latitude, event.longitude, event.timestamp);
      res.status(200).json({ success: true, id: event.id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.get('/api/live-users', (req, res) => {
    const twoMinsAgo = Date.now() - 120000;
    try {
      const stmt = db.prepare("SELECT COUNT(*) as count FROM active_users WHERE timestamp > ?");
      const row = stmt.get(twoMinsAgo) as { count: number };
      res.json({ count: Math.max(1, row?.count || 1) });
    } catch (err) {
      res.json({ count: 1 });
    }
  });

  app.get('/api/notifications', (req, res) => {
    const { lat, lng } = req.query;
    if (!lat || !lng) return res.json([]);
    
    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    const fifteenMinsAgo = Date.now() - (15 * 60 * 1000);

    try {
      const stmt = db.prepare("SELECT * FROM sos_events WHERE timestamp > ?");
      const rows = stmt.all(fifteenMinsAgo) as any[];
      
      const recentSos = rows.filter(event => {
        const distance = getDistanceInKm(userLat, userLng, event.latitude, event.longitude);
        return distance <= 1.0;
      });

      const notifications = recentSos.map(event => ({
        id: event.id,
        type: 'SOS',
        message: event.message ? `SOS (${event.type}) by ${event.username}: ${event.message}` : `Emergency SOS (${event.type}) triggered nearby by ${event.username}`,
        distance: `${(getDistanceInKm(userLat, userLng, event.latitude, event.longitude) * 1000).toFixed(0)}m`,
        latitude: event.latitude,
        longitude: event.longitude,
        timestamp: new Date(event.timestamp).toLocaleTimeString()
      }));

      res.json(notifications);
    } catch (err) {
      res.json([]);
    }
  });

  app.get('/api/heatmap', (req, res) => {
    try {
      const data: any[] = [];
      
      const sosStmt = db.prepare("SELECT latitude, longitude FROM sos_events");
      const sosRows = sosStmt.all() as any[];
      sosRows.forEach(row => data.push({ lat: row.latitude, lng: row.longitude, weight: 3, type: 'sos' }));

      const resStmt = db.prepare("SELECT latitude, longitude FROM resources");
      const resRows = resStmt.all() as any[];
      resRows.forEach(row => data.push({ lat: row.latitude, lng: row.longitude, weight: 2, type: 'supply' }));

      const distStmt = db.prepare("SELECT latitude, longitude FROM distributions");
      const distRows = distStmt.all() as any[];
      distRows.forEach(row => data.push({ lat: row.latitude, lng: row.longitude, weight: 2, type: 'supply' }));

      // Add mock user density
      const userDensity = Array.from({ length: 40 }).map(() => ({
        lat: 37.42 + (Math.random() - 0.5) * 0.05,
        lng: -122.08 + (Math.random() - 0.5) * 0.05,
        weight: Math.random() * 1.5 + 0.5,
        type: 'user'
      }));
      data.push(...userDensity);

      res.json(data);
    } catch (err) {
      const heatmapData = Array.from({ length: 50 }).map(() => ({
        lat: 37.42 + (Math.random() - 0.5) * 0.05,
        lng: -122.08 + (Math.random() - 0.5) * 0.05,
        weight: Math.random() * 2 + 1,
        type: 'general'
      }));
      res.json(heatmapData);
    }
  });

  app.get('/api/globe-messages', (req, res) => {
    try {
      const stmt = db.prepare("SELECT * FROM globe_messages ORDER BY timestamp DESC LIMIT 100");
      const rows = stmt.all() as any[];
      const messages = rows.map(row => ({
        ...row,
        reactions: JSON.parse(row.reactions || '{}')
      }));
      res.json(messages);
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/globe-messages', express.json(), (req, res) => {
    const { username, message, latitude, longitude } = req.body;
    const id = uuidv4();
    const timestamp = Date.now();
    try {
      const stmt = db.prepare("INSERT INTO globe_messages (id, username, message, latitude, longitude, reactions, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?)");
      stmt.run(id, username, message, latitude, longitude, '{}', timestamp);
      res.status(200).json({ success: true, id });
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  app.post('/api/globe-messages/:id/react', express.json(), (req, res) => {
    const { id } = req.params;
    const { emoji } = req.body;
    try {
      const stmt = db.prepare("SELECT reactions FROM globe_messages WHERE id = ?");
      const row = stmt.get(id) as any;
      if (row) {
        const reactions = JSON.parse(row.reactions || '{}');
        reactions[emoji] = (reactions[emoji] || 0) + 1;
        const updateStmt = db.prepare("UPDATE globe_messages SET reactions = ? WHERE id = ?");
        updateStmt.run(JSON.stringify(reactions), id);
        res.status(200).json({ success: true });
      } else {
        res.status(404).json({ error: 'Not found' });
      }
    } catch (err: any) {
      res.status(500).json({ error: err.message });
    }
  });

  // Vite middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
