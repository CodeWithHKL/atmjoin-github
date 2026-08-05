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
  intakeDetail: {
    notFoundTitle: "Intake not found",
    notFoundText: "This intake does not exist or is not open to the public.",
    backToIntakes: "All intakes",
    quota: (n: number) => `${n} ${n === 1 ? "place" : "places"}`,
    requirementsTitle: "Requirements",
    requirementsIntro:
      "You need to meet these to apply. The medical and fitness limits are checked in the Medical and Physical stages.",
    age: (min: number, max: number) => `Age ${min} to ${max}`,
    ageLabel: "Age",
    signUp: "Sign up",
    logIn: "Log in",
    weightAcademic: "Academic",
    weightAptitude: "Aptitude",
    weightPhysical: "Physical",
    weightInterview: "Interview",
    educationLabel: "Education",
    cgpaLabel: "Minimum CGPA",
    cgpaNone: "Not needed for this track",
    citizenLabel: "Citizenship",
    citizenValue: "Malaysian citizen",
    aptitudeLabel: "Aptitude pass score",
    heightLabel: "Minimum height",
    bmiLabel: "BMI range",
    physicalTitle: "Physical benchmarks",
    physicalIntro: "The limits you must meet in the Physical stage.",
    runLabel: "2.4 km run, within",
    pushUpsLabel: "Push-ups, at least",
    sitUpsLabel: "Sit-ups, at least",
    weightsTitle: "How selection is scored",
    weightsIntro:
      "Each area counts for a share of 100 points. Medical is pass or fail and carries no points.",
    scheduleTitle: "Schedule",
    scheduleIntro: "Dates and venues appear here once the recruiters set them.",
    tba: "TBA",
    applyTitle: "Apply to this intake",
    applyButton: "Apply now",
    applying: "Applying...",
    applyClosed: "This intake is closed. You can no longer apply.",
    applyUpcoming: (date: string) => `Applications open on ${date}.`,
    applyVisitor: "Create an account or log in to apply.",
    applyStaff: "Applying is only for applicant accounts.",
    applyDone: "You have applied to this intake.",
    applyNeedsProfile:
      "Complete your applicant profile before you apply. The profile page is not available yet.",
    applySuccess: "Your application was submitted.",
    applyErrors: {
      invalid: "Something went wrong. Please try again.",
      forbidden: "Log in as an applicant to apply.",
      profile_required:
        "Complete your applicant profile before you apply. The profile page is not available yet.",
      not_found: "This intake is no longer available.",
      not_open: "This intake is not open for applications.",
      already_applied: "You have already applied to this intake.",
      cap_reached:
        "You have reached the limit of active applications. Withdraw one, or wait for a result, before you apply again.",
      not_eligible: "You do not meet the requirements for this intake:",
    },
    eligibilityFailures: {
      NOT_CITIZEN: "You must be a Malaysian citizen.",
      TOO_YOUNG: "You are below the minimum age.",
      TOO_OLD: "You are above the maximum age.",
      EDUCATION: "Your education is below the minimum.",
      CGPA: "Your CGPA is below the minimum.",
    },
  },
  education: { SPM: "SPM or equivalent", DIPLOMA: "Diploma or higher", DEGREE: "Degree" },
  gender: { MALE: "Male", FEMALE: "Female" },
  stage: {
    VERIFICATION: "Verification",
    APTITUDE: "Aptitude",
    MEDICAL: "Medical",
    PHYSICAL: "Physical",
    INTERVIEW: "Interview",
  },
  runTime: (seconds: number) =>
    `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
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
