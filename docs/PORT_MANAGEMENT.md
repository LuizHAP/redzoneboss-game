# Automatic Port Management System

This document describes the automatic port management system implemented in Endzone Simulator, inspired by the AutoMaker project.

## Overview

Endzone Simulator uses an intelligent port management system that:

1. Automatically detects if required ports are available
2. Finds the next available port if default ports are in use
3. Persists the chosen port for subsequent runs
4. Works seamlessly across web and desktop (Electron) modes

## Port Configuration

### Default Ports

| Service         | Default Port | Range     |
| --------------- | ------------ | --------- |
| Frontend (Vite) | 5173         | 5173-5199 |
| Backend (API)   | 3001         | 3001-3200 |

### How Ports Are Selected

1. **First Attempt**: Use the default port (5173 for frontend, 3001 for backend)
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

Access the application via web browser at `http://localhost:5173` (or the discovered port).

**Commands:**

```bash
# Using launcher (recommended)
npm run launch:web

# Or manually
npm run dev:web
```

### 2. Desktop (Electron) Mode

Launch as a native desktop application with embedded backend server.

**Commands:**

```bash
# Using launcher (recommended)
npm run launch:electron

# Or manually
npm run dev:desktop
```

### 3. Interactive Launcher

The `start-endzone.sh` script provides an interactive TUI for selecting launch mode:

```bash
./start-endzone.sh
```

Features:

- Automatic port checking and selection
- Detects running Electron instances
- Keyboard navigation (Up/Down arrows, Enter)
- Colorful terminal UI
- Remembers last selection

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

| Variable        | Description               | Default       |
| --------------- | ------------------------- | ------------- |
| `PORT`          | Backend server port       | Auto-detected |
| `VITE_API_URL`  | Frontend API URL override | Auto-detected |
| `VITE_HOSTNAME` | Hostname for URLs         | `localhost`   |
| `CORS_ORIGIN`   | CORS allowed origins      | Dynamic       |

## Development Workflow

### Normal Development

```bash
# Start everything with automatic port management
npm run dev

# Or use the interactive launcher
./start-endzone.sh
```

### When Ports Are Busy

The system automatically handles busy ports:

1. Detects the conflict
2. Finds the next available port
3. Updates `.endzone-port`
4. Configures all services to use the new port

### Production Build

```bash
# Using launcher with production flag
npm run launch:prod

# Or manually
npm run build
npm run electron:dist
```

## Cross-Platform Support

### Windows

- Uses `netstat` to check port availability
- Uses `tasklist` and `taskkill` for process management
- Supports Git Bash, WSL, MSYS2, and Cygwin

### macOS/Linux

- Uses `lsof` to check port availability
- Uses `pgrep` and `kill` for process management

### Shell Compatibility

The launcher works on:

- Bash 3.2+ (macOS default)
- Bash 4+ (Linux)
- Zsh
- Git Bash (Windows)
- WSL (Windows Subsystem for Linux)

## Frontend Integration

### Dynamic API URL Resolution

The frontend automatically discovers the backend URL:

1. First checks `VITE_API_URL` environment variable
2. Then checks `.endzone-port` file
3. Falls back to `http://localhost:3001/api`
4. In development, makes an HTTP request to `/api/port` for auto-discovery

### React Components

```typescript
import { env, getDynamicApiUrl, getDynamicApiEndpointUrl } from '@/lib/env';

// Sync access (uses cached/default value)
const apiUrl = env.apiUrl;

// Async access (discovers port if needed)
const dynamicUrl = await getDynamicApiUrl();
const healthUrl = await getDynamicApiEndpointUrl('/health');
```

## Electron Integration

When running in Electron mode:

1. Electron main process starts the backend server
2. Waits for server to be ready
3. Reads the assigned port from `.endzone-port`
4. Passes port to frontend via environment variables
5. Frontend connects to the discovered backend URL

### Backend Server Management

```typescript
// In electron/main.ts
const serverPort = await startBackendServer();
console.log(`Backend running on port ${serverPort}`);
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
npm run dev
```

### CORS Errors

The backend automatically allows:

- `localhost` and `127.0.0.1` on any port
- All private network addresses (192.168.x.x, 10.x.x.x, 172.16-31.x.x)

For production deployments, set `CORS_ORIGIN` explicitly.

## Installation Package

For end users, the installation package (via Electron Builder) handles all port management automatically:

1. Checks for available ports
2. Starts backend on available port
3. Launches Electron with correct configuration
4. No user intervention required

## Best Practices

1. **Use the launcher**: `./start-endzone.sh` for automatic port management
2. **Don't hardcode ports**: Always use the discovery utilities
3. **Clean up**: Let the server shut down gracefully to remove `.endzone-port`
4. **Check logs**: Server logs show which port was selected

## References

- Inspired by [AutoMaker](https://github.com/AutoMaker-Org/automaker) project
- Port management implementation based on start-automaker.sh
