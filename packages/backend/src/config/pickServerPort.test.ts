import net from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { pickServerPort } from './pickServerPort';

let taken: net.Server | null = null;

function takeAPort(): Promise<number> {
  return new Promise((resolve) => {
    taken = net.createServer().listen(0, '::', () => {
      resolve((taken!.address() as net.AddressInfo).port);
    });
  });
}

afterEach(async () => {
  await new Promise((done) => (taken ? taken.close(done) : done(undefined)));
  taken = null;
});

describe("the backend's port", () => {
  it('moves past a PORT another app already listens on', async () => {
    const port = await takeAPort();

    expect(await pickServerPort(String(port), null)).toBeGreaterThan(port);
  });

  it('starts from PORT, then the saved port, then 3001', async () => {
    const port = await takeAPort();
    await new Promise((done) => taken!.close(done));
    taken = null;

    expect(await pickServerPort(String(port), 4999)).toBe(port);
    expect(await pickServerPort(undefined, port)).toBe(port);
    expect(await pickServerPort('', null)).toBeGreaterThanOrEqual(3001);
  });
});
