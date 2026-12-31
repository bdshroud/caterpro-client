import { inferAdditionalFields, jwtClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_PROXY === "false"
    ? process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
    : typeof window !== "undefined"
      ? window.location.origin
      : process.env.NEXT_PUBLIC_APP_URL || "";

export const AUTH_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000";

export const authClient = createAuthClient({
  baseURL: AUTH_BASE_URL,
  fetchOptions: {
    credentials: "include",
  },
  plugins: [
    jwtClient(),
    inferAdditionalFields({
      user: {
        role: { type: "string", required: false, input: false },
        phone: { type: "string", required: false },
        accountStatus: { type: "string", required: false, input: false },
      },
    }),
  ],
});

interface CachedToken {
  token: string;
  expiresAtMs: number;
}

let cachedToken: CachedToken | null = null;
let inflightTokenPromise: Promise<string | null> | null = null;

export function clearJwtTokenCache(): void {
  cachedToken = null;
  inflightTokenPromise = null;
}

export async function getJwtToken(forceRefresh = false): Promise<string | null> {
  if (
    !forceRefresh &&
    cachedToken &&
    Date.now() < cachedToken.expiresAtMs - 60_000
  ) {
    return cachedToken.token;
  }

  if (!forceRefresh && inflightTokenPromise) {
    return inflightTokenPromise;
  }

  inflightTokenPromise = (async () => {
    try {
      const { data, error } = await authClient.token();
      if (error || !data?.token) {
        cachedToken = null;
        if (process.env.NODE_ENV === "development") {
          console.warn("[auth] JWT token hydration did not return a token", {
            code: error?.code ?? "NO_TOKEN",
            status: error?.status ?? null,
          });
        }
        return null;
      }
      // Better Auth issues 15m tokens; cache for 12m locally
      cachedToken = {
        token: data.token,
        expiresAtMs: Date.now() + 12 * 60 * 1000,
      };
      return data.token;
    } catch (error) {
      cachedToken = null;
      if (process.env.NODE_ENV === "development") {
        console.warn("[auth] JWT token hydration failed", {
          error: error instanceof Error ? error.name : "UnknownError",
        });
      }
      return null;
    } finally {
      inflightTokenPromise = null;
    }
  })();

  return inflightTokenPromise;
}
