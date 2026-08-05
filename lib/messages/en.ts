import type { IntakeTiming } from "@/lib/intake-timing";

// User-facing text that is built from data lives here, so Bahasa Malaysia can be added next to it.
// Static page copy still sits in the data files beside each page section (components/*/data.ts).
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const messages = {
  auth: {
    loginTitle: "Log in",
    loginIntro: "Use the email and password you signed up with.",
    signupTitle: "Create your account",
    signupIntro:
      "Sign up with an email and a password. You fill in your profile and apply after that.",
    email: "Email",
    password: "Password",
    passwordHint: (min: number) => `At least ${min} characters.`,
    loginButton: "Log in",
    signupButton: "Create account",
    working: "Please wait...",
    noAccount: "No account yet?",
    haveAccount: "Already have an account?",
    errors: {
      invalid: "Check the email and password and try again.",
      credentials: "The email or password is wrong, or the account cannot log in right now.",
      emailTaken: "An account with this email already exists.",
      signupInvalid: "Enter a valid email and a password that meets the length rule.",
    },
  },
  intakeTiming(timing: IntakeTiming): string {
    switch (timing.kind) {
      case "opens_in":
        return `Opens in ${plural(timing.days, "day")}`;
      case "closes_in":
        return `${plural(timing.days, "day")} left`;
      case "closes_today":
        return "Closes today";
      case "closed":
        return "Closed";
    }
  },
} as const;
