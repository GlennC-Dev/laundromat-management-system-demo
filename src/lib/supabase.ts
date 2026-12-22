import { demoClient } from "@/demo/client";

// Demo build: there is no database. The client below answers every read from a snapshot of the
// demo shop's data kept in the repo, and refuses every write.
export const supabaseConfigured = true;

export const supabase = demoClient;
