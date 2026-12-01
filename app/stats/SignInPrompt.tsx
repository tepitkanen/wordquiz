"use client";

import { signInWithGoogle } from "../AccountMenu";
import { Bi } from "../Bi";
import { primaryBtn } from "../styles";

/** Shown on /stats when signed out. Comes back to /stats after Google sign-in. */
export function SignInPrompt() {
  return (
    <div className="flex flex-col items-start gap-4">
      <p>
        <Bi fi="Kirjaudu sisään nähdäksesi tilastosi." en="Sign in to see your stats." />
      </p>
      <button type="button" className={primaryBtn} onClick={() => signInWithGoogle("/stats")}>
        <Bi fi="Kirjaudu Googlella" en="Sign in with Google" />
      </button>
    </div>
  );
}
