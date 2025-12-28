/**
 * Components barrel export
 *
 * This file provides clean imports for all components.
 * Import from '@/components' for convenient access.
 *
 * @module components
 *
 * @example
 * // Import UI components
 * import { Button, Card, Input } from '@/components/ui';
 *
 * // Import feature components
 * import { PlayerCard, PlayerDetailsModal } from '@/components/roster';
 * import { TeamCard, FranchiseFilters } from '@/components/franchise';
 */

// UI Components
export * from './ui';

// Feature Components
export * from './dashboard';
export * from './franchise';
export * from './roster';
export * from './schedule';
export * from './standings';

// Standalone Components
export { ProtectedRoute } from './ProtectedRoute';
