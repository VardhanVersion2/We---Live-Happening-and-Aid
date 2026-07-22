# Deployment & Backend Hosting Guide

This application is built with a Full-Stack architecture using React + Vite on the frontend and Express + SQLite on the backend.

## Architecture Overview
- **Frontend**: React, Tailwind CSS, Leaflet Maps
- **Backend**: Express.js server (`server.ts`) with `node:sqlite` for local database persistence.
- **Database**: SQLite (stored locally as `geoaid.db`). SQLite provides a highly robust, zero-configuration local database that doesn't require setting up a separate database server.

## How to Deploy

### Option 1: Deploy to Google Cloud Run (Recommended)
Cloud Run is perfect for containerized applications like this one.

1. **Prerequisites**: Install the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install).
2. **Build the container**:
   The app handles both frontend and backend on port 3000.
3. **Deploy command**:
   ```bash
   gcloud run deploy geoaid-app --source . --port 3000 --allow-unauthenticated
   ```
   *Note: Cloud Run provides ephemeral storage by default. If you need the `geoaid.db` SQLite database to persist across container restarts, you should mount a **Cloud Storage FUSE** volume or switch to Cloud SQL (PostgreSQL).*

### Option 2: Deploying to a VPS (DigitalOcean, AWS EC2, etc.)
If you want persistent local storage without cloud complexity, a simple VPS is great.

1. **Clone the repo** onto your server.
2. **Install dependencies**: `npm install`
3. **Build the app**: `npm run build`
4. **Start the app with PM2** (to keep it running in the background):
   ```bash
   npm install -g pm2
   pm2 start "npm start" --name "geoaid-server"
   ```

## Scaling for High Concurrency (10,000+ Users)
While the current `sqlite` setup works exceptionally well for small to medium deployments, it may face write-locks if 10,000 users are concurrently sending SOS events and location updates.

To scale the application to support **10,000+ simultaneous users**, consider the following infrastructure optimizations:

1. **Migrate to PostgreSQL (Cloud SQL)**: Replace the local SQLite file with a Google Cloud SQL instance. This provides concurrent write handling, automatic backups, and high availability.
2. **Implement Caching (Redis/Memorystore)**: Offload the frequent `/api/location` updates (which happen every 20 seconds per user) to an in-memory datastore like Redis.
3. **Use WebSockets (Socket.io) or Server-Sent Events (SSE)**: Instead of the client polling for active SOS notifications, push them from the server instantly. This will drastically reduce HTTP overhead and database reads.

### Switching to a Cloud Database
Currently, the app uses `node:sqlite`. You can provision a Cloud SQL database and use an ORM like Drizzle to connect it to `server.ts`. The SQLite syntax in `server.ts` uses basic SQL statements, which can be easily adapted to a PostgreSQL driver (like `pg`) with minimal changes.

## Environment Variables
If you integrate external services (like Google Maps API or real push notification services), add them to a `.env` file in the root directory and ensure they are provided to your deployment environment.
