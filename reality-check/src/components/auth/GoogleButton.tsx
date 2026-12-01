import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";

// Adjust this path to where AuthContext.tsx lives.
// From src/components/auth/GoogleButton.tsx, "../../AuthContext" means src/AuthContext.tsx
import { useAuth } from "../../../src/pages/Login/AuthContext";

declare global {
  interface Window {
    google?: any;
  }
}

// Set VITE_GOOGLE_CLIENT_ID in frontend/.env
const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined;

const GOOGLE_SCRIPT = "https://accounts.google.com/gsi/client";

const loadGoogleScript = (): Promise<void> =>
  new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) {
      resolve();
      return;
    }

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${GOOGLE_SCRIPT}"]`
    );

    const script = existing ?? document.createElement("script");

    script.addEventListener("load", () => resolve());
    script.addEventListener("error", () =>
      reject(new Error("Could not load Google sign-in."))
    );

    if (!existing) {
      script.src = GOOGLE_SCRIPT;
      script.async = true;
      document.head.appendChild(script);
    }
  });

const GoogleLogo = () => (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path
      fill="#EA4335"
      d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
    />
    <path
      fill="#4285F4"
      d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
    />
    <path
      fill="#FBBC05"
      d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
    />
    <path
      fill="#34A853"
      d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
    />
  </svg>
);

const GoogleButton = ({ label = "Continue with Google" }: { label?: string }) => {
  const { loginWithGoogle } = useAuth();
  const navigate = useNavigate();

  const [busy, setBusy] = useState(false);

  // Load Google's script early, so the popup can open instantly on click
  useEffect(() => {
    loadGoogleScript().catch(() => {
      /* the click handler shows a message if it is still missing */
    });
  }, []);

  const handleClick = () => {
    if (!CLIENT_ID) {
      toast.error(
        "Google sign-in is not set up yet (missing VITE_GOOGLE_CLIENT_ID)."
      );
      return;
    }

    if (!window.google?.accounts?.oauth2) {
      toast.error(
        "Google sign-in is still loading. Please try again in a moment."
      );
      return;
    }

    setBusy(true);

    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: "openid email profile",

      callback: async (response: any) => {
        if (!response?.access_token) {
          setBusy(false);
          toast.error("Google sign-in was cancelled or failed.");
          return;
        }

        try {
          const user = await loginWithGoogle(response.access_token);

          toast.success("Signed in with Google.");
          navigate(user?.is_admin ? "/admin/users" : "/dashboard");
        } catch (err: any) {
          toast.error(err?.message || "Google sign-in failed.");
        } finally {
          setBusy(false);
        }
      },

      // Popup closed without choosing an account
      error_callback: () => setBusy(false),
    });

    client.requestAccessToken({ prompt: "select_account" });
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="
        flex w-full items-center justify-center gap-3
        rounded-xl border border-[#334155]
        bg-[#0F172A]/60 px-5 py-3.5
        font-medium text-slate-100
        transition hover:border-[#A78BFA]
        hover:bg-[#111C33]
        disabled:cursor-not-allowed disabled:opacity-60
      "
    >
      <GoogleLogo />

      {busy ? "Connecting to Google..." : label}
    </button>
  );
};

export default GoogleButton;