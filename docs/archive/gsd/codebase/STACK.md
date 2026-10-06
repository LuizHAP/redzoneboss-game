# Technology Stack

**Analysis Date:** 2026-02-02

## Languages

**Primary:**

- TypeScript 5.3.3 - Core language used throughout all packages
- JavaScript - Runtime execution (compiled from TypeScript)

**Secondary:**

- SQL - Database queries and migrations (SQLite)

## Runtime

**Environment:**

- Node.js >=18.0.0 - JavaScript runtime environment
- Electron 28.1.0 - Cross-platform desktop application framework

**Package Manager:**

- npm >=9.0.0 - Package dependency management
- Workspaces support for monorepo structure

## Frameworks

**Core:**

- React 18.3.1 - Frontend UI library
- Express.js 4.18.2 - Backend API framework
- Vite 6.0.5 - Frontend build tool and development server

**Testing:**

- Vitest 2.1.0 - Unit and integration testing framework
- Playwright 1.57.0 - End-to-end testing

**Build/Dev:**

- TypeScript Compiler - Type checking and code compilation
- Drizzle Kit 0.28.1 - Database schema management
- ESLint 8.56.0 - Code linting
- Prettier 3.8.1 - Code formatting
- Husky 9.1.7 - Git hooks for pre-commit checks

## Key Dependencies

**Critical:**

- @endzone/shared - Shared types, schemas, and utilities between frontend/backend
- Zod 3.23.8 - Schema validation and type-safe parsing
- TanStack Router 1.93.1 - File-based routing for React
- Drizzle ORM 0.36.4 - Database ORM with SQLite
- better-sqlite3 11.6.0 - SQLite database driver

**Infrastructure:**

- Supabase 2.45.0 - Authentication and database backend
- Electron Builder 24.9.1 - Electron application packaging
- Tailwind CSS 3.4.0 - Utility-first CSS framework
- Radix UI 1.x - Headless UI component library

## Configuration

**Environment:**

- Environment variables configuration in `.env` files
- Separate configurations for development and production
- Supabase credentials for authentication
- API endpoint configuration for frontend-backend communication

**Build:**

- TypeScript configuration in `tsconfig.json` files per workspace
- Vite configuration for frontend build optimization
- Tailwind CSS configuration with custom theme and colors
- Electron build configuration for multiple platforms (macOS, Windows, Linux)

## Platform Requirements

**Development:**

- Node.js >=18.0.0
- npm >=9.0.0
- Git (for version control)
- Drizzle Studio (optional database management tool)

**Production:**

- Cross-platform desktop application (macOS, Windows, Linux)
- SQLite database for local data storage
- No external server dependencies for core functionality

---

_Stack analysis: 2026-02-02_

```

```
