import type { Session } from "@supabase/supabase-js";

import type { Database } from "@/lib/database.types";
import type { SupabaseClient } from "@supabase/supabase-js";

import { from, rpc, DEMO_MESSAGE } from "./query";

/** The two demo accounts, matching the profiles in the data. */
export const DEMO_USERS = {
  admin: { id: "358012c9-de40-4aa7-b500-af3a5006380f", email: "admin@demo.invalid" },
  staff: { id: "3fe9c00e-0adc-483f-a833-566ad28b1a0a", email: "staff@demo.invalid" },
} as const;

export type DemoRole = keyof typeof DEMO_USERS;

const KEY = "demo-role";

function makeSession(role: DemoRole): Session {
  const u = DEMO_USERS[role];
  return {
    access_token: "demo",
    refresh_token: "demo",
    expires_in: 3600,
    token_type: "bearer",
    user: {
      id: u.id,
      email: u.email,
      aud: "authenticated",
      app_metadata: {},
      user_metadata: {},
      created_at: "",
    },
  } as Session;
}

function storedRole(): DemoRole {
  try {
    return sessionStorage.getItem(KEY) === "staff" ? "staff" : "admin";
  } catch {
    return "admin";
  }
}

type Listener = (event: string, session: Session | null) => void;

let session: Session | null = makeSession(storedRole());
const listeners = new Set<Listener>();

function emit(event: string) {
  window.dispatchEvent(new Event("demo-role"));
  for (const l of listeners) l(event, session);
}

export function currentRole(): DemoRole | null {
  if (!session) return null;
  return session.user.id === DEMO_USERS.staff.id ? "staff" : "admin";
}

/** Switches the demo between the owner and the attendant view. */
export function setDemoRole(role: DemoRole) {
  try {
    sessionStorage.setItem(KEY, role);
  } catch {
    /* private mode: the choice just will not survive a reload */
  }
  session = makeSession(role);
  emit("SIGNED_IN");
}

const auth = {
  getSession: async () => ({ data: { session }, error: null }),
  onAuthStateChange: (cb: Listener) => {
    listeners.add(cb);
    return { data: { subscription: { unsubscribe: () => listeners.delete(cb) } } };
  },
  // Any credentials work. An email containing "staff" signs in as the attendant.
  signInWithPassword: async ({ email }: { email: string; password: string }) => {
    setDemoRole(email.toLowerCase().includes("staff") ? "staff" : "admin");
    return { data: { session }, error: null };
  },
  signOut: async () => {
    session = null;
    emit("SIGNED_OUT");
    return { error: null };
  },
};

const noopChannel = {
  on() {
    return noopChannel;
  },
  subscribe() {
    return noopChannel;
  },
};

const functions = {
  invoke: async () => ({ data: null, error: new Error(DEMO_MESSAGE) }),
};

/** A file-backed stand-in for the Supabase client: the same calls, answered from the snapshot. */
export const demoClient = {
  from,
  rpc,
  auth,
  functions,
  channel: () => noopChannel,
  removeChannel: async () => "ok",
} as unknown as SupabaseClient<Database>;
