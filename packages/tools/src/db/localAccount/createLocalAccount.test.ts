import { describe, expect, it } from 'vitest';

import { createLocalAccount } from './createLocalAccount';
import type { LocalAccountAdmin, NewLocalAccount } from './types';

const SETTINGS = { LOCAL_ACCOUNT_EMAIL: 'dev@example.com', LOCAL_ACCOUNT_PASSWORD: '123456' };

function fakeAdmin(error: { code?: string; message: string } | null = null) {
  const created: NewLocalAccount[] = [];
  const invited: string[] = [];
  const admins: string[] = [];
  const admin: LocalAccountAdmin = {
    invite: async (email) => {
      invited.push(email);
      return { error: null };
    },
    createUser: async (account) => {
      created.push(account);
      return { error };
    },
    makeAdmin: async (email) => {
      admins.push(email);
      return { error: null };
    },
  };
  return { admin, created, invited, admins };
}

describe('createLocalAccount', () => {
  it('creates a confirmed account from the local settings', async () => {
    const { admin, created } = fakeAdmin();

    expect(await createLocalAccount(admin, SETTINGS)).toBe('created');
    expect(created).toEqual([
      { email: 'dev@example.com', password: '123456', email_confirm: true },
    ]);
  });

  // Every reset turns the game flag off, and then only an invited email gets an account.
  it('invites the account before creating it', async () => {
    const { admin, invited } = fakeAdmin();

    await createLocalAccount(admin, { ...SETTINGS, LOCAL_ACCOUNT_EMAIL: 'Dev@Example.com' });

    expect(invited).toEqual(['dev@example.com']);
  });

  it('leaves an account that already exists as it is', async () => {
    const { admin } = fakeAdmin({ code: 'email_exists', message: 'already registered' });

    expect(await createLocalAccount(admin, SETTINGS)).toBe('exists');
  });

  it('puts the account on the admin list, new or already there', async () => {
    const fresh = fakeAdmin();
    const existing = fakeAdmin({ code: 'email_exists', message: 'already registered' });

    await createLocalAccount(fresh.admin, { ...SETTINGS, LOCAL_ACCOUNT_EMAIL: 'Dev@Example.com' });
    await createLocalAccount(existing.admin, SETTINGS);

    expect(fresh.admins).toEqual(['dev@example.com']);
    expect(existing.admins).toEqual(['dev@example.com']);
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
