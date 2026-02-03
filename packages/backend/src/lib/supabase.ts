/**
 * Supabase client configuration for the backend
 *
 * This module provides Supabase clients for server-side operations
 * with connection pooling support for better performance.
 *
 * Uses a functional approach with factory functions.
 */

import { createClient, SupabaseClient } from '@supabase/supabase-js';

/**
 * Environment configuration for Supabase
 */
interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey?: string;
}

/**
 * Connection pool configuration
 */
interface PoolConfig {
  maxConnections: number;
  minConnections: number;
  idleTimeoutMs: number;
}

/**
 * Connection pool instance interface
 */
export interface ConnectionPoolInstance {
  /** Acquire a client from the pool */
  acquire: () => SupabaseClient;
  /** Release a client back to the pool */
  release: (client: SupabaseClient) => void;
  /** Execute a function with a pooled client */
  withClient: <T>(fn: (client: SupabaseClient) => Promise<T>) => Promise<T>;
  /** Get pool statistics */
  getStats: () => { total: number; inUse: number; available: number };
  /** Close all connections in the pool */
  close: () => Promise<void>;
}

/**
 * Default pool configuration
 */
const DEFAULT_POOL_CONFIG: PoolConfig = {
  maxConnections: 10,
  minConnections: 2,
  idleTimeoutMs: 30000,
};

/**
 * Get Supabase configuration from environment variables
 */
function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.SUPABASE_URL;
  const anonKey = process.env.SUPABASE_ANON_KEY;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !anonKey) {
    throw new Error(
      'Supabase configuration missing. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables.'
    );
  }

  return {
    url,
    anonKey,
    ...(serviceRoleKey !== undefined && serviceRoleKey !== '' ? { serviceRoleKey } : {}),
  };
}

/**
 * Check if Supabase is configured
 */
export function isSupabaseConfigured(): boolean {
  return Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_ANON_KEY);
}

/**
 * Client instances (singleton pattern)
 */
let anonClient: SupabaseClient | null = null;
let adminClient: SupabaseClient | null = null;

// ============================================
// Functional API - Connection Pool Factory
// ============================================

/**
 * Creates a new connection pool instance using functional pattern
 *
 * @param supabaseConfig - Supabase configuration
 * @param poolConfig - Optional pool configuration
 * @returns ConnectionPoolInstance with all pool management methods
 */
export function createConnectionPool(
  supabaseConfig: SupabaseConfig,
  poolConfig: Partial<PoolConfig> = {}
): ConnectionPoolInstance {
  // Internal state managed via closure
  let pool: SupabaseClient[] = [];
  const inUse = new Set<SupabaseClient>();
  const config: PoolConfig = { ...DEFAULT_POOL_CONFIG, ...poolConfig };

  /**
   * Create a new Supabase client instance
   */
  function createClientInstance(): SupabaseClient {
    return createClient(supabaseConfig.url, supabaseConfig.anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'x-app-version': '1.0.0',
          'x-client-type': 'backend',
        },
      },
    });
  }

  /**
   * Initialize the connection pool with minimum connections
   */
  function initializePool(): void {
    for (let i = 0; i < config.minConnections; i++) {
      pool.push(createClientInstance());
    }
  }

  /**
   * Acquire a client from the pool
   */
  function acquire(): SupabaseClient {
    // First, try to get an available client from the pool
    const available = pool.find((client) => !inUse.has(client));

    if (available) {
      inUse.add(available);
      return available;
    }

    // If no available clients and pool not at max, create a new one
    if (pool.length < config.maxConnections) {
      const newClient = createClientInstance();
      pool.push(newClient);
      inUse.add(newClient);
      return newClient;
    }

    // Pool exhausted, return a new temporary client
    console.warn('Connection pool exhausted, creating temporary client');
    return createClientInstance();
  }

  /**
   * Release a client back to the pool
   */
  function release(client: SupabaseClient): void {
    inUse.delete(client);
  }

  /**
   * Execute a function with a pooled client
   */
  async function withClient<T>(fn: (client: SupabaseClient) => Promise<T>): Promise<T> {
    const client = acquire();
    try {
      return await fn(client);
    } finally {
      release(client);
    }
  }

  /**
   * Get pool statistics
   */
  function getStats(): { total: number; inUse: number; available: number } {
    return {
      total: pool.length,
      inUse: inUse.size,
      available: pool.length - inUse.size,
    };
  }

  /**
   * Close all connections in the pool
   */
  async function close(): Promise<void> {
    pool = [];
    inUse.clear();
  }

  // Initialize the pool
  initializePool();

  return {
    acquire,
    release,
    withClient,
    getStats,
    close,
  };
}

