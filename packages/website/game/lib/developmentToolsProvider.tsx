'use client';

import { createContext, useContext, useMemo, type ReactNode } from 'react';

import { developmentToolsEnabled } from './developmentTools';

interface AdminTools {
  isAdmin: boolean;
  username: string;
}

const AdminContext = createContext<AdminTools>({ isAdmin: false, username: '' });

export function DevelopmentToolsProvider({
  isAdmin,
  username,
  children,
}: {
  isAdmin: boolean;
  username: string;
  children: ReactNode;
}) {
  const value = useMemo(() => ({ isAdmin, username }), [isAdmin, username]);
  return <AdminContext.Provider value={value}>{children}</AdminContext.Provider>;
}

export function useDevelopmentToolsEnabled(): boolean {
  return developmentToolsEnabled(useContext(AdminContext).isAdmin);
}

export function useAdminTools(): AdminTools {
  return useContext(AdminContext);
}
