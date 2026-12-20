import { createClient } from "@supabase/supabase-js";
import env from "../config/env";

let supabaseClient = null;

function getSupabaseClient() {
  if (!env.SUPABASE_URL || !env.SUPABASE_ANON_KEY) {
    throw new Error(
      "Image upload is not configured. Missing Supabase environment variables."
    );
  }

  if (!supabaseClient) {
    supabaseClient = createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY);
  }

  return supabaseClient;
}

export default async function UploadFile(file) {
  const supabase = getSupabaseClient();
  const timeStamp = Date.now();
  const fileName = timeStamp + "_" + file.name;

  const { error } = await supabase.storage
    .from("images")
    .upload(fileName, file, {
      cacheControl: "3600",
      upsert: false,
    });

  if (error) {
    throw error;
  }

  const { data: publicUrlData } = supabase.storage
    .from("images")
    .getPublicUrl(fileName);

  return publicUrlData.publicUrl;
}