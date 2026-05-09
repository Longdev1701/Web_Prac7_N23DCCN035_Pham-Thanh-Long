/**
 * ============================================================
 * _app.js - Application Root
 * ============================================================
 * Wraps the entire app with NextAuth's SessionProvider
 * to make session data available on every page via useSession().
 * 
 * The refetchInterval (every 30s) ensures the JWT callback
 * runs periodically, triggering token refresh when needed.
 * ============================================================
 */

import { SessionProvider } from "next-auth/react";
import "@/styles/globals.css";

export default function App({ Component, pageProps: { session, ...pageProps } }) {
  return (
    <SessionProvider
      session={session}
      // Re-fetch session every 30 seconds to trigger token refresh check
      refetchInterval={30}
      // Also refetch when window regains focus
      refetchOnWindowFocus={true}
    >
      <Component {...pageProps} />
    </SessionProvider>
  );
}
