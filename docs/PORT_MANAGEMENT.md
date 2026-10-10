# Automatic Port Management System

This document describes the automatic port management system implemented in Endzone Simulator, inspired by the AutoMaker project.

## Overview

Endzone Simulator uses an intelligent port management system that:

1. Automatically detects if required ports are available
2. Finds the next available port if default ports are in use
3. Persists the chosen port for subsequent runs

## Port Configuration

### Default Ports

| Service                 | Default Port | Range     |
| ----------------------- | ------------ | --------- |
| Site and game (Next.js) | 3000         | —         |
| Backend (API)           | 3001         | 3001-3200 |

The game is served by the site's app under `/jogar`. Only the backend searches for a free port.

### How Ports Are Selected

1. **First Attempt**: Use the backend's default port, 3001
2. **Check Availability**: Verify if the port is already in use
3. **Auto-Search**: If busy, increment port number and check again (up to 100 attempts)
4. **Persistence**: Save chosen port to `.endzone-port` file for future reference

## File-Based Port Discovery

### Port File (`.endzone-port`)

When the backend starts, it saves the chosen port to a file called `.endzone-port` in the project root. This file:

- Contains the currently used backend port number
- Is automatically created/updated on each server start
- Is cleaned up when the server shuts down gracefully
- Allows frontend applications to discover the backend URL

### Backend API Endpoint

The backend exposes a port discovery endpoint:

```
GET /api/port
```

Response:

```json
{
  "success": true,
  "data": {
    "port": 3001,
    "url": "http://localhost:3001",
    "apiUrl": "http://localhost:3001/api"
  }
}
```

## Usage Modes

### 1. Web Browser Mode

Open the game at `http://localhost:3000/jogar` and the site at `http://localhost:3000`.

**Commands:**

```bash
yarn dev
```

## Port Management Utilities

### Shared Package Utilities

Located in `packages/shared/src/utils/port-discovery.ts`:

```typescript
// Read port from file (Node.js environment)
import {
  readPortFromFile,
  getBackendPort,
  getBackendUrl,
} from '@endzone/shared/utils/port-discovery';

// Browser environment (fetches from API)
import { discoverBackendPort } from '@endzone/shared/utils/port-discovery-browser';

// Check if backend is running
import { isBackendRunning } from '@endzone/shared/utils/port-discovery';

const portInfo = await discoverBackendPort();
console.log(portInfo.port); // e.g., 3001
console.log(portInfo.apiUrl); // e.g., "http://localhost:3001/api"
```

### Environment Variables

| Variable              | Description          | Default                     |
| --------------------- | -------------------- | --------------------------- |
| `PORT`                | Backend server port  | Auto-detected               |
| `NEXT_PUBLIC_API_URL` | The game's API URL   | `http://localhost:3001/api` |
| `CORS_ORIGIN`         | CORS allowed origins | Dynamic                     |

## Development Workflow

### Normal Development

```bash
# Start everything with automatic port management
yarn dev
```

### When Ports Are Busy

The system automatically handles busy ports:

1. Detects the conflict
2. Finds the next available port
3. Updates `.endzone-port`
4. The game keeps calling `NEXT_PUBLIC_API_URL`; point it at the new port

### Production Build

```bash
yarn build
```

## Game Integration

### API URL Resolution

The game reads the backend URL from `NEXT_PUBLIC_API_URL` and falls back to
`http://localhost:3001/api`. It does not read `.endzone-port` or call `/api/port`.

### React Components

```typescript
import { env, getApiUrlSync } from '@game/lib/env';

const apiUrl = env.apiUrl;
const healthUrl = getApiUrlSync('/health');
```

## Troubleshooting

### Port Conflicts

If you see errors like "Port 3001 is already in use":

```bash
# Check what's using the port
lsof -i :3001  # Linux/macOS
netstat -ano | findstr :3001  # Windows

# Kill the process
kill <PID>  # Linux/macOS
taskkill /F /PID <PID>  # Windows
```

### Stale Port File

If the `.endzone-port` file contains an invalid port:

```bash
# Remove the stale file
rm .endzone-port

# Restart the application
yarn dev
```

### CORS Errors

The backend automatically allows:

- `localhost` and `127.0.0.1` on any port
- All private network addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x)

For production deployments, set `CORS_ORIGIN` explicitly.

## Best Practices

1. **Don't hardcode ports**: Always use the discovery utilities
2. **Clean up**: Let the server shut down gracefully to remove `.endzone-port`
3. **Check logs**: Server logs show which port was selected

## References

- Inspired by [AutoMaker](https://github.com/AutoMaker-Org/automaker) project
- Port management implementation based on start-automaker.sh
