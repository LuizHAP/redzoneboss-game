/**
 * Supabase client configuration for the backend
 *
 * This module provides Supabase clients for server-side operations
 * with connection pooling support for better performance.
 *
 * This module uses a functional approach with state managed via closures.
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

  return { url, anonKey, serviceRoleKey };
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
// Functional Connection Pool API
// ============================================

/**
 * Connection pool instance interface returned by createConnectionPool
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
 * Creates a new connection pool instance using functional pattern
 *
 * @param supabaseConfig - Supabase configuration
 * @param poolConfig - Pool configuration options
 * @returns ConnectionPoolInstance with pool management methods
 */
export function createConnectionPool(
  supabaseConfig: SupabaseConfig,
  poolConfig: Partial<PoolConfig> = {}
): ConnectionPoolInstance {
  // Internal state managed via closure
  const config = { ...DEFAULT_POOL_CONFIG, ...poolConfig };
  const pool: SupabaseClient[] = [];
  const inUse: Set<SupabaseClient> = new Set();

  /**
   * Create a new Supabase client instance
   */
  function createNewClient(): SupabaseClient {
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
   * Initialize the pool with minimum connections
   */
  function initializePool(): void {
    for (let i = 0; i < config.minConnections; i++) {
      pool.push(createNewClient());
    }
  }

  // Initialize on creation
  initializePool();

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
      const newClient = createNewClient();
      pool.push(newClient);
      inUse.add(newClient);
      return newClient;
    }

    // Pool exhausted, return a new temporary client
    console.warn('Connection pool exhausted, creating temporary client');
    return createNewClient();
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
    pool.length = 0;
    inUse.clear();
  }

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
  private pool: SupabaseClient[] = [];
  private inUse: Set<SupabaseClient> = new Set();
  private config: PoolConfig;
  private supabaseConfig: SupabaseConfig;

  constructor(supabaseConfig: SupabaseConfig, poolConfig: Partial<PoolConfig> = {}) {
    this.supabaseConfig = supabaseConfig;
    this.config = { ...DEFAULT_POOL_CONFIG, ...poolConfig };
    this.initializePool();
  }

  /**
   * Initialize the connection pool with minimum connections
   */
  private initializePool(): void {
    for (let i = 0; i < this.config.minConnections; i++) {
      this.pool.push(this.createClient());
    }
  }

  /**
   * Create a new Supabase client instance
   */
  private createClient(): SupabaseClient {
    return createClient(this.supabaseConfig.url, this.supabaseConfig.anonKey, {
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
   * Acquire a client from the pool
   */
  acquire(): SupabaseClient {
    // First, try to get an available client from the pool
    const available = this.pool.find((client) => !this.inUse.has(client));

    if (available) {
      this.inUse.add(available);
      return available;
    }

    // If no available clients and pool not at max, create a new one
    if (this.pool.length < this.config.maxConnections) {
      const newClient = this.createClient();
      this.pool.push(newClient);
      this.inUse.add(newClient);
      return newClient;
    }

    // Pool exhausted, return a new temporary client
    console.warn('Connection pool exhausted, creating temporary client');
    return this.createClient();
  }

  /**
   * Release a client back to the pool
   */
  release(client: SupabaseClient): void {
    this.inUse.delete(client);
  }

  /**
   * Execute a function with a pooled client
   */
  async withClient<T>(fn: (client: SupabaseClient) => Promise<T>): Promise<T> {
    const client = this.acquire();
    try {
      return await fn(client);
    } finally {
      this.release(client);
    }
  }

  /**
   * Get pool statistics
   */
  getStats(): { total: number; inUse: number; available: number } {
    return {
      total: this.pool.length,
      inUse: this.inUse.size,
      available: this.pool.length - this.inUse.size,
    };
  }

  /**
   * Close all connections in the pool
   */
  async close(): Promise<void> {
    this.pool = [];
    this.inUse.clear();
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
