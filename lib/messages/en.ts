import type { IntakeTiming } from "@/lib/intake-timing";
import { adminMessages } from "./admin";
import { findYourFitMessages } from "./find-your-fit";
import { recruiterMessages } from "./recruiter";

// User-facing text that is built from data lives here, so Bahasa Malaysia can be added next to it.
// Static page copy still sits in the data files beside each page section (components/*/data.ts).
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export const messages = {
  recruiter: recruiterMessages,
  admin: adminMessages,
  findYourFit: findYourFitMessages,
  skipToContent: "Skip to main content",
  notApplicant: "This page is for applicant accounts.",
  pagination: {
    showing: (from: number, to: number, total: number, noun: string) =>
      total <= to - from + 1
        ? `Showing all ${total} ${noun}`
        : `Showing ${from} to ${to} of ${total} ${noun}`,
  },
  feedback: {
    close: "Close",
    cancel: "Cancel",
    confirm: "Confirm",
    areYouSure: "Please check before you continue.",
  },
  logout: {
    title: "Log out?",
    description: "You will need to log in again to use your account.",
    confirm: "Log out",
  },
  auth: {
    loginTitle: "Log in",
    loginIntro: "Use the email and password you signed up with.",
    signupTitle: "Create your account",
    signupIntro:
      "Sign up with an email and a password. You fill in your profile and apply after that.",
    email: "Email",
    password: "Password",
    confirmPassword: "Confirm password",
    passwordHint: (min: number) => `At least ${min} characters.`,
    showPassword: "Show password",
    hidePassword: "Hide password",
    strength: {
      caption: "Password strength",
      checking: "Checking your password...",
      levels: { weak: "Weak", fair: "Fair", good: "Good", strong: "Strong" },
    },
    loginButton: "Log in",
    signupButton: "Create account",
    working: "Please wait...",
    noAccount: "No account yet?",
    haveAccount: "Already have an account?",
    errors: {
      invalid: "Check the email and password and try again.",
      credentials: "The email or password is wrong, or the account cannot log in right now.",
      emailTaken: "An account with this email already exists.",
      passwordMismatch: "The two passwords do not match.",
      signupInvalid: "Enter a valid email and a password that meets the length rule.",
    },
  },
  applications: {
    title: "My applications",
    intro:
      "Follow each application through the five stages. Results show once a stage is finalized for everyone in the intake.",
    empty: "You have not applied to any intake yet.",
    browse: "Browse intakes",
    filterAll: "All",
    status: {
      IN_PROGRESS: "In progress",
      SELECTED: "Selected",
      WAITLISTED: "Waitlisted",
      REJECTED: "Rejected",
      WITHDRAWN: "Withdrawn",
    },
    stageStatus: {
      UPCOMING: "Upcoming",
      IN_REVIEW: "In review",
      PASSED: "Passed",
      FAILED: "Not passed",
    },
    applicationCode: "Application",
    viewIntake: "View intake",
    scheduleTitle: "Your next step",
    scheduleFor: (stage: string) => `${stage} stage`,
    rejectedAt: (stage: string) => `Not selected. You did not pass the ${stage} stage.`,
    rejectedFinal: "Not selected for this intake.",
    withdrawn: "You withdrew this application.",
    waitlisted: "You are on the waitlist. You will be told if a place opens up.",
    selectedPending: (deadline: string) =>
      `Congratulations, you are selected. Accept or decline your offer by the end of ${deadline}.`,
    selectedAccepted: "You accepted your offer.",
    selectedDeclined: "You declined your offer.",
    selectedNoResponse: (deadline: string) =>
      `The offer expired on ${deadline} without a response.`,
    accept: "Accept offer",
    decline: "Decline offer",
    confirmDecline: "Decline this offer? This cannot be undone.",
    confirmAccept: "Accept this offer? Your other applications will be withdrawn.",
    withdraw: "Withdraw application",
    confirmWithdraw: "Withdraw this application? This cannot be undone.",
    working: "Please wait...",
    acceptedOthers: (n: number) =>
      n === 0
        ? "Offer accepted."
        : `Offer accepted. ${n} other ${n === 1 ? "application was" : "applications were"} withdrawn.`,
    declined: "Offer declined.",
    withdrawnDone: "Application withdrawn.",
    errors: {
      invalid: "Something went wrong. Please try again.",
      forbidden: "Log in as an applicant to do this.",
      not_found: "This application could not be found.",
      not_allowed: "You can no longer withdraw this application.",
      not_selected: "This application has no offer to answer.",
      already_responded: "You have already answered this offer.",
      deadline_passed: "The offer deadline has passed.",
      other: "That could not be done right now.",
    },
  },
  documents: {
    title: "Your documents",
    intro:
      "Upload the documents recruiters check at Verification. PDF, JPEG or PNG, up to 5 MB each.",
    requiredTitle: "Required",
    otherTitle: "Other documents",
    catalogueTitle: "Asked for by some intakes",
    catalogueIntro:
      "Upload these only if an intake you want to apply to asks for them; its page lists what it needs. Replacing one later does not change applications you have already submitted.",
    kind: {
      IC_COPY: "Identity card (MyKad) copy",
      ACADEMIC_CERTIFICATE: "Academic certificate",
      PHOTO: "Passport-size photograph",
      OTHER: "Other document",
      SPM_CERTIFICATE: "SPM certificate",
      TRANSCRIPT: "Diploma or degree transcript",
      MUET_RESULT: "MUET result",
      DRIVING_LICENCE: "Driving licence",
      PROFESSIONAL_CERTIFICATE: "Professional certificate",
      BIRTH_CERTIFICATE: "Birth certificate",
    },
    missing: "Not uploaded",
    uploaded: (name: string) => `Uploaded: ${name}`,
    view: "View",
    upload: "Upload",
    replace: "Replace",
    uploading: "Uploading...",
    remove: "Remove",
    confirmRemove: "Remove this document? You will need to upload it again if it is required.",
    uploadDone: (kind: string) => `${kind} uploaded.`,
    removed: "Document removed.",
    chooseFile: "Choose a file",
    noOther: "No other documents.",
    locked:
      "A verified application is using your documents, so your required and other documents can no longer be replaced or removed. You can still add new ones, and change the documents asked for by some intakes.",
    needProfile: "Complete your profile before you upload documents.",
    profileLink: "Go to your profile",
    done: "Done.",
    errors: {
      invalid: "Choose a file and try again.",
      forbidden: "Log in as an applicant to do this.",
      profile_required: "Complete your profile before you upload documents.",
      not_found: "That document could not be found.",
      empty: "That file is empty.",
      too_large: "That file is larger than 5 MB.",
      unsupported_type: "Only PDF, JPEG and PNG files are accepted.",
      too_many: "You have reached the limit of 15 documents.",
      locked: "That document is locked because it has been verified.",
    },
    size: (bytes: number) =>
      bytes < 1024 * 1024
        ? `${Math.max(1, Math.round(bytes / 1024))} KB`
        : `${(bytes / 1024 / 1024).toFixed(1)} MB`,
  },
  notifications: {
    title: "Notifications",
    intro: "Updates about your applications and announcements from recruiters.",
    empty: "No notifications yet.",
    emptyUnread: "No unread notifications.",
    all: "All",
    unread: "Unread",
    markAllRead: "Mark all as read",
    markRead: "Mark as read",
    unreadBadge: "New",
    announcementsTitle: "Announcements",
    announcementsEmpty: "No announcements.",
    announcementFrom: (intake: string) => `About ${intake}`,
    text: {
      "stage.passed": (stage: string) => `You passed the ${stage} stage and moved to the next one.`,
      "stage.rejected": (stage: string) =>
        `You did not pass the ${stage} stage, so your application ended there.`,
      "schedule.set": (stage: string) =>
        `The schedule for the ${stage} stage was set. Check your applications.`,
      "selection.selected": () =>
        "You are selected. Open your applications to accept or decline the offer.",
      "selection.waitlisted": () => "You are on the waitlist for an intake.",
      "selection.rejected": () => "You were not selected for an intake.",
      "selection.promoted": () =>
        "A place opened up and you moved up from the waitlist. Open your applications to answer the offer.",
      "announcement.posted": () => "A recruiter posted a new announcement.",
    },
    unknown: "You have a new update.",
  },
  profile: {
    title: "Your profile",
    intro:
      "Recruiters use these details to check you are eligible. Your IC number, phone and address are only visible to you and to recruiters of the branches you apply to.",
    eligibilityNote:
      "Your date of birth, gender, citizenship and education decide which intakes you can apply to.",
    fullName: "Full name",
    icNumber: "IC number",
    icHint: "12 digits, with or without dashes.",
    dateOfBirth: "Date of birth",
    gender: "Gender",
    citizen: "I am a Malaysian citizen",
    education: "Highest education",
    cgpa: "CGPA",
    cgpaHint: "Between 0.00 and 4.00. Officer and specialist intakes set a minimum.",
    phone: "Phone",
    address: "Address",
    optional: "(optional)",
    save: "Save profile",
    saving: "Saving...",
    saved: "Profile saved.",
    nextApply: "You can now apply to an open intake.",
    browseIntakes: "Browse intakes",
    notApplicant: "Only applicant accounts have a profile.",
    errors: {
      invalid: "Check the highlighted fields and try again.",
      forbidden: "Log in as an applicant to save a profile.",
      ic_taken: "A profile with this IC number already exists.",
    },
    fieldErrors: {
      fullName: "Enter your full name (at least 2 characters).",
      icNumber: "Enter 12 digits.",
      dateOfBirth: "Enter a valid date.",
      gender: "Choose one.",
      education: "Choose one.",
      cgpa: "Enter a CGPA between 0.00 and 4.00 (required for a degree).",
      phone: "Phone is too long.",
      address: "Address is too long.",
    },
  },
  intakeDetail: {
    notFoundTitle: "Intake not found",
    notFoundText: "This intake does not exist or is not open to the public.",
    appliedLabel: "Applied",
    crumbHome: "Home",
    crumbCareers: "Careers",
    crumbIntakes: "Intakes",
    requirementsTitle: "Requirements",
    requirementsIntro:
      "You need to meet these to apply. The medical and fitness limits are checked in the Medical and Physical stages.",
    age: (min: number, max: number) => `Age ${min} to ${max}`,
    ageLabel: "Age",
    signUp: "Sign up",
    logIn: "Log in",
    mapLink: (location: string) => `${location} (opens in Google Maps in a new tab)`,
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
    scheduleTitle: "Schedule",
    scheduleIntro: "Dates and venues appear here once the recruiters set them.",
    tba: "TBA",
    applyTitle: "Apply to this intake",
    applyButton: "Apply now",
    applying: "Applying...",
    applyClosed: "This intake is closed. You can no longer apply.",
    applyUpcoming: (dateTime: string) => `Applications open on ${dateTime} (Malaysia time).`,
    applyVisitor: "Create an account or log in to apply.",
    applyStaff: "Applying is only for applicant accounts.",
    applyDone: "You have applied to this intake.",
    applyWithdrew:
      "You withdrew an earlier application. You can apply again while this intake is open.",
    applyNeedsProfile: "Complete your applicant profile before you apply.",
    profileLink: "Complete your profile",
    applySuccess: "Your application was submitted.",
    applyErrors: {
      invalid: "Something went wrong. Please try again.",
      forbidden: "Log in as an applicant to apply.",
      profile_required: "Complete your applicant profile before you apply.",
      not_found: "This intake is no longer available.",
      not_open: "This intake is not open for applications.",
      already_applied: "You have already applied to this intake.",
      cap_reached:
        "You have reached the limit of active applications. Withdraw one, or wait for a result, before you apply again.",
      not_eligible: "You do not meet the requirements for this intake:",
      requirements_missing: "This intake needs these before you apply:",
      answers_invalid: "Check these answers:",
    },
    eligibilityFailures: {
      NOT_CITIZEN: "You must be a Malaysian citizen.",
      TOO_YOUNG: "You are below the minimum age.",
      TOO_OLD: "You are above the maximum age.",
      EDUCATION: "Your education is below the minimum.",
      CGPA: "Your CGPA is below the minimum.",
    },
  },
  // Labels for the intake requirements catalogue (lib/requirements.ts).
  requirements: {
    item: {
      DOC_SPM_CERTIFICATE: "SPM certificate",
      DOC_TRANSCRIPT: "Diploma or degree transcript",
      DOC_MUET_RESULT: "MUET result",
      DOC_DRIVING_LICENCE: "Driving licence",
      DOC_PROFESSIONAL_CERTIFICATE: "Professional certificate",
      DOC_BIRTH_CERTIFICATE: "Birth certificate",
      NEXT_OF_KIN: "Next of kin",
      MARITAL_STATUS: "Marital status",
      SPM_RESULTS: "SPM results by subject",
      FIELD_OF_STUDY: "Field of study",
      DRIVING_LICENCE_CLASS: "Driving licence classes",
      DECLARATIONS: "Declarations",
      SPORTS_COCURRICULAR: "Sports and co-curricular activities",
    },
    required: "Required",
    optional: "Optional",
    relationship: { PARENT: "Parent", SPOUSE: "Spouse", SIBLING: "Sibling", GUARDIAN: "Guardian", OTHER: "Other" },
    maritalStatus: { SINGLE: "Single", MARRIED: "Married", DIVORCED: "Divorced", WIDOWED: "Widowed" },
    activityLevel: {
      SCHOOL: "School",
      DISTRICT: "District",
      STATE: "State",
      NATIONAL: "National",
      INTERNATIONAL: "International",
    },
    declaration: {
      criminalRecord: "I have a criminal record",
      drugInvolvement: "I have been involved with drugs",
      bankruptcy: "I have been declared bankrupt",
      chronicIllness: "I have a chronic illness or have had major surgery",
      details: "Give details of any 'yes' answer",
      truthful: "I confirm the information I have given is true",
    },
    masked: "Hidden. Reveal it to see it; the reveal is recorded in the audit log.",
    notAnswered: "Not answered",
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
