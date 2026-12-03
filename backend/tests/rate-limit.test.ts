import { test } from "node:test";
import assert from "node:assert/strict";
import type { Request, Response } from "express";
import { rateLimit } from "../src/middlewares/rateLimit";

function fakeRes() {
  const headers: Record<string, string> = {};
  const res = {
    statusCode: 200,
    body: undefined as unknown,
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    status(code: number) {
      this.statusCode = code;
      return this;
    },
    json(body: unknown) {
      this.body = body;
      return this;
    },
  };
  return { res, headers };
}

test("rate limiter allows up to max requests per window, then returns 429 with Retry-After", () => {
  const limiter = rateLimit({ name: "t1", windowMs: 60_000, max: 3 });
  const req = { ip: "10.0.0.1" } as Request;
  let passed = 0;
  for (let i = 0; i < 3; i += 1) {
    const { res } = fakeRes();
    limiter(req, res as unknown as Response, () => {
      passed += 1;
    });
  }
  assert.equal(passed, 3);

  const { res, headers } = fakeRes();
  limiter(req, res as unknown as Response, () => assert.fail("should be limited"));
  assert.equal(res.statusCode, 429);
  assert.ok(Number(headers["retry-after"]) >= 1);
  assert.equal((res.body as { error: { code: string } }).error.code, "RATE_LIMITED");
});

test("rate limiter counts each client separately", () => {
  const limiter = rateLimit({ name: "t2", windowMs: 60_000, max: 1 });
  let passed = 0;
  for (const ip of ["10.0.0.1", "10.0.0.2"]) {
    const { res } = fakeRes();
    limiter({ ip } as Request, res as unknown as Response, () => {
      passed += 1;
    });
  }
  assert.equal(passed, 2);
});
