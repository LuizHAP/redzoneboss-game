import { createServer, type Socket } from 'node:net';

export interface SilentPostgres {
  url: string;
  goSilent: () => void;
  queriesWithoutAnswer: () => number;
  mostWithoutAnswerOnOneConnection: () => number;
  failEverything: () => void;
  dropConnections: () => void;
  close: () => Promise<void>;
}

type Mode = 'answer' | 'silent' | 'fail';

interface Client {
  socket: Socket;
  pending: Buffer[];
  parameters: number;
  errored: boolean;
  held: string[];
  unanswered: number;
}

const TEXT_TYPE_OID = 25;

function message(type: string, body: Buffer = Buffer.alloc(0)): Buffer {
  const head = Buffer.alloc(5);
  head.write(type, 0);
  head.writeInt32BE(body.length + 4, 1);
  return Buffer.concat([head, body]);
}

function parameterDescription(count: number): Buffer {
  const body = Buffer.alloc(2 + count * 4);
  body.writeInt16BE(count, 0);
  for (let i = 0; i < count; i++) {
    body.writeInt32BE(TEXT_TYPE_OID, 2 + i * 4);
  }
  return message('t', body);
}

function parameterCount(parseBody: Buffer): number {
  const queryStart = parseBody.indexOf(0) + 1;
  return parseBody.readInt16BE(parseBody.indexOf(0, queryStart) + 1);
}

const READY = message('Z', Buffer.from('I'));
const SELECT_DONE = message('C', Buffer.from('SELECT 0\0'));
const FAILED = message('E', Buffer.from('SERROR\0C57014\0Mthe test stopped the server\0\0'));

function answer(client: Client, type: string, body: Buffer): void {
  if (type === 'P') {
    client.parameters = parameterCount(body);
    client.pending.push(message('1'));
  } else if (type === 'D') {
    const describesStatement = body[0] === 'S'.charCodeAt(0);
    if (describesStatement) {
      client.pending.push(parameterDescription(client.parameters));
    }
    client.pending.push(message('n'));
  } else if (type === 'B') {
    client.pending.push(message('2'));
  } else if (type === 'E') {
    client.pending.push(SELECT_DONE);
  } else if (type === 'Q') {
    client.pending.push(SELECT_DONE, READY);
  } else if (type === 'S') {
    client.pending.push(READY);
  }
  if (type === 'S' || type === 'H' || type === 'Q') {
    client.socket.write(Buffer.concat(client.pending));
    client.pending = [];
  }
}

function fail(client: Client, type: string): void {
  if (type === 'H' || type === 'Q' || (type === 'S' && !client.errored)) {
    client.socket.write(FAILED);
    client.errored = type === 'H';
  }
  if (type === 'S' || type === 'Q') {
    client.socket.write(READY);
    client.errored = false;
  }
}

// Answers every query with an empty result until told to go silent, then only counts what arrives:
// Supavisor's transaction mode never answers a pipeline, so a connection that waits for each answer
// sends exactly one query. Failing everything afterwards lets the client give up and close.
export async function startSilentPostgres(): Promise<SilentPostgres> {
  let mode: Mode = 'answer';
  let unanswered = 0;
  const clients = new Set<Client>();
  const everyClient: Client[] = [];

  const server = createServer((socket) => {
    const client: Client = {
      socket,
      pending: [],
      parameters: 0,
      errored: false,
      held: [],
      unanswered: 0,
    };
    everyClient.push(client);
    clients.add(client);
    socket.on('close', () => clients.delete(client));
    let buffer = Buffer.alloc(0);
    let started = false;

    socket.on('data', (chunk) => {
      buffer = Buffer.concat([buffer, chunk]);
      if (!started) {
        if (buffer.length < 4 || buffer.length < buffer.readInt32BE(0)) {
          return;
        }
        buffer = buffer.subarray(buffer.readInt32BE(0));
        started = true;
        socket.write(Buffer.concat([message('R', Buffer.alloc(4)), READY]));
      }
      while (buffer.length >= 5 && buffer.length >= 1 + buffer.readInt32BE(1)) {
        const type = String.fromCharCode(buffer[0]!);
        const end = 1 + buffer.readInt32BE(1);
        const body = buffer.subarray(5, end);
        buffer = buffer.subarray(end);
        if (mode === 'answer') {
          answer(client, type, body);
        } else if (mode === 'fail') {
          fail(client, type);
        } else {
          const query = type === 'P' || type === 'Q' ? 1 : 0;
          unanswered += query;
          client.unanswered += query;
          client.held.push(type);
        }
      }
    });
  });

  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address();
  const port = typeof address === 'object' && address !== null ? address.port : 0;

  return {
    url: `postgres://postgres:postgres@127.0.0.1:${port}/postgres`,
    goSilent: () => {
      mode = 'silent';
    },
    queriesWithoutAnswer: () => unanswered,
    mostWithoutAnswerOnOneConnection: () =>
      Math.max(0, ...everyClient.map((client) => client.unanswered)),
    failEverything: () => {
      mode = 'fail';
      clients.forEach((client) => {
        client.held.forEach((type) => fail(client, type));
        client.held = [];
      });
    },
    dropConnections: () => {
      clients.forEach((client) => client.socket.destroy());
    },
    close: async () => {
      clients.forEach((client) => client.socket.destroy());
      await new Promise<void>((resolve) => server.close(() => resolve()));
    },
  };
}
