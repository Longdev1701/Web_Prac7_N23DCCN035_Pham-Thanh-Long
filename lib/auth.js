/**
 * ============================================================
 * Auth Helper - Refresh Token Logic
 * ============================================================
 * This module handles the mock refresh token rotation.
 * In production, this would call your backend's /auth/refresh endpoint.
 * 
 * Token Lifespan:
 *   - Access Token:  60 seconds (short-lived for demo)
 *   - Refresh Token: 24 hours
 * ============================================================
 */

/**
 * Simulates refreshing an expired access token using the refresh token.
 * In a real app, this would make an HTTP request to your auth server.
 * 
 * @param {object} token - The current JWT token object from NextAuth
 * @returns {object} - Updated token with new accessToken and expiry, or error
 */
export async function refreshAccessToken(token) {
  try {
    console.log("🔄 [Auth] Token expired, refreshing...");

    // Simulate network delay (like calling a real API)
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Check if the refresh token itself has expired (24h lifespan)
    const now = Date.now();
    if (now > token.refreshTokenExpires) {
      console.error("❌ [Auth] Refresh token has also expired. User must re-login.");
      throw new Error("RefreshTokenExpired");
    }

    // Generate new mock access token (simulating server response)
    const newAccessToken = `mock-access-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const newAccessTokenExpires = now + 60 * 1000; // 60 seconds from now

    console.log("✅ [Auth] Token refreshed successfully!");
    console.log(`   New token: ${newAccessToken.slice(0, 30)}...`);
    console.log(`   Expires at: ${new Date(newAccessTokenExpires).toLocaleTimeString()}`);

    return {
      ...token,
      accessToken: newAccessToken,
      accessTokenExpires: newAccessTokenExpires,
      error: null, // Clear any previous error
    };
  } catch (error) {
    console.error("❌ [Auth] Failed to refresh token:", error.message);
    return {
      ...token,
      error: "RefreshAccessTokenError",
    };
  }
}
