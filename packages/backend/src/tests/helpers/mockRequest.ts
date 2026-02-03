/**
 * Mock Express Request and Response Helpers
 *
 * Provides utilities for creating mock Express request/response objects for testing.
 */

import { Request, Response, NextFunction } from 'express';

/**
 * Create a mock Express Request object
 */
export function createMockRequest(overrides: Partial<Request> = {}): Request {
  const req = {
    body: {},
    params: {},
    query: {},
    headers: {},
    method: 'GET',
    path: '/',
    url: '/',
    ...overrides,
  } as Request;

  return req;
}

/**
 * Create a mock Express Response object with jest-like spy functions
 */
export function createMockResponse(): Response & {
  _json: unknown;
  _status: number;
} {
  type MockResponse = Response & { _json: unknown; _status: number };

  const res: Partial<MockResponse> = {
    _json: undefined as unknown,
    _status: 200,
    json: function (this: MockResponse, data: unknown) {
      this._json = data;
      return this;
    },
    status: function (this: MockResponse, code: number) {
      this._status = code;
      return this;
    },
    send: function (this: MockResponse, data: unknown) {
      this._json = data;
      return this;
    },
    sendStatus: function (this: MockResponse, code: number) {
      this._status = code;
      return this;
    },
    set: function (this: MockResponse) {
      return this;
    },
    header: function (this: MockResponse) {
      return this;
    },
    type: function (this: MockResponse) {
      return this;
    },
    redirect: function (this: MockResponse) {
      return this;
    },
    render: function (this: MockResponse) {
      return this;
    },
  };

  return res as MockResponse;
}

/**
 * Create a mock NextFunction that captures errors
 */
export function createMockNext(): NextFunction & { error?: Error } {
  const next = function (error?: Error) {
    const fn = next as NextFunction & { error?: Error };
    if (error !== undefined) fn.error = error;
  } as NextFunction & { error?: Error };

  return next;
}

/**
 * Helper to create complete mock request/response/next triplet
 */
export function createMockContext(reqOverrides: Partial<Request> = {}): {
  req: Request;
  res: Response & { _json: unknown; _status: number };
  next: NextFunction & { error?: Error };
} {
  return {
    req: createMockRequest(reqOverrides),
    res: createMockResponse(),
    next: createMockNext(),
  };
}
