import { DEMO_MESSAGE } from "@/demo/query";

/** Edge functions (inviting users, resetting passwords) do not exist in the demo. */
export async function callFunction<T>(_name: string, _body: Record<string, unknown>): Promise<T> {
  throw new Error(DEMO_MESSAGE);
}
