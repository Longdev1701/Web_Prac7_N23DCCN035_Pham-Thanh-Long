/**
 * ============================================================
 * NextAuth Configuration - [...nextauth].js
 * ============================================================
 * 
 * Authentication flow:
 * 1. User submits credentials (student/123456 or advisor/123456)
 * 2. CredentialsProvider validates and returns user + tokens
 * 3. JWT callback manages token lifecycle & refresh rotation
 * 4. Session callback exposes safe data to the client
 * 
 * Token Strategy:
 * - Access Token:  60 seconds (triggers frequent refresh for demo)
 * - Refresh Token: 24 hours (long-lived, used to get new access tokens)
 * ============================================================
 */

import NextAuth from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import { refreshAccessToken } from "@/lib/auth";

// ===== Mock User Database =====
const MOCK_USERS = [
  {
    id: "1",
    username: "student",
    password: "123456",
    name: "Nguyễn Văn A",
    role: "ROLE_STUDENT",
  },
  {
    id: "2",
    username: "advisor",
    password: "123456",
    name: "Trần Thị B",
    role: "ROLE_ADVISOR",
  },
];

export const authOptions = {
  // ===== Providers =====
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        username: { label: "Username", type: "text" },
        password: { label: "Password", type: "password" },
      },

      /**
       * Authorize function - validates credentials against mock database
       * Returns user object with initial tokens on success, null on failure
       */
      async authorize(credentials) {
        const user = MOCK_USERS.find(
          (u) =>
            u.username === credentials?.username &&
            u.password === credentials?.password
        );

        if (!user) {
          console.log("❌ [Auth] Login failed - invalid credentials");
          return null;
        }

        const now = Date.now();

        console.log(`✅ [Auth] Login successful: ${user.name} (${user.role})`);

        // Return user object with mock tokens
        return {
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          accessToken: `mock-access-${now}-${Math.random().toString(36).slice(2, 8)}`,
          refreshToken: `mock-refresh-${now}-${Math.random().toString(36).slice(2, 8)}`,
          accessTokenExpires: now + 60 * 1000,        // 60 seconds
          refreshTokenExpires: now + 24 * 60 * 60 * 1000, // 24 hours
        };
      },
    }),
  ],

  // ===== Session Strategy =====
  session: {
    strategy: "jwt",
    maxAge: 24 * 60 * 60, // 24 hours (matches refresh token)
  },

  // ===== Custom Pages =====
  pages: {
    signIn: "/login",
  },

  // ===== Callbacks =====
  callbacks: {
    /**
     * JWT Callback - Runs on every token creation/update
     * 
     * This is where the Refresh Token Rotation happens:
     * 1. On initial sign-in: store the tokens from authorize()
     * 2. On subsequent requests: check if accessToken is still valid
     * 3. If expired: call refreshAccessToken() to get a new one
     */
    async jwt({ token, user }) {
      // ---- Initial sign-in: user object is available ----
      if (user) {
        console.log("🔐 [JWT] Initial sign-in - storing tokens");
        return {
          ...token,
          id: user.id,
          name: user.name,
          username: user.username,
          role: user.role,
          accessToken: user.accessToken,
          refreshToken: user.refreshToken,
          accessTokenExpires: user.accessTokenExpires,
          refreshTokenExpires: user.refreshTokenExpires,
          error: null,
        };
      }

      // ---- Subsequent requests: check token validity ----
      const now = Date.now();
      const timeRemaining = token.accessTokenExpires - now;

      if (timeRemaining > 0) {
        // Token is still valid
        return token;
      }

      // ---- Token has expired -> attempt refresh ----
      console.log("⏰ [JWT] Access token expired! Initiating refresh...");
      return await refreshAccessToken(token);
    },

    /**
     * Session Callback - Controls what data is available on the client
     * 
     * SECURITY NOTE: Only expose what the client needs.
     * Never expose the refreshToken to the client!
     */
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.username = token.username;
      session.user.role = token.role;
      session.accessToken = token.accessToken;
      session.accessTokenExpires = token.accessTokenExpires;
      session.error = token.error;
      return session;
    },
  },

  // ===== Secret =====
  secret: process.env.NEXTAUTH_SECRET || "super-secret-key-for-demo-only",

  // ===== Debug (enable in development) =====
  debug: false,
};

export default NextAuth(authOptions);
