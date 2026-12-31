/** What the sign-in page says when an email or Google link did not work, by the code in `?error=`. */
const PROBLEMS = {
  // The email was opened in another browser or on another phone, which has no key to finish with.
  // Supabase has already confirmed the address by then.
  pkce_code_verifier_not_found:
    "This link was opened in a different browser. If you just signed up, your email is now confirmed: sign in with your password. Otherwise, ask for a new link here.",
  user_banned: "This account is suspended. Contact support if you think this is a mistake.",
  link_failed:
    "This sign-in link did not work. It may have expired or been used already. Ask for a new one here.",
};

export const isSignInProblem = (code: unknown): code is keyof typeof PROBLEMS =>
  typeof code === "string" && Object.hasOwn(PROBLEMS, code);

/** Our own words for a code. Anything else, such as text someone put in the link, is never shown. */
export const signInProblem = (code: unknown) =>
  code ? PROBLEMS[isSignInProblem(code) ? code : "link_failed"] : null;