// ============================================
// Backward Compatibility - Class wrapper
// ============================================

/**
 * Connection pool for managing multiple client instances
 *
 * @deprecated Use createConnectionPool() factory function instead
 */
class SupabaseConnectionPool {
  private instance: ConnectionPoolInstance;

  constructor(supabaseConfig: SupabaseConfig, poolConfig: Partial<PoolConfig> = {}) {
    this.instance = createConnectionPool(supabaseConfig, poolConfig);
  }

  /**
   * Acquire a client from the pool
   */
  acquire(): SupabaseClient {
    return this.instance.acquire();
  }

  /**
   * Release a client back to the pool
   */
  release(client: SupabaseClient): void {
    this.instance.release(client);
  }

  /**
   * Execute a function with a pooled client
   */
  async withClient<T>(fn: (client: SupabaseClient) => Promise<T>): Promise<T> {
    return this.instance.withClient(fn);
  }

  /**
   * Get pool statistics
   */
  getStats(): { total: number; inUse: number; available: number } {
    return this.instance.getStats();
  }

  /**
   * Close all connections in the pool
   */
  async close(): Promise<void> {
    return this.instance.close();
  }
}

/**
 * Connection pool instance (lazy initialization)
 */
let connectionPool: SupabaseConnectionPool | null = null;

/**
 * Get the connection pool instance
 */
export function getConnectionPool(poolConfig?: Partial<PoolConfig>): SupabaseConnectionPool {
  if (!connectionPool) {
    const config = getSupabaseConfig();
    connectionPool = new SupabaseConnectionPool(config, poolConfig);
  }
  return connectionPool;
}

/**
 * Get or create the anonymous Supabase client (for public operations)
 *
 * @throws Error if Supabase is not configured
 */
export function getSupabaseClient(): SupabaseClient {
  if (!anonClient) {
    const config = getSupabaseConfig();
    anonClient = createClient(config.url, config.anonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'x-app-version': '1.0.0',
          'x-client-type': 'backend',
        },
      },
    });
  }
  return anonClient;
}

/**
 * Get or create the admin Supabase client (for privileged operations)
 * Uses the service role key which bypasses Row Level Security
 *
 * WARNING: Only use for server-side operations that require elevated privileges
 *
 * @throws Error if Supabase service role key is not configured
 */
export function getSupabaseAdminClient(): SupabaseClient {
  if (!adminClient) {
    const config = getSupabaseConfig();

    if (!config.serviceRoleKey) {
      throw new Error(
        'Supabase service role key not configured. Please set SUPABASE_SERVICE_ROLE_KEY environment variable.'
      );
    }

    adminClient = createClient(config.url, config.serviceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
        detectSessionInUrl: false,
      },
      global: {
        headers: {
          'x-app-version': '1.0.0',
          'x-client-type': 'backend-admin',
        },
      },
    });
  }
  return adminClient;
}

/**
 * Get Supabase client if configured, otherwise return null
 * Use this for optional Supabase features
 */
export function getSupabaseClientOptional(): SupabaseClient | null {
  if (!isSupabaseConfigured()) {
    return null;
  }
  return getSupabaseClient();
}

/**
 * Clean up all Supabase clients (for graceful shutdown)
 */
export async function closeSupabaseConnections(): Promise<void> {
  anonClient = null;
  adminClient = null;
  if (connectionPool) {
    await connectionPool.close();
    connectionPool = null;
  }
}

export { SupabaseConnectionPool };
export default getSupabaseClient;
