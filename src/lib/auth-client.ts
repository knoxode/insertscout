"use client";

import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient({
  // Optional: set your base URL if your API is under a sub-path or different domain
  baseURL: process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:3000",
});

