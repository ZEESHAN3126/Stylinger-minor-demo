// @ts-nocheck
import { createServerClient, parseCookieHeader, serializeCookieHeader } from "@supabase/ssr";
import { getEvent, setHeader } from "vinxi/http";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

/**
 * Creates a server-side Supabase client that reads and writes session cookies
 * using vinxi/http (which underpins TanStack Start's HTTP server context).
 * Call this inside server loaders or middleware functions.
 */
export function createServerSupabase() {
  const event = getEvent();
  const requestHeaders = event ? event.headers : {};

  return createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        const cookieHeader = requestHeaders instanceof Headers 
          ? requestHeaders.get("cookie") 
          : (requestHeaders as Record<string, string>)["cookie"] || "";
        return parseCookieHeader(cookieHeader || "");
      },
      setAll(cookiesToSet) {
        if (!event) return;
        cookiesToSet.forEach(({ name, value, options }) => {
          const cookieStr = serializeCookieHeader(name, value, options);
          // Append cookie headers securely to the HTTP response
          setHeader(event, "set-cookie", cookieStr);
        });
      },
    },
  });
}
