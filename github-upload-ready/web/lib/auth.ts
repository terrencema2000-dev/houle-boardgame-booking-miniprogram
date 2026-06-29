import { createSupabaseServerClient } from "@/lib/supabase/server";
import { hasSupabaseEnv } from "@/lib/supabase/env";
import type { User } from "@supabase/supabase-js";

export type UserRole = "admin" | "volunteer";

export type UserProfile = {
  id: string;
  name: string;
  role: UserRole;
  avatar_url: string | null;
};

export type SessionContext = {
  user: User;
  profile: UserProfile | null;
};

export async function getSessionContext(): Promise<SessionContext | null> {
  if (!hasSupabaseEnv()) {
    return null;
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return null;
  }

  let profile: UserProfile | null = null;

  try {
    const profileResult = await supabase.from("users").select("id, name, role, avatar_url").eq("id", data.user.id).maybeSingle();
    if (!profileResult.error && profileResult.data) {
      profile = profileResult.data as UserProfile;
    }
  } catch {
    profile = null;
  }

  return {
    user: data.user,
    profile
  };
}
