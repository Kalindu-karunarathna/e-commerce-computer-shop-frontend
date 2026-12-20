function normalizeEnvValue(value) {
  if (typeof value !== "string") {
    return "";
  }
  return value.trim().replace(/\/+$/, "");
}

const env = Object.freeze({
  BACKEND_URL: normalizeEnvValue(import.meta.env.VITE_BACKEND_URL),
  GOOGLE_CLIENT_ID: normalizeEnvValue(import.meta.env.VITE_GOOGLE_LOGIN_CLIENT_ID),
  SUPABASE_URL: normalizeEnvValue(import.meta.env.VITE_SUPABASE_URL),
  SUPABASE_ANON_KEY: normalizeEnvValue(import.meta.env.VITE_SUPABASE_ANON_KEY),
});

export default env;
