import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey =
  process.env.SUPABASE_SERVICE_ROLE_KEY ??
  process.env.SUPABASE_SECRET_KEY ??
  "";
const publicKey =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "";

let serviceClient = null;
let publicClient = null;
let warnedMissingServiceKey = false;

function createServerClient(key) {
  if (!supabaseUrl || !key) return null;
  return createClient(supabaseUrl, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: { "x-application-name": "cat-helper-server" },
    },
  });
}

export function hasServiceRoleKey() {
  return Boolean(supabaseUrl && serviceKey);
}

export function getServiceRoleClient() {
  if (!hasServiceRoleKey()) return null;
  if (!serviceClient) serviceClient = createServerClient(serviceKey);
  return serviceClient;
}

export function getReadOnlyClient() {
  const service = getServiceRoleClient();
  if (service) return service;
  if (!supabaseUrl || !publicKey) return null;
  if (!publicClient) publicClient = createServerClient(publicKey);
  return publicClient;
}

export function getWriteClient() {
  const service = getServiceRoleClient();
  if (service) return service;

  if (!warnedMissingServiceKey) {
    warnedMissingServiceKey = true;
    console.warn(
      "[server-supabase] SUPABASE_SERVICE_ROLE_KEY / SUPABASE_SECRET_KEY is not set; using the public key as a transitional fallback.",
    );
  }

  if (!supabaseUrl || !publicKey) return null;
  if (!publicClient) publicClient = createServerClient(publicKey);
  return publicClient;
}
