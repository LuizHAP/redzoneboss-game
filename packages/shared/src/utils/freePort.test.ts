import net from 'node:net';

import { afterEach, describe, expect, it } from 'vitest';

import { findFreePort, isPortInUse } from './freePort';

const servers: net.Server[] = [];

function listenOn(host: string): Promise<number> {
  return new Promise((resolve) => {
    const server = net.createServer();
    servers.push(server);
    server.listen(0, host, () => resolve((server.address() as net.AddressInfo).port));
  });
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise((done) => server.close(done))));
});

describe('free ports', () => {
  it.each(['::', '127.0.0.1'])('sees a port taken by a server on %s', async (host) => {
    const port = await listenOn(host);

    expect(await isPortInUse(port)).toBe(true);
    expect(await findFreePort(port)).toBeGreaterThan(port);
  });

  it('starts from the given port when it is free and skips the ports asked to', async () => {
    const port = await listenOn('127.0.0.1');
    await new Promise((done) => servers.pop()!.close(done));

    expect(await findFreePort(port)).toBe(port);
    expect(await findFreePort(port, [port])).toBeGreaterThan(port);
  });
});
