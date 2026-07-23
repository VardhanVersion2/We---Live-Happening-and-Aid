import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { v4 as uuidv4 } from "uuid";
import { initDb, pool } from "./db.ts";

function getDistanceInKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

async function startServer(): Promise<void> {
  await initDb();

  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json());

  app.get("/api/resources", async (req, res) => {
    const { type } = req.query;
    try {
      const result = type
        ? await pool.query("SELECT * FROM resources WHERE type = $1", [
            type as string,
          ])
        : await pool.query("SELECT * FROM resources");
      res.json(result.rows);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.get("/api/distributions", async (_req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM distributions ORDER BY timestamp DESC"
      );
      const now = Date.now();
      const formattedRows = result.rows.map((row) => ({
        ...row,
        timestamp: `${Math.floor((now - Number(row.timestamp)) / 60000)} mins ago`,
      }));
      res.json(formattedRows);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.post("/api/distributions", async (req, res) => {
    const { message, lat, lng, username } = req.body;
    const newDist = {
      id: uuidv4(),
      providerName: username,
      message,
      latitude: lat,
      longitude: lng,
      timestamp: Date.now(),
    };
    try {
      await pool.query(
        `INSERT INTO distributions (id, "providerName", message, latitude, longitude, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6)`,
        [
          newDist.id,
          newDist.providerName,
          newDist.message,
          newDist.latitude,
          newDist.longitude,
          newDist.timestamp,
        ]
      );
      res.status(201).json({ ...newDist, timestamp: "Just now" });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.post("/api/location", async (req, res) => {
    const { deviceId } = req.body;
    if (deviceId) {
      try {
        await pool.query(
          `INSERT INTO active_users ("deviceId", timestamp)
           VALUES ($1, $2)
           ON CONFLICT ("deviceId") DO UPDATE SET timestamp = EXCLUDED.timestamp`,
          [deviceId, Date.now()]
        );
      } catch (err) {
        console.error(err);
      }
    }
    res.status(200).json({ success: true });
  });

  app.post("/api/sos", async (req, res) => {
    const event = {
      id: uuidv4(),
      ...req.body,
      timestamp: Date.now(),
    };
    try {
      await pool.query(
        `INSERT INTO sos_events (id, "deviceId", username, type, message, latitude, longitude, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          event.id,
          event.deviceId,
          event.username,
          event.type,
          event.message || "",
          event.latitude,
          event.longitude,
          event.timestamp,
        ]
      );
      res.status(200).json({ success: true, id: event.id });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.get("/api/live-users", async (_req, res) => {
    const twoMinsAgo = Date.now() - 120000;
    try {
      const result = await pool.query<{ count: string }>(
        "SELECT COUNT(*)::text AS count FROM active_users WHERE timestamp > $1",
        [twoMinsAgo]
      );
      const count = Number(result.rows[0]?.count ?? 0);
      res.json({ count: Math.max(1, count) });
    } catch {
      res.json({ count: 1 });
    }
  });

  app.get("/api/notifications", async (req, res) => {
    const { lat, lng } = req.query;
    if (!lat || !lng) {
      res.json([]);
      return;
    }

    const userLat = parseFloat(lat as string);
    const userLng = parseFloat(lng as string);
    const fifteenMinsAgo = Date.now() - 15 * 60 * 1000;

    try {
      const result = await pool.query(
        "SELECT * FROM sos_events WHERE timestamp > $1",
        [fifteenMinsAgo]
      );

      const recentSos = result.rows.filter((event) => {
        const distance = getDistanceInKm(
          userLat,
          userLng,
          Number(event.latitude),
          Number(event.longitude)
        );
        return distance <= 1.0;
      });

      const notifications = recentSos.map((event) => ({
        id: event.id,
        type: "SOS",
        message: event.message
          ? `SOS (${event.type}) by ${event.username}: ${event.message}`
          : `Emergency SOS (${event.type}) triggered nearby by ${event.username}`,
        distance: `${(getDistanceInKm(userLat, userLng, Number(event.latitude), Number(event.longitude)) * 1000).toFixed(0)}m`,
        latitude: event.latitude,
        longitude: event.longitude,
        timestamp: new Date(Number(event.timestamp)).toLocaleTimeString(),
      }));

      res.json(notifications);
    } catch {
      res.json([]);
    }
  });

  app.get("/api/heatmap", async (_req, res) => {
    try {
      const data: {
        lat: number;
        lng: number;
        weight: number;
        type: string;
      }[] = [];

      const sosResult = await pool.query(
        "SELECT latitude, longitude FROM sos_events"
      );
      for (const row of sosResult.rows) {
        data.push({
          lat: Number(row.latitude),
          lng: Number(row.longitude),
          weight: 3,
          type: "sos",
        });
      }

      const resResult = await pool.query(
        "SELECT latitude, longitude FROM resources"
      );
      for (const row of resResult.rows) {
        data.push({
          lat: Number(row.latitude),
          lng: Number(row.longitude),
          weight: 2,
          type: "supply",
        });
      }

      const distResult = await pool.query(
        "SELECT latitude, longitude FROM distributions"
      );
      for (const row of distResult.rows) {
        data.push({
          lat: Number(row.latitude),
          lng: Number(row.longitude),
          weight: 2,
          type: "supply",
        });
      }

      const userDensity = Array.from({ length: 40 }).map(() => ({
        lat: 37.42 + (Math.random() - 0.5) * 0.05,
        lng: -122.08 + (Math.random() - 0.5) * 0.05,
        weight: Math.random() * 1.5 + 0.5,
        type: "user",
      }));
      data.push(...userDensity);

      res.json(data);
    } catch {
      const heatmapData = Array.from({ length: 50 }).map(() => ({
        lat: 37.42 + (Math.random() - 0.5) * 0.05,
        lng: -122.08 + (Math.random() - 0.5) * 0.05,
        weight: Math.random() * 2 + 1,
        type: "general",
      }));
      res.json(heatmapData);
    }
  });

  app.get("/api/globe-messages", async (_req, res) => {
    try {
      const result = await pool.query(
        "SELECT * FROM globe_messages ORDER BY timestamp DESC LIMIT 100"
      );
      const messages = result.rows.map((row) => ({
        ...row,
        timestamp: Number(row.timestamp),
        reactions: JSON.parse((row.reactions as string) || "{}"),
      }));
      res.json(messages);
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.post("/api/globe-messages", async (req, res) => {
    const { username, message, latitude, longitude } = req.body;
    const id = uuidv4();
    const timestamp = Date.now();
    try {
      await pool.query(
        `INSERT INTO globe_messages (id, username, message, latitude, longitude, reactions, timestamp)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [id, username, message, latitude, longitude, "{}", timestamp]
      );
      res.status(200).json({ success: true, id });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  app.post("/api/globe-messages/:id/react", async (req, res) => {
    const { id } = req.params;
    const { emoji } = req.body;
    try {
      const result = await pool.query(
        "SELECT reactions FROM globe_messages WHERE id = $1",
        [id]
      );
      const row = result.rows[0];
      if (row) {
        const reactions = JSON.parse((row.reactions as string) || "{}");
        reactions[emoji] = (reactions[emoji] || 0) + 1;
        await pool.query(
          "UPDATE globe_messages SET reactions = $1 WHERE id = $2",
          [JSON.stringify(reactions), id]
        );
        res.status(200).json({ success: true });
      } else {
        res.status(404).json({ error: "Not found" });
      }
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
