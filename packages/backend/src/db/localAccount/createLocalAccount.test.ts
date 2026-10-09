import { describe, expect, it } from 'vitest';

import { createLocalAccount } from './createLocalAccount';
import type { LocalAccountAdmin, NewLocalAccount } from './types';

const SETTINGS = { LOCAL_ACCOUNT_EMAIL: 'dev@example.com', LOCAL_ACCOUNT_PASSWORD: '123456' };

function fakeAdmin(error: { code?: string; message: string } | null = null) {
  const created: NewLocalAccount[] = [];
  const admin: LocalAccountAdmin = {
    createUser: async (account) => {
      created.push(account);
      return { error };
    },
  };
  return { admin, created };
}

describe('createLocalAccount', () => {
  it('creates a confirmed account from the local settings', async () => {
    const { admin, created } = fakeAdmin();

    expect(await createLocalAccount(admin, SETTINGS)).toBe('created');
    expect(created).toEqual([
      { email: 'dev@example.com', password: '123456', email_confirm: true },
    ]);
  });

  it('leaves an account that already exists as it is', async () => {
    const { admin } = fakeAdmin({ code: 'email_exists', message: 'already registered' });

    expect(await createLocalAccount(admin, SETTINGS)).toBe('exists');
  });

  it.each([{ LOCAL_ACCOUNT_EMAIL: 'dev@example.com' }, { LOCAL_ACCOUNT_PASSWORD: '123456' }, {}])(
    'creates nothing when the settings do not name a whole account: %j',
    async (settings) => {
      const { admin, created } = fakeAdmin();

      expect(await createLocalAccount(admin, settings)).toBe('skipped');
      expect(created).toEqual([]);
    }
  );

  it('stops on any other failure, naming the account', async () => {
    const { admin } = fakeAdmin({ code: 'weak_password', message: 'Password is too short' });

    await expect(createLocalAccount(admin, SETTINGS)).rejects.toThrow(
      'Could not create the local account dev@example.com: Password is too short'
    );
  });
});
