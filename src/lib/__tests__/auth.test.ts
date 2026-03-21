// @vitest-environment node
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { jwtVerify, SignJWT } from "jose";

const mockCookieGet = vi.fn();
const mockCookieSet = vi.fn();

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  cookies: () => ({ get: mockCookieGet, set: mockCookieSet }),
}));

import { createSession, getSession } from "../auth";

const JWT_SECRET = new TextEncoder().encode("development-secret-key");

describe("createSession", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00.000Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
  });

  test("sets the auth-token cookie", async () => {
    await createSession("user-123", "test@example.com");

    expect(mockCookieSet).toHaveBeenCalledOnce();
    expect(mockCookieSet.mock.calls[0][0]).toBe("auth-token");
  });

  test("cookie contains a valid JWT with userId and email", async () => {
    await createSession("user-123", "test@example.com");

    const token = mockCookieSet.mock.calls[0][1];
    const { payload } = await jwtVerify(token, JWT_SECRET);

    expect(payload.userId).toBe("user-123");
    expect(payload.email).toBe("test@example.com");
  });

  test("cookie expires in 7 days", async () => {
    await createSession("user-123", "test@example.com");

    const options = mockCookieSet.mock.calls[0][2];
    const expectedExpiry = new Date("2026-01-08T00:00:00.000Z");

    expect(options.expires).toEqual(expectedExpiry);
  });

  test("cookie is set with httpOnly, sameSite lax, and path /", async () => {
    await createSession("user-123", "test@example.com");

    const options = mockCookieSet.mock.calls[0][2];

    expect(options.httpOnly).toBe(true);
    expect(options.sameSite).toBe("lax");
    expect(options.path).toBe("/");
  });

  test("cookie is not secure outside of production", async () => {
    await createSession("user-123", "test@example.com");

    const options = mockCookieSet.mock.calls[0][2];
    expect(options.secure).toBe(false);
  });

  test("cookie is secure in production", async () => {
    const original = process.env.NODE_ENV;
    vi.stubEnv("NODE_ENV", "production");

    await createSession("user-123", "test@example.com");

    const options = mockCookieSet.mock.calls[0][2];
    expect(options.secure).toBe(true);

    vi.unstubAllEnvs();
  });
});

describe("getSession", () => {
  const JWT_SECRET = new TextEncoder().encode("development-secret-key");

  async function makeToken(payload: object, expiresIn = "7d") {
    return new SignJWT(payload as Record<string, unknown>)
      .setProtectedHeader({ alg: "HS256" })
      .setExpirationTime(expiresIn)
      .setIssuedAt()
      .sign(JWT_SECRET);
  }

  afterEach(() => {
    vi.clearAllMocks();
  });

  test("returns null when no cookie is present", async () => {
    mockCookieGet.mockReturnValue(undefined);

    expect(await getSession()).toBeNull();
  });

  test("returns null when token is malformed", async () => {
    mockCookieGet.mockReturnValue({ value: "not-a-valid-jwt" });

    expect(await getSession()).toBeNull();
  });

  test("returns null when token is expired", async () => {
    const token = await makeToken(
      { userId: "user-123", email: "test@example.com" },
      "-1s"
    );
    mockCookieGet.mockReturnValue({ value: token });

    expect(await getSession()).toBeNull();
  });

  test("returns session payload for a valid token", async () => {
    const token = await makeToken({
      userId: "user-123",
      email: "test@example.com",
      expiresAt: new Date("2026-01-08T00:00:00.000Z"),
    });
    mockCookieGet.mockReturnValue({ value: token });

    const session = await getSession();

    expect(session?.userId).toBe("user-123");
    expect(session?.email).toBe("test@example.com");
  });

  test("looks up the auth-token cookie by name", async () => {
    mockCookieGet.mockReturnValue(undefined);

    await getSession();

    expect(mockCookieGet).toHaveBeenCalledWith("auth-token");
  });
});
