import { auth } from "../firebase";

/**
 * fetch() as the signed-in user: waits for Firebase to restore the session, then sends
 * the ID token so the API can verify who is calling. Throws when nobody is signed in.
 */
export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) throw new Error("Not signed in");
  const headers = new Headers(init.headers);
  headers.set("Authorization", `Bearer ${await user.getIdToken()}`);
  return fetch(input, { ...init, headers });
}
