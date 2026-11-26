'use client';

import { createContext, useContext, type ReactNode } from 'react';

import { developmentToolsEnabled } from './developmentTools';

const AdminContext = createContext(false);

export function DevelopmentToolsProvider({
  isAdmin,
  children,
}: {
  isAdmin: boolean;
  children: ReactNode;
}) {
  return <AdminContext.Provider value={isAdmin}>{children}</AdminContext.Provider>;
}

export function useDevelopmentToolsEnabled(): boolean {
  return developmentToolsEnabled(useContext(AdminContext));
}
