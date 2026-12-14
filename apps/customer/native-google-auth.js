import { SocialLogin } from "@capgo/capacitor-social-login";

// Public Google OAuth Web Client ID. Replace this placeholder after creating
// the Web OAuth client in Google Cloud Console. Never place a client secret here.
const GOOGLE_WEB_CLIENT_ID = "696022458577-3uacb6h4ohfut92ciio3dhnaj850ipim.apps.googleusercontent.com";

let initialization;
function makeNonce() {
  const bytes = new Uint8Array(32);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (value) => value.toString(16).padStart(2, "0")).join("");
}
async function sha256Hex(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function getTaskBuddyGoogleCredential() {
  if (!GOOGLE_WEB_CLIENT_ID || GOOGLE_WEB_CLIENT_ID.startsWith("__")) {
    throw new Error("Google Sign-In setup is not finished yet. The Google Web Client ID must be configured.");
  }
  if (!initialization) {
    initialization = SocialLogin.initialize({
      google: {
        webClientId: GOOGLE_WEB_CLIENT_ID,
        mode: "online"
      }
    });
  }
  await initialization;

  const rawNonce = makeNonce();
  const nonceDigest = await sha256Hex(rawNonce);
  const response = await SocialLogin.login({
    provider: "google",
    options: {
      nonce: nonceDigest,
      // Use the standard Credential Manager account chooser and allow all device accounts.
      // A failed native re-auth is handled by the app secure Supabase browser OAuth fallback.
      style: "standard",
      scopes: ["email", "profile"],
      filterByAuthorizedAccounts: false
    }
  });

  const result = response?.result;
  if (result?.responseType !== "online" || !result?.idToken) {
    throw new Error("Google did not return a secure ID token. Please retry.");
  }
  return {
    idToken: result.idToken,
    accessToken: result.accessToken || undefined,
    nonce: rawNonce
  };
}
