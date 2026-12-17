import type { SupportedLanguage } from '../types'

export interface TranslationBundle {
  brandName: string
  tagline: string
  nav: {
    home: string
    schemes: string
    eligibility: string
    documents: string
    journey: string
    assistant: string
    login: string
    dashboard: string
    compare: string
    settings: string
  }
  hero: {
    line1: string
    line2: string
    supporting: string
    scrollIndicator: string
    primaryCta: string
    secondaryCta: string
  }
  intelligence: {
    eyebrow: string
    heading: string
    description: string
    sphereCaption: string
  }
  purpose: {
    eyebrow: string
    heading: string
    lead: string
    body: string
    pillars: readonly { title: string; detail: string }[]
  }
  nextStep: {
    heading: string
    subtext: string
    cta: string
    secondaryCta: string
  }
  footer: {
    about: string
    privacy: string
    officialTitle: string
    disclaimer: string
    copyright: string
  }
  workspace: {
    subtitle: string
    languageLabel: string
    guestTitle: string
    guestBadge: string
    signedInBadge: string
    publicHome: string
    skipToContent: string
    openMenuAria: string
    closeMenuAria: string
    signOutAria: string
    switchLangAriaPrefix: string
  }
  schemesPage: {
    eyebrow: string
    title: string
    subtitle: string
    searchPlaceholder: string
    regionLabel: string
    categoryLabel: string
    allRegions: string
    andhraPradesh: string
    centralIndia: string
    verifiedHeading: string
    centralIssuerFallback: string
    benefitsLabel: string
    seeBenefitDetails: string
    deadlineLabel: string
    studentDeadlineLabel: string
    deadlineNotConfirmed: string
    deadlineClosed: string
    saveLabel: string
    savedLabel: string
    viewDetails: string
    officialPortal: string
    checkEligibilityCta: string
    resetFilters: string
    educationLevelLabel: string
    scholarshipTypeLabel: string
    studentCategoryLabel: string
    applicationStatusLabel: string
    allFilterOption: string
    statusOpen: string
    statusClosed: string
    statusUnconfirmed: string
  }
  schemeDetails: {
    backToExplorer: string
    benefitsTitle: string
    deadlineTitle: string
    officialSourceTitle: string
    rulesTitle: string
    documentsTitle: string
    mandatoryTag: string
    conditionalTag: string
    optionalDoc: string
    applyOnPortal: string
    evaluateEligibility: string
    trackPreparation: string
    trackedInDashboard: string
    bookmarkScheme: string
    savedWorkspace: string
  }
  eligibilityPage: {
    eyebrow: string
    title: string
    subtitle: string
    disclaimerTitle: string
    disclaimerBody: string
    inputsHeading: string
    missingWhyTitle: string
    missingWhyBody: string
    evaluateBtn: string
    evaluatingBtn: string
    summaryEligible: string
    summaryNeedsInfo: string
    summaryNotEligible: string
    viewSchemeChecklist: string
    officialAppLink: string
    explainInAssistant: string
    verdictPotentiallyEligible: string
    verdictNeedsMoreInfo: string
    verdictNotEligible: string
    statusSatisfied: string
    statusNotSatisfied: string
    statusMissingInfo: string
    editAnswersBtn: string
    focusedCheckLabel: string
    checkAllSchemesBtn: string
    priorityInputsTitle: string
    showAllStepsBtn: string
    hideAllStepsBtn: string
    otherSchemesTitle: string
    invalidSchemeTitle: string
    invalidSchemeBody: string
  }
  assistantPage: {
    eyebrow: string
    title: string
    subtitle: string
    privacyTitle: string
    privacyGuestBody: string
    privacyAuthBody: string
    shellTitle: string
    starterHeading: string
    inputPlaceholder: string
    adaptionToggleLabel: string
    adaptionUnavailableHint: string
    eligibilityToggleLabel: string
    sourcesHeading: string
    actionStepsHeading: string
    adaptionBriefHeading: string
    clearChat: string
    whichScholarshipTitle: string
    whichScholarshipHint: string
    searchSchemesPlaceholder: string
    docsZeroAiNote: string
    explainWithAiBtn: string
    suggestedPrompts: readonly string[]
    welcomeMessage: string
  }
  journeyPage: {
    eyebrow: string
    title: string
    subtitle: string
    openTool: string
    notStarted: string
    inProgress: string
    completed: string
  }
  settingsPage: {
    eyebrow: string
    title: string
    subtitle: string
    languageSectionTitle: string
    displayScriptLabel: string
    motionHeading: string
    motionSystem: string
    motionFull: string
    motionReduced: string
    replaySampleLabel: string
    replaySampleHint: string
    accountPrivacyTitle: string
    signedInAccountPrefix: string
    signedInAccountFallback: string
    signedInPrivacyCopy: string
    guestPrivacyCopy: string
    clearDraftsBtn: string
    confirmRegionAria: string
    confirmClearQuestion: string
    confirmClearBtn: string
    cancelBtn: string
    draftsClearedNotice: string
    signOutBtn: string
    signInSyncBtn: string
    backendSectionTitle: string
    aiSectionTitle: string
    recheck: string
    supabaseClientLabel: string
    fastApiLabel: string
    postgresLabel: string
    geminiLabel: string
    adaptionLabel: string
    configuredTag: string
    pendingTag: string
    checkingTag: string
    reachableTag: string
    offlineTag: string
    connectedTag: string
    unverifiedTag: string
    activePrefix: string
    unavailableTag: string
    notConfiguredTag: string
    securityFootnote: string
    reviewPrivacyLink: string
    securityCenterTitle: string
    securityCenterSubtitle: string
    securityEmailStatusLabel: string
    securityEmailConfirmed: string
    securityEmailPending: string
    securityTwoStepLabel: string
    securitySessionLabel: string
    securityProviderLabel: string
    securityRolloutOffBadge: string
    securityOptionalOffBadge: string
    securityActiveBadge: string
    securitySessionVerifiedBadge: string
    securitySessionPasswordOnly: string
    securityProviderReady: string
    securityProviderPending: string
    securityRolloutNotice: string
    securityMandatoryNotice: string
    securityEnableBtn: string
    securityDisableBtn: string
    securityCancelBtn: string
    securityEnterCodeHint: string
    securityVerifyEnableBtn: string
  }
  documentsPage: {
    eyebrow: string
    title: string
    subtitle: string
    privacyTitle: string
    privacyBody: string
    consentLabel: string
    consentWarning: string
    schemeLabel: string
    loadingSchemeLabel: string
    unknownSchemeTitle: string
    unknownSchemeNotice: string
    schemesLoadErrorNotice: string
    retrySchemesBtn: string
    dropTitle: string
    dropHint: string
    chooseFiles: string
    loadSamplesBtn: string
    analyzeBtn: string
    analyzingBtn: string
    clearResultsBtn: string
    readinessTitle: string
    readinessDisclaimer: string
    presentHeading: string
    missingMandatoryHeading: string
    conditionalHeading: string
    unreadableHeading: string
    validityHeading: string
    nextStepsHeading: string
    adaptionPlanHeading: string
    saveChecklistBtn: string
    checklistSavedNotice: string
    signInToSaveHint: string
  }
  auth: {
    skipAnimation: string
    backToHome: string
    gatewayHeadlineLead: string
    gatewayHeadlineAccent: string
    gatewaySub: string
    loginBadge: string
    loginHeading: string
    loginSubtitle: string
    registerBadge: string
    registerHeading: string
    registerSubtitle: string
    fullNameLabel: string
    fullNamePlaceholder: string
    stateLabel: string
    statePlaceholder: string
    emailLabel: string
    emailPlaceholder: string
    passwordLabel: string
    passwordPlaceholder: string
    registerPasswordPlaceholder: string
    showPasswordAria: string
    hidePasswordAria: string
    signInBtn: string
    signingInBtn: string
    createAccountBtn: string
    creatingAccountBtn: string
    newCitizenPrompt: string
    createAccountLink: string
    existingCitizenPrompt: string
    signInLink: string
    guestBtn: string
    privacyNoteLogin: string
    privacyNoteRegister: string
    privacyPolicyLink: string
    supabaseMissingTitle: string
    supabaseMissingLogin: string
    supabaseMissingRegister: string
    otpBadge: string
    otpHeading: string
    otpSubtitle: string
    otpSentToPrefix: string
    otpExpiresLabel: string
    otpExpiredLabel: string
    otpAttemptsPrefix: string
    otpVerifyBtn: string
    otpVerifyingBtn: string
    otpResendReadyBtn: string
    otpResendWaitPrefix: string
    otpSendingCode: string
    otpChangeAccountBtn: string
    otpSecurityNote: string
  }
  intelligenceHub: {
    eyebrow: string
    title: string
    subtitle: string
    findMyScholarshipsBtn: string
    refreshMatchesBtn: string
    matchingInProgress: string
    tabEligible: string
    tabNeedsInfo: string
    tabNotEligible: string
    tabAll: string
    coverageLabel: string
    coverageHint: string
    rulesMetPrefix: string
    rulesUnmetPrefix: string
    rulesMissingPrefix: string
    missingProfileTitle: string
    missingProfileAction: string
    nextActionHeading: string
    priorityActionsTitle: string
    inspectGraphBtn: string
    hideGraphBtn: string
    ruleBreakdownSummary: string
    addToCompareBtn: string
    inCompareBtn: string
    compareLimitHint: string
    compareBarTitle: string
    compareSelectedBtn: string
    clearCompareBtn: string
    compareEyebrow: string
    compareTitle: string
    compareSubtitle: string
    compareEmptyTitle: string
    compareEmptyBody: string
    compareDifferencesTitle: string
    dimEligibility: string
    dimBenefits: string
    dimRegion: string
    dimAcademics: string
    dimIncome: string
    dimDocuments: string
    dimReadiness: string
    dimDeadline: string
    dimOfficialLink: string
    emptyGroupNotice: string
  }
  prepWorkspace: {
    eyebrow: string
    title: string
    subtitle: string
    schemeSelectLabel: string
    generatePlanBtn: string
    regeneratePlanBtn: string
    refreshStateBtn: string
    generatingPlan: string
    refreshingState: string
    adaptionBadge: string
    deterministicBadge: string
    materialChangeBanner: string
    nextActionHeading: string
    summaryHeading: string
    actionsHeading: string
    checklistHeading: string
    applicationStageLabel: string
    stageNotStarted: string
    stagePreparing: string
    stageApplied: string
    stageCompleted: string
    missingRulesHeading: string
    officialSourcesHeading: string
    limitationsHeading: string
    mandatoryTag: string
    conditionalTag: string
    manualOnlyTag: string
    readinessLabel: string
    completedTag: string
    pendingTag: string
    priorityHigh: string
    priorityMedium: string
    priorityAdvisory: string
    dependencyPrefix: string
    completionPrefix: string
    openPrepBtn: string
  }
  reportExport: {
    triggerSingleBtn: string
    triggerCompareBtn: string
    modalEyebrow: string
    compareModalEyebrow: string
    compareModalTitle: string
    languageLabel: string
    switchEnglishBtn: string
    privacyHeading: string
    includeNameLabel: string
    includeNameAccountHint: string
    includeNameGuestHint: string
    guestNamePlaceholder: string
    loadingPreview: string
    staleNotice: string
    sectionsTitle: string
    excludedTitle: string
    displayNameStatusLabel: string
    omittedValue: string
    downloadBtn: string
    downloadingBtn: string
    closeBtn: string
    readyNotice: string
    openFallbackLink: string
  }
}

export const TRANSLATIONS: Record<SupportedLanguage, TranslationBundle> = {
  en: {
    brandName: 'JANASATHI AI',
    tagline: 'From Complexity to Clarity.',
    nav: {
      home: 'Home',
      schemes: 'Schemes',
      eligibility: 'Eligibility',
      documents: 'Documents',
      journey: 'My Journey',
      assistant: 'AI Assistant',
      login: 'Login',
      dashboard: 'Dashboard',
      compare: 'Compare',
      settings: 'Settings',
    },
    hero: {
      line1: 'Complexity ends.',
      line2: 'Possibilities begin.',
      supporting:
        'Discover the opportunities you deserve. Understand eligibility, prepare your documents, and navigate government schemes with confidence.',
      scrollIndicator: 'Scroll to Explore',
      primaryCta: 'Explore Scholarships',
      secondaryCta: 'Check My Eligibility',
    },
    intelligence: {
      eyebrow: '02 / Civic Intelligence Architecture',
      heading: 'Every public pathway, brought into focus.',
      description:
        'Government circulars, eligibility clauses, and scattered portals create needless friction. Our intelligence engine organizes public schemes, documents, and regional guidance into clear human steps.',
      sphereCaption: 'Interactive AI Intelligence Core — Move cursor to inspect',
    },
    purpose: {
      eyebrow: '03 / Intelligence With Purpose',
      heading: 'Intelligence. With purpose.',
      lead: 'JANASATHI simplifies government information, removes language barriers, and helps every citizen understand real opportunities.',
      body: 'From rural households navigating scholarships in Telugu or Hindi to first-time applicants decoding rejection notices, clarity restores dignity to public access—without false promises or bureaucracy.',
      pillars: [
        {
          title: 'Clarity Over Jargon',
          detail: 'Translates dense administrative requirements into transparent, step-by-step checklists.',
        },
        {
          title: 'Multilingual Dignity',
          detail: 'Designed natively for English, Telugu, and Hindi scripts so language never blocks opportunity.',
        },
        {
          title: 'Citizen-First Transparency',
          detail: 'Points directly to official Government of India portals without inventing approvals or claims.',
        },
      ],
    },
    nextStep: {
      heading: 'Your next step starts here.',
      subtext:
        'Explore verified Central and Andhra Pradesh scholarships, check eligibility rules, and prepare your documents without mandatory registration.',
      cta: 'Explore Opportunities',
      secondaryCta: 'Check Eligibility',
    },
    footer: {
      about: 'About',
      privacy: 'Privacy',
      officialTitle: 'Official Government Sources',
      disclaimer:
        'Independent Platform Disclaimer: JANASATHI AI is an independent civic intelligence initiative built for Rack It Up 2026. It is not an official Government of India portal and does not guarantee scheme approval or benefit disbursement.',
      copyright: '© 2026 JANASATHI AI. All rights reserved.',
    },
    workspace: {
      subtitle: 'Student Workspace',
      languageLabel: 'Language',
      guestTitle: 'Citizen Guest',
      guestBadge: 'Guest mode',
      signedInBadge: 'Signed in',
      publicHome: 'Public Home',
      skipToContent: 'Skip to workspace content',
      openMenuAria: 'Open workspace menu',
      closeMenuAria: 'Close workspace menu',
      signOutAria: 'Sign out of JANASATHI AI',
      switchLangAriaPrefix: 'Switch workspace language to',
    },
    schemesPage: {
      eyebrow: 'Scholarships',
      title: 'Explore verified scholarships.',
      subtitle: 'Search verified Andhra Pradesh and Central Government scholarships with official portal links and transparent student deadlines.',
      searchPlaceholder: 'Search scholarships by name, ministry, or keyword (e.g., Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'Region:',
      categoryLabel: 'Category:',
      allRegions: 'All Regions',
      andhraPradesh: 'Andhra Pradesh',
      centralIndia: 'Central Government',
      verifiedHeading: 'Verified Government Schemes',
      centralIssuerFallback: 'Central Government',
      benefitsLabel: 'Benefits',
      seeBenefitDetails: 'See benefit details',
      deadlineLabel: 'Deadline:',
      studentDeadlineLabel: 'Student deadline:',
      deadlineNotConfirmed: 'Deadline not confirmed',
      deadlineClosed: 'Closed',
      saveLabel: 'Save',
      savedLabel: 'Saved',
      viewDetails: 'View details',
      officialPortal: 'Official portal',
      checkEligibilityCta: 'Check My Eligibility Across Schemes',
      resetFilters: 'Reset Filters',
      educationLevelLabel: 'Education Level:',
      scholarshipTypeLabel: 'Scholarship Type:',
      studentCategoryLabel: 'Student Category:',
      applicationStatusLabel: 'Application Status:',
      allFilterOption: 'All',
      statusOpen: 'Open Window',
      statusClosed: 'Closed Window',
      statusUnconfirmed: 'Deadline Unconfirmed',
    },
    schemeDetails: {
      backToExplorer: 'Back to Scheme Explorer',
      benefitsTitle: 'Verified Benefits',
      deadlineTitle: 'Application Deadline',
      officialSourceTitle: 'Official Source',
      rulesTitle: 'Official Eligibility Conditions',
      documentsTitle: 'Required Documents',
      mandatoryTag: 'Mandatory',
      conditionalTag: 'Conditional',
      optionalDoc: '(If applicable)',
      applyOnPortal: 'Apply on Official Portal',
      evaluateEligibility: 'Evaluate My Eligibility',
      trackPreparation: 'Track Preparation',
      trackedInDashboard: 'Tracked in Dashboard',
      bookmarkScheme: 'Bookmark Scheme',
      savedWorkspace: 'Saved in Workspace',
    },
    eligibilityPage: {
      eyebrow: 'Eligibility Check',
      title: 'Which scholarships could I qualify for?',
      subtitle: 'Answer only what you know right now. Any question you leave blank stays marked for your review—we never guess or invent your eligibility.',
      disclaimerTitle: 'No Guarantee Disclaimer',
      disclaimerBody: 'JANASATHI AI checks documented eligibility conditions transparently and links directly to official sources. Meeting criteria indicates potential eligibility only and never guarantees government approval.',
      inputsHeading: 'Your details',
      missingWhyTitle: 'Why skipped answers need review',
      missingWhyBody: 'When a required detail (such as income or percentile) is left blank, we keep that rule marked for manual review so we never over-promise or disqualify you by mistake.',
      evaluateBtn: 'Evaluate Eligibility',
      evaluatingBtn: 'Evaluating Official Rules...',
      summaryEligible: 'Potentially Eligible',
      summaryNeedsInfo: 'Needs Review',
      summaryNotEligible: 'Not Eligible',
      viewSchemeChecklist: 'View Full Scheme & Checklist',
      officialAppLink: 'Official Application Link',
      explainInAssistant: 'Explain Result in AI Assistant',
      verdictPotentiallyEligible: 'Potentially Eligible (All Checked Rules Met)',
      verdictNeedsMoreInfo: 'Additional Information Required',
      verdictNotEligible: 'Not Eligible (Mandatory Rule Unmet)',
      statusSatisfied: 'Satisfied',
      statusNotSatisfied: 'Not satisfied',
      statusMissingInfo: 'Additional information required',
      editAnswersBtn: 'Edit answers',
      focusedCheckLabel: 'Focused Scholarship Check',
      checkAllSchemesBtn: 'Check all schemes',
      priorityInputsTitle: 'Priority Questions for Selected Scholarship',
      showAllStepsBtn: 'Show full 4-step questionnaire',
      hideAllStepsBtn: 'Hide extra steps',
      otherSchemesTitle: 'Other Evaluated Scholarships',
      invalidSchemeTitle: 'Selected scholarship not found',
      invalidSchemeBody: 'We could not match that scholarship slug in our published registry. Showing the general eligibility check across all verified schemes instead.',
    },
    assistantPage: {
      eyebrow: 'AI Assistant',
      title: 'Ask questions in your language.',
      subtitle: 'Ask in English, Telugu, or Hindi. Answers stay grounded in verified scholarship records with official portal links.',
      privacyTitle: 'Privacy & Grounding Protection',
      privacyGuestBody: 'Guest Session: Your queries never require login, and Aadhaar numbers, phone numbers, and emails are redacted before reaching external AI APIs.',
      privacyAuthBody: 'Authenticated Session: Your account credentials, email, and user ID stay strictly within Supabase Auth/PostgreSQL and are never sent to Gemini or Adaption AI.',
      shellTitle: 'JANASATHI Scholarship Guide',
      starterHeading: 'Suggested Questions',
      inputPlaceholder: 'Ask which documents you need, Fresh vs Renewal rules, or AP scholarship deadlines...',
      adaptionToggleLabel: 'Include plain-language action brief (Adaption AI)',
      adaptionUnavailableHint: 'Requires server-side ADAPTION_API_KEY',
      eligibilityToggleLabel: 'Include my latest eligibility summary (no personal identifiers)',
      sourcesHeading: 'Verified Official Citations',
      actionStepsHeading: 'Actionable Next Steps',
      adaptionBriefHeading: 'Adaption AI Plain-Language Brief',
      clearChat: 'New Conversation',
      whichScholarshipTitle: 'Which scholarship?',
      whichScholarshipHint: 'Choose a verified scholarship below to inspect its mandatory and conditional document checklist first—without calling an external AI model.',
      searchSchemesPlaceholder: 'Search scholarships by name or department...',
      docsZeroAiNote: 'Shown directly from official published guidelines (no AI call needed).',
      explainWithAiBtn: 'Ask AI to explain document nuances',
      suggestedPrompts: [
        'What documents do I need for this scholarship?',
        'Compare PM-USP CSSS Fresh Class 12 Board percentile vs Renewal requirements.',
        'What asset and Convener Quota rules apply to Andhra Pradesh Post-Matric RTF & MTF?',
      ],
      welcomeMessage:
        'Namaste! Ask me about any verified Andhra Pradesh or Central scholarship in English, Telugu, or Hindi. I check verified scholarship records first, cite official portals, and never fabricate deadlines or approval guarantees.',
    },
    journeyPage: {
      eyebrow: 'My Journey',
      title: 'Your scholarship preparation steps.',
      subtitle: 'Keep track from choosing a scholarship to gathering documents and submitting on the official portal.',
      openTool: 'Open Tool',
      notStarted: 'Not Started',
      inProgress: 'In Progress',
      completed: 'Ready',
    },
    settingsPage: {
      eyebrow: 'Preferences & Accessibility',
      title: 'Language, motion, and connection status.',
      subtitle: 'Choose your display language, reduce animation motion, manage local drafts, and check live service connectivity.',
      languageSectionTitle: 'Language & Animation',
      displayScriptLabel: 'Display & AI Response Script',
      motionHeading: 'Accessibility & Motion Preference',
      motionSystem: 'Match System',
      motionFull: 'Full Motion',
      motionReduced: 'Reduced Motion',
      replaySampleLabel: 'Replay Intro Sequence',
      replaySampleHint: 'Replays the six-second cinematic intro animation once on the home screen.',
      accountPrivacyTitle: 'Account & Privacy Controls',
      signedInAccountPrefix: 'Signed in as',
      signedInAccountFallback: 'authenticated citizen',
      signedInPrivacyCopy: 'Your profile and saved checklists sync securely under Supabase Row-Level Security.',
      guestPrivacyCopy: 'Browsing in guest mode. Draft answers and milestones stay only inside your browser.',
      clearDraftsBtn: 'Clear Local Browser Drafts',
      confirmRegionAria: 'Confirm local draft deletion',
      confirmClearQuestion: 'Clear saved guest drafts?',
      confirmClearBtn: 'Confirm Clear',
      cancelBtn: 'Cancel',
      draftsClearedNotice: 'Local browser drafts and unauthenticated progress reset.',
      signOutBtn: 'Sign Out',
      signInSyncBtn: 'Sign In to Sync Across Devices',
      backendSectionTitle: 'Backend & Database Status',
      aiSectionTitle: 'AI & Multilingual Services',
      recheck: 'Recheck',
      supabaseClientLabel: 'Frontend Supabase Client',
      fastApiLabel: 'FastAPI Backend',
      postgresLabel: 'Supabase PostgreSQL',
      geminiLabel: 'Gemini AI (Server-Side)',
      adaptionLabel: 'Adaption AI Failover',
      configuredTag: 'Configured',
      pendingTag: 'Pending',
      checkingTag: 'Checking...',
      reachableTag: 'Reachable',
      offlineTag: 'Offline',
      connectedTag: 'Connected',
      unverifiedTag: 'Pending / Unverified',
      activePrefix: 'Active',
      unavailableTag: 'Unavailable',
      notConfiguredTag: 'Not configured',
      securityFootnote: 'All API credentials stay strictly server-side inside FastAPI and never appear in browser bundles.',
      reviewPrivacyLink: 'Review Privacy Policy',
      securityCenterTitle: 'Security Center',
      securityCenterSubtitle: 'Email confirmation, two-step verification status, and current session authorization.',
      securityEmailStatusLabel: 'Registered Email Confirmation',
      securityEmailConfirmed: 'Confirmed',
      securityEmailPending: 'Confirmation Pending',
      securityTwoStepLabel: 'Email Two-Step Verification',
      securitySessionLabel: 'Current Session Verification',
      securityProviderLabel: 'Email Verification Delivery',
      securityRolloutOffBadge: 'Staged (Controlled Rollout Paused)',
      securityOptionalOffBadge: 'Optional (Not Enabled)',
      securityActiveBadge: 'Enabled (Email OTP)',
      securitySessionVerifiedBadge: 'Email Code Verified',
      securitySessionPasswordOnly: 'Password Session Only',
      securityProviderReady: 'Configured (Resend)',
      securityProviderPending: 'Awaiting Provider Setup',
      securityRolloutNotice: 'Email two-step verification is staged behind a controlled server rollout flag. Existing password sign-in remains active until verified transactional email delivery is enabled.',
      securityMandatoryNotice: 'Email two-step verification is active under mandatory security policy for all workspace sign-ins.',
      securityEnableBtn: 'Enable Email Two-Step Verification',
      securityDisableBtn: 'Disable Email Two-Step Verification',
      securityCancelBtn: 'Cancel Setup',
      securityEnterCodeHint: 'Enter the six-digit security code sent to your email to confirm delivery and activate protection.',
      securityVerifyEnableBtn: 'Confirm & Enable Two-Step Verification',
    },
    documentsPage: {
      eyebrow: 'Document Check',
      title: 'Check which documents are ready.',
      subtitle: 'Inspect required certificates without uploading files, or upload redacted PDF/JPG/PNG files up to 10 MB to check in-memory readiness.',
      privacyTitle: 'Privacy & Non-Retention Safeguards',
      privacyBody: 'Raw files are validated in memory only and never saved to disk or sent to Adaption AI. Do NOT upload Aadhaar, PAN, bank passbooks, or passwords—confirm those privately in the checklist below.',
      consentLabel: 'I give explicit consent to inspect uploaded files temporarily in memory via Gemini without storing them.',
      consentWarning: 'Please tick the explicit AI processing consent checkbox above before running document analysis.',
      schemeLabel: 'Target Verified Scholarship',
      loadingSchemeLabel: 'Loading scholarship details...',
      unknownSchemeTitle: 'Scholarship not found in current list',
      unknownSchemeNotice: 'This link points to an unknown scholarship identifier. Select a scholarship from the list below or retry loading.',
      schemesLoadErrorNotice: 'Could not load the verified scholarship list from the backend.',
      retrySchemesBtn: 'Retry loading list',
      dropTitle: 'Drag & drop certificates here, or select files',
      dropHint: 'Supports PDF, JPG, JPEG, PNG up to 10 MB per file (max 8 per batch). Unreadable scans are flagged for manual review.',
      chooseFiles: 'Choose Documents',
      loadSamplesBtn: 'Load Synthetic Sample Pack',
      analyzeBtn: 'Analyze Documents & Check Readiness',
      analyzingBtn: 'Validating Signatures & Analyzing Documents...',
      clearResultsBtn: 'Clear Results & Files',
      readinessTitle: 'Application Document Readiness',
      readinessDisclaimer: 'Document readiness tracks checklist completeness only—it never certifies document authenticity, determines scheme eligibility, or guarantees government approval.',
      presentHeading: 'Required Documents Present / Verified',
      missingMandatoryHeading: 'Missing Mandatory Documents',
      conditionalHeading: 'Conditional / Optional Documents',
      unreadableHeading: 'Unreadable / Manual Review Needed',
      validityHeading: 'Potential Validity Warnings',
      nextStepsHeading: 'Personalized Next Steps',
      adaptionPlanHeading: 'Adaption AI Preparation Plan',
      saveChecklistBtn: 'Save Readiness Checklist to Dashboard',
      checklistSavedNotice: 'Checklist state persisted securely to your Supabase workspace via RLS.',
      signInToSaveHint: 'Guest mode: Sign in on /login if you want to sync checklist progress to your cloud Dashboard.',
    },
    auth: {
      skipAnimation: 'Skip',
      backToHome: 'Back to Home',
      gatewayHeadlineLead: 'Every opportunity',
      gatewayHeadlineAccent: 'begins with access.',
      gatewaySub: 'Discover opportunities, understand your eligibility and prepare with confidence.',
      loginBadge: 'Citizen Access',
      loginHeading: 'Welcome back.',
      loginSubtitle: 'Continue your scholarship journey.',
      registerBadge: 'New Citizen Account',
      registerHeading: 'Create your account.',
      registerSubtitle: 'Save eligible schemes and track your preparation privately.',
      fullNameLabel: 'Full Name',
      fullNamePlaceholder: 'e.g., Sai Kiran',
      stateLabel: 'State / Union Territory (optional)',
      statePlaceholder: 'e.g., Andhra Pradesh',
      emailLabel: 'Email Address',
      emailPlaceholder: 'citizen@example.in',
      passwordLabel: 'Password',
      passwordPlaceholder: 'Enter your password',
      registerPasswordPlaceholder: 'Minimum 6 characters',
      showPasswordAria: 'Show password',
      hidePasswordAria: 'Hide password',
      signInBtn: 'Sign In',
      signingInBtn: 'Signing In...',
      createAccountBtn: 'Create Account',
      creatingAccountBtn: 'Creating Account...',
      newCitizenPrompt: 'New to JANASATHI AI?',
      createAccountLink: 'Create an account',
      existingCitizenPrompt: 'Already have an account?',
      signInLink: 'Sign In',
      guestBtn: 'Browse Schemes as Guest',
      privacyNoteLogin: 'Your saved scholarships and checklists stay private to your account.',
      privacyNoteRegister: 'We never ask for Aadhaar numbers, PAN cards, or banking passwords.',
      privacyPolicyLink: 'Privacy Policy',
      supabaseMissingTitle: 'Authentication Configuration Missing',
      supabaseMissingLogin: 'Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY locally to enable account sign-in.',
      supabaseMissingRegister: 'Configure VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY locally to register accounts.',
      otpBadge: 'Two-Step Verification',
      otpHeading: 'Verify your identity.',
      otpSubtitle: 'Enter the six-digit security code sent to your registered email.',
      otpSentToPrefix: 'Sent to registered address:',
      otpExpiresLabel: 'Code expires in',
      otpExpiredLabel: 'Code expired — request a new security code.',
      otpAttemptsPrefix: 'Remaining attempts:',
      otpVerifyBtn: 'Verify and Continue',
      otpVerifyingBtn: 'Verifying Code...',
      otpResendReadyBtn: 'Resend Security Code',
      otpResendWaitPrefix: 'Resend available in',
      otpSendingCode: 'Sending security verification code...',
      otpChangeAccountBtn: 'Change Account / Sign Out',
      otpSecurityNote: 'Never share your six-digit verification code with anyone. Codes expire after 5 minutes and work only once for this session.',
    },
    intelligenceHub: {
      eyebrow: 'Personalized Scholarship Intelligence',
      title: 'Matched opportunities for your profile.',
      subtitle: 'Rule-by-rule check across documented official conditions—organizing scholarships by eligibility, missing profile details, and clear next actions.',
      findMyScholarshipsBtn: 'Find My Scholarships',
      refreshMatchesBtn: 'Refresh Matches',
      matchingInProgress: 'Evaluating verified rules...',
      tabEligible: 'Potentially Eligible',
      tabNeedsInfo: 'Additional Info Required',
      tabNotEligible: 'Mandatory Conditions Not Met',
      tabAll: 'All Evaluated',
      coverageLabel: 'Requirement Coverage',
      coverageHint: 'Percentage of scheme rules you supplied inputs for. Coverage tracks profile completeness only and never overrides eligibility or guarantees approval.',
      rulesMetPrefix: 'Satisfied',
      rulesUnmetPrefix: 'Unmet',
      rulesMissingPrefix: 'Unknown',
      missingProfileTitle: 'Missing profile details needed to unlock clarity',
      missingProfileAction: 'Complete Missing Profile',
      nextActionHeading: 'Recommended Next Action',
      priorityActionsTitle: 'Personalized Next Actions',
      inspectGraphBtn: 'Inspect Decision Graph',
      hideGraphBtn: 'Hide Decision Graph',
      ruleBreakdownSummary: 'Rule-by-Rule Explanation',
      addToCompareBtn: 'Compare',
      inCompareBtn: 'Comparing',
      compareLimitHint: 'You can compare up to 3 scholarships side by side.',
      compareBarTitle: 'Selected to Compare',
      compareSelectedBtn: 'Compare Side by Side',
      clearCompareBtn: 'Clear',
      compareEyebrow: 'Side-by-Side Comparison Engine',
      compareTitle: 'Compare verified scholarships clearly.',
      compareSubtitle: 'Review financial benefits, eligibility verdicts, income caps, mandatory documents, and authentic preparation readiness across up to three scholarships.',
      compareEmptyTitle: 'Select scholarships to compare',
      compareEmptyBody: 'Pick up to three schemes below—or from Schemes, Eligibility, or Dashboard—to examine every mandatory requirement side by side.',
      compareDifferencesTitle: 'Meaningful Differences & Eligibility Guardrails',
      dimEligibility: 'Personal Eligibility & Rules',
      dimBenefits: 'Verified Financial Benefits',
      dimRegion: 'Applicable Region & Issuer',
      dimAcademics: 'Academic Requirements',
      dimIncome: 'Income & Asset Conditions',
      dimDocuments: 'Mandatory Documents',
      dimReadiness: 'Preparation Readiness',
      dimDeadline: 'Application Deadline',
      dimOfficialLink: 'Official Application Portal',
      emptyGroupNotice: 'No scholarships fall in this classification for your current profile.',
    },
    prepWorkspace: {
      eyebrow: 'Adaption AI Preparation Agent',
      title: 'Personalized Application Preparation Workspace',
      subtitle:
        'Dependency-ordered guidance grounded in deterministic eligibility rules, missing profile fields, and your confirmed document checklist.',
      schemeSelectLabel: 'Target Scholarship',
      generatePlanBtn: 'Generate Adaption AI Plan',
      regeneratePlanBtn: 'Regenerate Plan',
      refreshStateBtn: 'Refresh Readiness',
      generatingPlan: 'Adaption AI (Qwen3.5-397B) is preparing your plan…',
      refreshingState: 'Updating checklist readiness…',
      adaptionBadge: 'Adaption AI · qwen3.5-397b',
      deterministicBadge: 'Deterministic Preparation Checklist',
      materialChangeBanner:
        'Your preparation progress or eligibility inputs changed since your last AI plan. Click Regenerate Plan to align recommendations.',
      nextActionHeading: 'High-Priority Next Action',
      summaryHeading: 'Evidence-Grounded Strategy',
      actionsHeading: 'Prioritized Action Steps',
      checklistHeading: 'Interactive Preparation Checklist',
      applicationStageLabel: 'Preparation Stage',
      stageNotStarted: 'Not Started',
      stagePreparing: 'Preparing Documents',
      stageApplied: 'Ready to Apply',
      stageCompleted: 'Submitted on Portal',
      missingRulesHeading: 'Eligibility Gaps & Unmet Clauses',
      officialSourcesHeading: 'Official Sources & Portal Links',
      limitationsHeading: 'Important Limitations',
      mandatoryTag: 'Mandatory',
      conditionalTag: 'Conditional',
      manualOnlyTag: 'Private check only (never send raw IDs to AI)',
      readinessLabel: 'Mandatory Ready',
      completedTag: 'Completed',
      pendingTag: 'Pending',
      priorityHigh: 'High Priority',
      priorityMedium: 'Recommended Next',
      priorityAdvisory: 'Advisory Check',
      dependencyPrefix: 'Depends on',
      completionPrefix: 'Done when',
      openPrepBtn: 'Open Prep Plan',
    },
    reportExport: {
      triggerSingleBtn: 'Export PDF',
      triggerCompareBtn: 'Comparison PDF',
      modalEyebrow: 'Authoritative Readiness Dossier Preview',
      compareModalEyebrow: 'Side-by-Side Comparison Dossier Preview',
      compareModalTitle: 'Scholarship Comparison Report',
      languageLabel: 'PDF Export Language',
      switchEnglishBtn: 'Switch to English export',
      privacyHeading: 'Privacy Safeguard (Excluded by Default)',
      includeNameLabel: 'Include display name on cover',
      includeNameAccountHint: 'Includes account name:',
      includeNameGuestHint: 'Optional cover label (never includes IDs, email, or phone).',
      guestNamePlaceholder: 'Optional cover name (e.g., First Name)',
      loadingPreview: 'Computing authoritative eligibility, readiness, and roadmap preview…',
      staleNotice:
        'Your profile or checklist changed after this Adaption AI roadmap was created. Task completion statuses in the PDF are synced to your latest checklist.',
      sectionsTitle: 'Included in Exported PDF',
      excludedTitle: 'Excluded for Citizen Privacy',
      displayNameStatusLabel: 'Cover Display Name',
      omittedValue: 'Omitted (Private Default)',
      downloadBtn: 'Download PDF Report',
      downloadingBtn: 'Generating PDF…',
      closeBtn: 'Close',
      readyNotice: 'PDF ready',
      openFallbackLink: 'Open PDF',
    },
  },
  te: {
    brandName: 'JANASATHI AI',
    tagline: 'సంక్లిష్టత నుండి స్పష్టత వైపు.',
    nav: {
      home: 'హోమ్',
      schemes: 'పథకాలు',
      eligibility: 'అర్హత',
      documents: 'పత్రాలు',
      journey: 'నా ప్రయాణం',
      assistant: 'AI సహాయకుడు',
      login: 'లాగిన్',
      dashboard: 'డాష్‌బోర్డ్',
      compare: 'పోల్చండి',
      settings: 'సెట్టింగ్స్',
    },
    hero: {
      line1: 'సంక్లిష్టత ముగుస్తుంది.',
      line2: 'అవకాశాలు మొదలవుతాయి.',
      supporting:
        'మీకు అర్హత ఉన్న అవకాశాలను కనుగొనండి. అర్హతను అర్థం చేసుకోండి, పత్రాలను సిద్ధం చేయండి మరియు ప్రభుత్వ పథకాలను విశ్వాసంతో అన్వేషించండి.',
      scrollIndicator: 'తెలుసుకోవడానికి స్క్రోల్ చేయండి',
      primaryCta: 'స్కాలర్‌షిప్‌లను అన్వేషించండి',
      secondaryCta: 'నా అర్హతను తనిఖీ చేయండి',
    },
    intelligence: {
      eyebrow: '02 / పౌర సేవల మేధస్సు',
      heading: 'ప్రతి ప్రభుత్వ సేవ, స్పష్టమైన దిశలో.',
      description:
        'ప్రభుత్వ నిబంధనలు, అర్హత షరతులు మరియు విడివిడిగా ఉన్న పోర్టల్స్ పౌరులకు అడ్డంకి కాకూడదు. జనసాథి AI పథకాలు, పత్రాలు మరియు మార్గదర్శనాన్ని సరళంగా అనుసంధానిస్తుంది.',
      sphereCaption: 'ఇంటరాక్టివ్ AI కోర్ — కర్సర్‌తో అన్వేషించండి',
    },
    purpose: {
      eyebrow: '03 / స్పష్టమైన లక్ష్యంతో మేధస్సు',
      heading: 'మేధస్సు. స్పష్టమైన లక్ష్యంతో.',
      lead: 'జనసాథి ప్రభుత్వ సమాచారాన్ని సరళీకరిస్తుంది, భాషా అడ్డంకులను తొలగిస్తుంది మరియు పౌరులకు అందుబాటులో ఉన్న అవకాశాలను అర్థం చేసుకోవడానికి సహాయపడుతుంది.',
      body: 'తెలుగు లేదా హిందీలో విద్యార్థి వేతనాలను తెలుసుకోవడం నుండి పత్రాల లోపాలను అర్థం చేసుకోవడం వరకు, స్పష్టత ప్రతి పౌరునికి గౌరవాన్ని అందిస్తుంది.',
      pillars: [
        {
          title: 'సంక్లిష్టత లేని సమాచారం',
          detail: 'కఠినమైన ప్రభుత్వ నిబంధనలను స్పష్టమైన చెక్‌లిస్ట్‌లుగా అందిస్తుంది.',
        },
        {
          title: 'భాషా అడ్డంకులు లేని సేవ',
          detail: 'ఇంగ్లీష్, తెలుగు మరియు హిందీలో సహజమైన మార్గదర్శనం.',
        },
        {
          title: 'పారదర్శక మార్గదర్శనం',
          detail: 'అధికారిక భారత ప్రభుత్వ పోర్టల్స్‌కు మాత్రమే నేరుగా మార్గనిర్దేశం చేస్తుంది.',
        },
      ],
    },
    nextStep: {
      heading: 'మీ తదుపరి అడుగు ఇక్కడే మొదలవుతుంది.',
      subtext: 'తప్పనిసరి రిజిస్ట్రేషన్ లేకుండానే ధృవీకరించబడిన పథకాలను అన్వేషించండి లేదా మీ అర్హత చెక్‌లిస్ట్ సిద్ధం చేసుకోండి.',
      cta: 'అవకాశాలను అన్వేషించండి',
      secondaryCta: 'అర్హత తనిఖీ',
    },
    footer: {
      about: 'మా గురించి',
      privacy: 'గోప్యత',
      officialTitle: 'అధికారిక ప్రభుత్వ వనరులు',
      disclaimer:
        'స్వతంత్ర వేదిక ప్రకటన: JANASATHI AI అనేది Rack It Up 2026 కోసం రూపొందించబడిన స్వతంత్ర పౌర సహాయ వేదిక. ఇది భారత ప్రభుత్వ అధికారిక పోర్టల్ కాదు మరియు పథకాల ఆమోదానికి హామీ ఇవ్వదు.',
      copyright: '© 2026 JANASATHI AI. సర్వ హక్కులు ప్రత్యేకించబడినవి.',
    },
    workspace: {
      subtitle: 'విద్యార్థి వర్క్‌స్పేస్',
      languageLabel: 'భాష',
      guestTitle: 'అతిథి వినియోగదారు',
      guestBadge: 'అతిథి మోడ్',
      signedInBadge: 'లాగిన్ అయింది',
      publicHome: 'హోమ్ పేజీ',
      skipToContent: 'ప్రధాన విషయానికి వెళ్ళండి',
      openMenuAria: 'వర్క్‌స్పేస్ మెనూ తెరవండి',
      closeMenuAria: 'వర్క్‌స్పేస్ మెనూ మూసివేయండి',
      signOutAria: 'JANASATHI AI నుండి లాగ్ అవుట్ చేయండి',
      switchLangAriaPrefix: 'వర్క్‌స్పేస్ భాషను మార్చండి:',
    },
    schemesPage: {
      eyebrow: 'ఉపకారవేతనాలు',
      title: 'ధృవీకరించబడిన పథకాలను అన్వేషించండి.',
      subtitle: 'అధికారిక పోర్టల్స్, ప్రయోజనాలు మరియు స్పష్టమైన దరఖాస్తు గడువుతో ఆంధ్రప్రదేశ్ మరియు కేంద్ర ప్రభుత్వ విద్యార్థి పథకాలు.',
      searchPlaceholder: 'పథకం పేరు, మంత్రిత్వ శాఖ లేదా కీవర్డ్ ద్వారా వెతకండి (ఉదా: Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'ప్రాంతం:',
      categoryLabel: 'విభాగం:',
      allRegions: 'అన్ని ప్రాంతాలు',
      andhraPradesh: 'ఆంధ్రప్రదేశ్',
      centralIndia: 'కేంద్ర ప్రభుత్వం',
      verifiedHeading: 'ధృవీకరించబడిన ప్రభుత్వ పథకాలు',
      centralIssuerFallback: 'కేంద్ర ప్రభుత్వం',
      benefitsLabel: 'ప్రయోజనాలు',
      seeBenefitDetails: 'ప్రయోజన వివరాలు చూడండి',
      deadlineLabel: 'చివరి తేదీ:',
      studentDeadlineLabel: 'విద్యార్థి దరఖాస్తు గడువు:',
      deadlineNotConfirmed: 'చివరి తేదీ ఇంకా ఖరారు కాలేదు',
      deadlineClosed: 'గడువు ముగిసింది',
      saveLabel: 'సేవ్',
      savedLabel: 'సేవ్ అయింది',
      viewDetails: 'వివరాలు చూడండి',
      officialPortal: 'అధికారిక పోర్టల్',
      checkEligibilityCta: 'అన్ని పథకాలకు నా అర్హత తనిఖీ చేయండి',
      resetFilters: 'ఫిల్టర్లు రీసెట్ చేయండి',
      educationLevelLabel: 'విద్యా స్థాయి:',
      scholarshipTypeLabel: 'పథకం రకం:',
      studentCategoryLabel: 'విద్యార్థి వర్గం:',
      applicationStatusLabel: 'దరఖాస్తు స్థితి:',
      allFilterOption: 'అన్నీ',
      statusOpen: 'దరఖాస్తు తెరిచి ఉంది',
      statusClosed: 'గడువు ముగిసింది',
      statusUnconfirmed: 'తేదీ ఇంకా నిర్ధారించలేదు',
    },
    schemeDetails: {
      backToExplorer: 'పథకాల అన్వేషణకు తిరిగి వెళ్ళండి',
      benefitsTitle: 'ధృవీకరించబడిన ప్రయోజనాలు',
      deadlineTitle: 'దరఖాస్తు చివరి తేదీ',
      officialSourceTitle: 'అధికారిక వనరు',
      rulesTitle: 'అధికారిక అర్హత నిబంధనలు',
      documentsTitle: 'అవసరమైన పత్రాలు',
      mandatoryTag: 'తప్పనిసరి',
      conditionalTag: 'షరతులతో కూడినది',
      optionalDoc: '(వర్తించినట్లయితే)',
      applyOnPortal: 'అధికారిక పోర్టల్‌లో దరఖాస్తు చేయండి',
      evaluateEligibility: 'నా అర్హతను తనిఖీ చేయండి',
      trackPreparation: 'సన్నాహాన్ని ట్రాక్ చేయండి',
      trackedInDashboard: 'డాష్‌బోర్డ్‌లో ట్రాక్ చేయబడింది',
      bookmarkScheme: 'పథకాన్ని సేవ్ చేయండి',
      savedWorkspace: 'వర్క్‌స్పేస్‌లో సేవ్ అయింది',
    },
    eligibilityPage: {
      eyebrow: 'అర్హత తనిఖీ',
      title: 'నేను ఏ ఉపకారవేతనాలకు అర్హుడిని కావచ్చు?',
      subtitle: 'మీకు ప్రస్తుతం తెలిసిన వివరాలను మాత్రమే నమోదు చేయండి. ఖాళీగా ఉంచిన ప్రశ్నలను మేము ఊహించకుండా సమీక్ష కోసం చూపిస్తాము.',
      disclaimerTitle: 'హామీ లేని ప్రకటన',
      disclaimerBody: 'JANASATHI AI అధికారిక నిబంధనలను మాత్రమే పారదర్శకంగా సరిపోల్చుతుంది. అర్హత సరిపోలడం అంటే సంభావ్య అర్హత మాత్రమే—ప్రభుత్వ ఆమోదానికి హామీ కాదు.',
      inputsHeading: 'మీ వివరాలు',
      missingWhyTitle: 'ఖాళీ వివరాలకు సమీక్ష ఎందుకు అవసరం',
      missingWhyBody: 'ఆదాయం లేదా మార్కుల శాతం వంటి తప్పనిసరి వివరం ఖాళీగా ఉంటే, మేము తప్పుగా అంచనా వేయకుండా మీరే పరిశీలించుకోవడానికి గుర్తు పెడతాము.',
      evaluateBtn: 'అర్హతను తనిఖీ చేయండి',
      evaluatingBtn: 'నిబంధనలు పరిశీలిస్తోంది...',
      summaryEligible: 'సంభావ్య అర్హులు',
      summaryNeedsInfo: 'సమీక్ష అవసరం',
      summaryNotEligible: 'అర్హత లేదు',
      viewSchemeChecklist: 'పూర్తి పథకం & చెక్‌లిస్ట్ చూడండి',
      officialAppLink: 'అధికారిక దరఖాస్తు లింక్',
      explainInAssistant: 'AI సహాయకుడిలో వివరణ పొందండి',
      verdictPotentiallyEligible: 'సంభావ్య అర్హులు (పరిశీలించిన నిబంధనలు సరిపోయాయి)',
      verdictNeedsMoreInfo: 'అదనపు సమాచారం అవసరం',
      verdictNotEligible: 'అర్హత లేదు (తప్పనిసరి నిబంధన నెరవేరలేదు)',
      statusSatisfied: 'సరిపోయింది',
      statusNotSatisfied: 'సరిపోలేదు',
      statusMissingInfo: 'అదనపు సమాచారం అవసరం',
      editAnswersBtn: 'సమాధానాలు సవరించండి',
      focusedCheckLabel: 'ఎంచుకున్న పథకం అర్హత తనిఖీ',
      checkAllSchemesBtn: 'అన్ని పథకాలు తనిఖీ చేయండి',
      priorityInputsTitle: 'ఈ పథకానికి ముఖ్యమైన ప్రశ్నలు',
      showAllStepsBtn: 'మొత్తం 4-దశల ప్రశ్నావళి చూడండి',
      hideAllStepsBtn: 'అదనపు దశలను దాచండి',
      otherSchemesTitle: 'ఇతర పరిశీలించిన పథకాలు',
      invalidSchemeTitle: 'ఎంచుకున్న పథకం కనిపించలేదు',
      invalidSchemeBody: 'ఆ లింక్ ప్రస్తుత ప్రచురించబడిన జాబితాలో లేదు. అందువల్ల అన్ని ధృవీకరించబడిన పథకాలకు సాధారణ తనిఖీ చూపిస్తున్నాము.',
    },
    assistantPage: {
      eyebrow: 'AI సహాయకుడు',
      title: 'మీ భాషలో సందేహాలను అడగండి.',
      subtitle: 'తెలుగు, ఇంగ్లీష్ లేదా హిందీలో అడగండి. అధికారిక పోర్టల్ లింకులతో ధృవీకరించబడిన సమాచారం మాత్రమే చూపబడుతుంది.',
      privacyTitle: 'గోప్యత & ఖచ్చితత్వ రక్షణ',
      privacyGuestBody: 'అతిథి సెషన్: లాగిన్ అవసరం లేదు; ఆధార్, ఫోన్ మరియు ఇమెయిల్ వివరాలు బాహ్య AI కు పంపబడవు.',
      privacyAuthBody: 'లాగిన్ సెషన్: మీ పేరు, ఇమెయిల్ మరియు యూజర్ ఐడీ Supabase లోనే ఉంటాయి—AI ప్రొవైడర్లకు పంపబడవు.',
      shellTitle: 'జనసాథి విద్యార్థి వేతన సహాయకుడు',
      starterHeading: 'సూచించిన ప్రశ్నలు',
      inputPlaceholder: 'అవసరమైన పత్రాలు, Fresh vs Renewal నిబంధనలు లేదా AP పథకాల గురించి అడగండి...',
      adaptionToggleLabel: 'సరళమైన కార్యాచరణ సారాంశం పొందండి (Adaption AI)',
      adaptionUnavailableHint: 'సర్వర్ ADAPTION_API_KEY అవసరం',
      eligibilityToggleLabel: 'నా తాజా అర్హత ఫలితాన్ని చేర్చండి (వ్యక్తిగత వివరాలు లేకుండా)',
      sourcesHeading: 'అధికారిక ప్రభుత్వ మూలాలు',
      actionStepsHeading: 'తదుపరి కార్యాచరణ దశలు',
      adaptionBriefHeading: 'Adaption AI సరళీకృత సారాంశం',
      clearChat: 'కొత్త సంభాషణ',
      whichScholarshipTitle: 'ఏ స్కాలర్‌షిప్ గురించి తెలుసుకోవాలి?',
      whichScholarshipHint: 'తప్పనిసరి మరియు షరతులతో కూడిన పత్రాల జాబితాను నేరుగా చూడడానికి కింది పథకాలలో ఒకదానిని ఎంచుకోండి (AI కాల్ లేకుండానే).',
      searchSchemesPlaceholder: 'పథకం పేరుతో వెతకండి...',
      docsZeroAiNote: 'అధికారిక పథక నిబంధనల నుండి నేరుగా చూపబడింది (AI వినియోగించలేదు).',
      explainWithAiBtn: 'పత్రాల వివరాలపై AI వివరణ అడగండి',
      suggestedPrompts: [
        'ఈ స్కాలర్‌షిప్‌కు నాకు ఏ పత్రాలు అవసరం?',
        'PM-USP CSSS Fresh ఇంటర్ బోర్డ్ పర్సంటైల్ మరియు Renewal నిబంధనలు వివరించండి.',
        'ఆంధ్రప్రదేశ్ Post-Matric RTF & MTF కోసం ఆస్తి మరియు కన్వీనర్ కోటా నియమాలు ఏమిటి?',
      ],
      welcomeMessage:
        'నమస్కారం! తెలుగు, ఇంగ్లీష్ లేదా హిందీలో ఆంధ్రప్రదేశ్ మరియు కేంద్ర విద్యార్థి పథకాల గురించి అడగండి. నేను ధృవీకరించబడిన రికార్డుల ఆధారంగా మాత్రమే సమాధానమిస్తాను.',
    },
    journeyPage: {
      eyebrow: 'నా ప్రయాణం',
      title: 'దశలవారీ విద్యార్థి వేతన సన్నాహం.',
      subtitle: 'పథకం ఎంపిక నుండి పత్రాల తనిఖీ మరియు అధికారిక పోర్టల్‌లో సమర్పణ వరకు మీ పురోగతిని నమోదు చేయండి.',
      openTool: 'తెరవండి',
      notStarted: 'ప్రారంభం కాలేదు',
      inProgress: 'కొనసాగుతోంది',
      completed: 'సిద్ధంగా ఉంది',
    },
    settingsPage: {
      eyebrow: 'ప్రాధాన్యతలు & యాక్సెసిబిలిటీ',
      title: 'భాష, మోషన్ మరియు కనెక్షన్ వివరాలు.',
      subtitle: 'ప్రదర్శన భాషను ఎంచుకోండి, యానిమేషన్ తీవ్రతను తగ్గించండి, బ్రౌజర్ డ్రాఫ్ట్‌లను నిర్వహించండి మరియు సేవల స్థితిని చూడండి.',
      languageSectionTitle: 'భాష & యానిమేషన్',
      displayScriptLabel: 'ప్రదర్శన & AI సమాధాన లిపి',
      motionHeading: 'యాక్సెసిబిలిటీ & మోషన్ ప్రాధాన్యత',
      motionSystem: 'సిస్టమ్ ప్రకారం',
      motionFull: 'పూర్తి మోషన్',
      motionReduced: 'తగ్గిన మోషన్',
      replaySampleLabel: 'పరిచయ యానిమేషన్ మళ్ళీ చూడండి',
      replaySampleHint: 'హోమ్ స్క్రీన్‌పై ఆరు సెకన్ల సినిమాటిక్ పరిచయ యానిమేషన్‌ను ఒకసారి మళ్ళీ చూపుతుంది.',
      accountPrivacyTitle: 'ఖాతా & గోప్యతా నియంత్రణలు',
      signedInAccountPrefix: 'సైన్ ఇన్ చేసిన ఖాతా:',
      signedInAccountFallback: 'ధృవీకరించబడిన పౌరుడు',
      signedInPrivacyCopy: 'మీ ప్రొఫైల్ మరియు చెక్‌లిస్ట్‌లు Supabase RLS భద్రతతో సమకాలీకరించబడతాయి.',
      guestPrivacyCopy: 'అతిథి మోడ్‌లో ఉన్నారు. డ్రాఫ్ట్‌లు మరియు దశలు మీ బ్రౌజర్‌లో మాత్రమే ఉంటాయి.',
      clearDraftsBtn: 'స్థానిక బ్రౌజర్ డ్రాఫ్ట్‌లను తొలగించండి',
      confirmRegionAria: 'స్థానిక డ్రాఫ్ట్‌ల తొలగింపు నిర్ధారణ',
      confirmClearQuestion: 'సేవ్ చేసిన అతిథి డ్రాఫ్ట్‌లను తొలగించాలా?',
      confirmClearBtn: 'తొలగింపు నిర్ధారించండి',
      cancelBtn: 'రద్దు చేయండి',
      draftsClearedNotice: 'స్థానిక బ్రౌజర్ డ్రాఫ్ట్‌లు మరియు అతిథి పురోగతి రీసెట్ చేయబడ్డాయి.',
      signOutBtn: 'సైన్ అవుట్',
      signInSyncBtn: 'పరికరాల్లో సేవ్ చేయడానికి లాగిన్ అవ్వండి',
      backendSectionTitle: 'బ్యాకెండ్ & డేటాబేస్ స్థితి',
      aiSectionTitle: 'AI & బహుభాషా సేవల స్థితి',
      recheck: 'మళ్ళీ తనిఖీ చేయండి',
      supabaseClientLabel: 'ఫ్రంట్‌ఎండ్ Supabase క్లయింట్',
      fastApiLabel: 'FastAPI బ్యాకెండ్',
      postgresLabel: 'Supabase PostgreSQL',
      geminiLabel: 'Gemini AI (సర్వర్-సైడ్)',
      adaptionLabel: 'Adaption AI ఫెయిల్‌ఓవర్',
      configuredTag: 'సిద్ధమైంది',
      pendingTag: 'పెండింగ్',
      checkingTag: 'తనిఖీ చేస్తోంది...',
      reachableTag: 'అందుబాటులో ఉంది',
      offlineTag: 'ఆఫ్‌లైన్',
      connectedTag: 'కనెక్ట్ అయింది',
      unverifiedTag: 'పెండింగ్ / అధృవీకృతం',
      activePrefix: 'సక్రియం',
      unavailableTag: 'అందుబాటులో లేదు',
      notConfiguredTag: 'సెట్ చేయలేదు',
      securityFootnote: 'అన్ని API కీలు సర్వర్‌లోని FastAPI లో మాత్రమే ఉంటాయి—బ్రౌజర్ బండిల్‌లో ఎప్పటికీ రావు.',
      reviewPrivacyLink: 'గోప్యతా విధానం చూడండి',
      securityCenterTitle: 'భద్రతా కేంద్రం (Security Center)',
      securityCenterSubtitle: 'ఇమెయిల్ నిర్ధారణ, రెండు-దశల ధృవీకరణ స్థితి మరియు ప్రస్తుత సెషన్ భద్రత.',
      securityEmailStatusLabel: 'నమోదిత ఇమెయిల్ నిర్ధారణ',
      securityEmailConfirmed: 'నిర్ధారించబడింది',
      securityEmailPending: 'నిర్ధారణ పెండింగ్‌లో ఉంది',
      securityTwoStepLabel: 'ఇమెయిల్ రెండు-దశల ధృవీకరణ',
      securitySessionLabel: 'ప్రస్తుత సెషన్ ధృవీకరణ',
      securityProviderLabel: 'ఇమెయిల్ పంపిణీ సేవ',
      securityRolloutOffBadge: 'నియంత్రిత రోల్‌అవుట్ (ప్రారంభించబడలేదు)',
      securityOptionalOffBadge: 'ఐచ్ఛికం (ఆన్‌లో లేదు)',
      securityActiveBadge: 'సక్రియం (ఇమెయిల్ OTP)',
      securitySessionVerifiedBadge: 'ఇమెయిల్ కోడ్ ధృవీకరించబడింది',
      securitySessionPasswordOnly: 'పాస్‌వర్డ్ సెషన్ మాత్రమే',
      securityProviderReady: 'సిద్ధంగా ఉంది (Resend)',
      securityProviderPending: 'ప్రొవైడర్ సెటప్ పెండింగ్',
      securityRolloutNotice: 'ఇమెయిల్ రెండు-దశల ధృవీకరణ సర్వర్ నియంత్రిత రోల్‌అవుట్ ఫ్లాగ్ వెనుక ఉంది. ప్రొవైడర్ నిర్ధారణ పూర్తయ్యే వరకు సాధారణ సైన్-ఇన్ కొనసాగుతుంది.',
      securityMandatoryNotice: 'ప్రస్తుత భద్రతా విధానం ప్రకారం ప్రతి కొత్త వర్క్‌స్పేస్ సైన్-ఇన్‌కు ఇమెయిల్ రెండు-దశల ధృవీకరణ తప్పనిసరి.',
      securityEnableBtn: 'ఇమెయిల్ రెండు-దశల ధృవీకరణను ప్రారంభించండి',
      securityDisableBtn: 'రెండు-దశల ధృవీకరణను నిలిపివేయండి',
      securityCancelBtn: 'సెటప్ రద్దు చేయండి',
      securityEnterCodeHint: 'ఇమెయిల్ డెలివరీని నిర్ధారించి రక్షణను ప్రారంభించడానికి మీ ఇమెయిల్‌కు వచ్చిన 6-అంకెల కోడ్‌ను నమోదు చేయండి.',
      securityVerifyEnableBtn: 'నిర్ధారించి ప్రారంభించండి',
    },
    documentsPage: {
      eyebrow: 'పత్రాల తనిఖీ',
      title: 'మీ వద్ద ఏ పత్రాలు సిద్ధంగా ఉన్నాయో చూడండి.',
      subtitle: 'ఫైళ్లు అప్‌లోడ్ చేయకుండానే అవసరమైన పత్రాల జాబితా చూడండి, లేదా 10 MB లోపు PDF/JPG/PNG పత్రాలను మెమరీలో పరిశీలించండి.',
      privacyTitle: 'గోప్యత & తాత్కాలిక విశ్లేషణ భద్రత',
      privacyBody: 'అసలు ఫైళ్లు శాశ్వతంగా సేవ్ చేయబడవు మరియు Adaption AI కు పంపబడవు. ఆధార్, PAN లేదా బ్యాంక్ పాస్‌బుక్ అప్‌లోడ్ చేయవద్దు—వాటిని చెక్‌లిస్ట్‌లో ప్రైవేట్‌గా నిర్ధారించండి.',
      consentLabel: 'ఫైళ్లను శాశ్వతంగా నిల్వ చేయకుండా Gemini ద్వారా తాత్కాలికంగా విశ్లేషించడానికి నేను స్పష్టమైన అనుమతి ఇస్తున్నాను.',
      consentWarning: 'పత్రాల విశ్లేషణ ప్రారంభించే ముందు దయచేసి పై అనుమతి బాక్స్‌ను టిక్ చేయండి.',
      schemeLabel: 'ఎంచుకున్న ధృవీకరించబడిన పథకం',
      loadingSchemeLabel: 'పథకం వివరాలు లోడ్ అవుతున్నాయి...',
      unknownSchemeTitle: 'ఈ పథకం ప్రస్తుత జాబితాలో కనిపించలేదు',
      unknownSchemeNotice: 'ఎంచుకున్న లింక్ ప్రస్తుత జాబితాలో లేదు. కింది జాబితా నుండి పథకాన్ని ఎంచుకోండి లేదా మళ్ళీ ప్రయత్నించండి.',
      schemesLoadErrorNotice: 'బ్యాకెండ్ నుండి ధృవీకరించబడిన పథకాల జాబితాను లోడ్ చేయలేకపోయాము.',
      retrySchemesBtn: 'మళ్ళీ లోడ్ చేయండి',
      dropTitle: 'పత్రాలను ఇక్కడ డ్రాగ్ చేయండి లేదా ఎంచుకోండి',
      dropHint: 'PDF, JPG, JPEG, PNG ఫైళ్లు (ప్రతి ఫైల్ <= 10 MB, గరిష్టంగా 8 ఫైళ్లు). చదవలేని పత్రాలు మాన్యువల్ సమీక్షగా గుర్తించబడతాయి.',
      chooseFiles: 'ఫైళ్లను ఎంచుకోండి',
      loadSamplesBtn: 'నమూనా (Synthetic) పత్రాలను లోడ్ చేయండి',
      analyzeBtn: 'పత్రాలను విశ్లేషించి సంసిద్ధత చూడండి',
      analyzingBtn: 'పత్రాలను పరిశీలిస్తోంది...',
      clearResultsBtn: 'ఫలితాలు & ఫైళ్లను తొలగించండి',
      readinessTitle: 'దరఖాస్తు పత్రాల సంసిద్ధత',
      readinessDisclaimer: 'పత్రాల సంసిద్ధత చెక్‌లిస్ట్ స్థితిని మాత్రమే చూపుతుంది—ఇది పత్రాల ప్రామాణికతను ధృవీకరించదు, అర్హతను నిర్ధారించదు లేదా ప్రభుత్వ ఆమోదానికి హామీ ఇవ్వదు.',
      presentHeading: 'ఉన్న / ధృవీకరించబడిన పత్రాలు',
      missingMandatoryHeading: 'లోపించిన తప్పనిసరి పత్రాలు',
      conditionalHeading: 'షరతులతో కూడిన / ఐచ్ఛిక పత్రాలు',
      unreadableHeading: 'చదవలేని / మాన్యువల్ సమీక్ష పత్రాలు',
      validityHeading: 'చెల్లుబాటు హెచ్చరికలు',
      nextStepsHeading: 'వ్యక్తిగతీకరించిన తదుపరి దశలు',
      adaptionPlanHeading: 'Adaption AI సన్నాహక ప్రణాళిక',
      saveChecklistBtn: 'చెక్‌లిస్ట్‌ను డాష్‌బోర్డ్‌లో సేవ్ చేయండి',
      checklistSavedNotice: 'మీ చెక్‌లిస్ట్ Supabase వర్క్‌స్పేస్‌కు RLS భద్రతతో సేవ్ చేయబడింది.',
      signInToSaveHint: 'అతిథి మోడ్: చెక్‌లిస్ట్‌ను క్లౌడ్‌లో సేవ్ చేయడానికి /login ద్వారా లాగిన్ అవ్వండి.',
    },
    auth: {
      skipAnimation: 'దాటవేయండి',
      backToHome: 'హోమ్‌కు వెళ్ళండి',
      gatewayHeadlineLead: 'ప్రతి అవకాశం',
      gatewayHeadlineAccent: 'ప్రవేశంతో మొదలవుతుంది.',
      gatewaySub: 'అవకాశాలను కనుగొనండి, మీ అర్హతను అర్థం చేసుకోండి మరియు నమ్మకంతో సిద్ధం అవ్వండి.',
      loginBadge: 'పౌర ప్రవేశం',
      loginHeading: 'తిరిగి స్వాగతం.',
      loginSubtitle: 'మీ స్కాలర్‌షిప్ ప్రయాణాన్ని కొనసాగించండి.',
      registerBadge: 'కొత్త ఖాతా',
      registerHeading: 'మీ ఖాతాను సృష్టించండి.',
      registerSubtitle: 'అర్హమైన పథకాలను సేవ్ చేసి మీ తయారీని వ్యక్తిగతంగా ట్రాక్ చేయండి.',
      fullNameLabel: 'పూర్తి పేరు',
      fullNamePlaceholder: 'ఉదా: సాయి కిరణ్',
      stateLabel: 'రాష్ట్రం / కేంద్రపాలిత ప్రాంతం (ఐచ్ఛికం)',
      statePlaceholder: 'ఉదా: ఆంధ్రప్రదేశ్',
      emailLabel: 'ఇమెయిల్ చిరునామా',
      emailPlaceholder: 'citizen@example.in',
      passwordLabel: 'పాస్‌వర్డ్',
      passwordPlaceholder: 'మీ పాస్‌వర్డ్ నమోదు చేయండి',
      registerPasswordPlaceholder: 'కనీసం 6 అక్షరాలు',
      showPasswordAria: 'పాస్‌వర్డ్ చూపించు',
      hidePasswordAria: 'పాస్‌వర్డ్ దాచు',
      signInBtn: 'సైన్ ఇన్ చేయండి',
      signingInBtn: 'సైన్ ఇన్ అవుతోంది...',
      createAccountBtn: 'ఖాతా సృష్టించండి',
      creatingAccountBtn: 'ఖాతా సృష్టిస్తోంది...',
      newCitizenPrompt: 'కొత్తగా వచ్చారా?',
      createAccountLink: 'కొత్త ఖాతా తెరవండి',
      existingCitizenPrompt: 'ఇప్పటికే ఖాతా ఉందా?',
      signInLink: 'సైన్ ఇన్ చేయండి',
      guestBtn: 'అతిథిగా పథకాలు చూడండి',
      privacyNoteLogin: 'మీ సేవ్ చేసిన పథకాలు మరియు చెక్‌లిస్ట్‌లు మీ ఖాతాకే ప్రత్యేకంగా భద్రంగా ఉంటాయి.',
      privacyNoteRegister: 'మేము ఎప్పుడూ ఆధార్, PAN లేదా బ్యాంక్ పాస్‌వర్డ్‌లను అడగము.',
      privacyPolicyLink: 'గోప్యతా విధానం',
      supabaseMissingTitle: 'సైన్-ఇన్ సెటప్ లేదు',
      supabaseMissingLogin: 'ఖాతా సైన్ ఇన్ కోసం VITE_SUPABASE_URL మరియు VITE_SUPABASE_PUBLISHABLE_KEY సెట్ చేయండి.',
      supabaseMissingRegister: 'ఖాతా నమోదు కోసం VITE_SUPABASE_URL మరియు VITE_SUPABASE_PUBLISHABLE_KEY సెట్ చేయండి.',
      otpBadge: 'రెండు-దశల ధృవీకరణ',
      otpHeading: 'మీ గుర్తింపును ధృవీకరించండి.',
      otpSubtitle: 'మీ నమోదిత ఇమెయిల్‌కు పంపిన ఆరు అంకెల భద్రతా కోడ్‌ను నమోదు చేయండి.',
      otpSentToPrefix: 'పంపిన చిరునామా:',
      otpExpiresLabel: 'కోడ్ గడువు:',
      otpExpiredLabel: 'కోడ్ గడువు ముగిసింది — కొత్త భద్రతా కోడ్ అభ్యర్థించండి.',
      otpAttemptsPrefix: 'మిగిలిన ప్రయత్నాలు:',
      otpVerifyBtn: 'ధృవీకరించి కొనసాగండి',
      otpVerifyingBtn: 'కోడ్ పరిశీలిస్తోంది...',
      otpResendReadyBtn: 'కొత్త భద్రతా కోడ్ పంపండి',
      otpResendWaitPrefix: 'మళ్ళీ పంపడానికి సమయం:',
      otpSendingCode: 'ఇమెయిల్ భద్రతా కోడ్ పంపుతోంది...',
      otpChangeAccountBtn: 'ఖాతా మార్చండి / సైన్ అవుట్',
      otpSecurityNote: 'మీ 6-అంకెల భద్రతా కోడ్‌ను ఎవరితోనూ పంచుకోవద్దు. కోడ్ 5 నిమిషాల్లో గడువు ముగుస్తుంది మరియు ఒక్కసారి మాత్రమే పనిచేస్తుంది.',
    },
    intelligenceHub: {
      eyebrow: 'వ్యక్తిగతీకరించిన స్కాలర్‌షిప్ మేధస్సు',
      title: 'మీ ప్రొఫైల్‌కు సరిపోయే అవకాశాలు.',
      subtitle: 'అన్ని అధికారిక నియమాలపై ఖచ్చితమైన విశ్లేషణ — అర్హత, కావలసిన వివరాలు మరియు తదుపరి దశల వారీగా పథకాలను చూపుతుంది.',
      findMyScholarshipsBtn: 'నా స్కాలర్‌షిప్‌లు కనుగొనండి',
      refreshMatchesBtn: 'ఫలితాలు రిఫ్రెష్ చేయండి',
      matchingInProgress: 'అధికారిక నియమాలు పరిశీలిస్తోంది...',
      tabEligible: 'సంభావ్య అర్హత',
      tabNeedsInfo: 'అదనపు సమాచారం అవసరం',
      tabNotEligible: 'నిబంధనలు సరిపోలలేదు',
      tabAll: 'అన్నీ చూడండి',
      coverageLabel: 'నియమ సమాచార పూర్తి స్థాయి',
      coverageHint: 'మీరు అందించిన నియమ వివరాల శాతం మాత్రమే; ఇది అర్హతను మార్చదు లేదా ప్రభుత్వ ఆమోదాన్ని హామీ ఇవ్వదు.',
      rulesMetPrefix: 'సరిపోలినవి',
      rulesUnmetPrefix: 'సరిపోలనివి',
      rulesMissingPrefix: 'తెలియనివి',
      missingProfileTitle: 'మరిన్ని అవకాశాల స్పష్టతకు కావలసిన ప్రొఫైల్ వివరాలు',
      missingProfileAction: 'ప్రొఫైల్ వివరాలు పూర్తి చేయండి',
      nextActionHeading: 'తదుపరి సిఫార్సు దశ',
      priorityActionsTitle: 'మీ వ్యక్తిగత తదుపరి దశలు',
      inspectGraphBtn: 'నిర్ణయ గ్రాఫ్ చూడండి',
      hideGraphBtn: 'నిర్ణయ గ్రాఫ్ దాచు',
      ruleBreakdownSummary: 'నియమం-వారీ వివరణ',
      addToCompareBtn: 'పోల్చండి',
      inCompareBtn: 'పోలికలో ఉంది',
      compareLimitHint: 'ఒకేసారి గరిష్టంగా 3 స్కాలర్‌షిప్‌లను మాత్రమే పోల్చవచ్చు.',
      compareBarTitle: 'పోలికకు ఎంచుకున్నవి',
      compareSelectedBtn: 'పక్కపక్కనే పోల్చండి',
      clearCompareBtn: 'క్లియర్',
      compareEyebrow: 'పక్కపక్క పోలిక ఇంజిన్',
      compareTitle: 'ధృవీకరించబడిన పథకాలను స్పష్టంగా పోల్చండి.',
      compareSubtitle: 'మూడు స్కాలర్‌షిప్‌ల వరకు ఆర్థిక ప్రయోజనాలు, మీ అర్హత ఫలితం, ఆదాయ పరిమితులు, పత్రాలు మరియు తయారీ స్థాయిని పక్కపక్కనే చూడండి.',
      compareEmptyTitle: 'పోల్చడానికి పథకాలను ఎంచుకోండి',
      compareEmptyBody: 'క్రింది జాబితా నుండి లేదా పథకాలు / డాష్‌బోర్డ్ నుండి గరిష్టంగా మూడు స్కాలర్‌షిప్‌లను ఎంచుకోండి.',
      compareDifferencesTitle: 'ప్రధాన వ్యత్యాసాలు & అర్హత జాగ్రత్తలు',
      dimEligibility: 'వ్యక్తిగత అర్హత & నియమాలు',
      dimBenefits: 'ధృవీకరించబడిన ప్రయోజనాలు',
      dimRegion: 'వర్తించే ప్రాంతం & సంస్థ',
      dimAcademics: 'విద్యా అర్హతలు',
      dimIncome: 'ఆదాయ & ఆస్తి నియమాలు',
      dimDocuments: 'తప్పనిసరి పత్రాలు',
      dimReadiness: 'దరఖాస్తు సన్నద్ధత',
      dimDeadline: 'దరఖాస్తు గడువు',
      dimOfficialLink: 'అధికారిక పోర్టల్ లింక్',
      emptyGroupNotice: 'మీ ప్రస్తుత ప్రొఫైల్ ఆధారంగా ఈ విభాగంలో పథకాలు లేవు.',
    },
    prepWorkspace: {
      eyebrow: 'Adaption AI సన్నద్ధత ఏజెంట్',
      title: 'వ్యక్తిగత దరఖాస్తు తయారీ వర్క్‌స్పేస్',
      subtitle:
        'అర్హత నియమాలు, పెండింగ్ ప్రొఫైల్ వివరాలు మరియు మీ ధృవీకరించిన పత్రాల జాబితా ఆధారంగా స్పష్టమైన తయారీ మార్గదర్శనం.',
      schemeSelectLabel: 'లక్ష్య స్కాలర్‌షిప్',
      generatePlanBtn: 'Adaption AI ప్రణాళిక రూపొందించండి',
      regeneratePlanBtn: 'ప్రణాళికను మళ్లీ రూపొందించండి',
      refreshStateBtn: 'స్థితిని రిఫ్రెష్ చేయండి',
      generatingPlan: 'Adaption AI (Qwen3.5-397B) మీ ప్రణాళికను రూపొందిస్తోంది…',
      refreshingState: 'పత్రాల సన్నద్ధతను నవీకరిస్తోంది…',
      adaptionBadge: 'Adaption AI · qwen3.5-397b',
      deterministicBadge: 'నిర్దిష్ట తయారీ జాబితా (ఫాల్‌బ్యాక్)',
      materialChangeBanner:
        'చివరి AI ప్రణాళిక తర్వాత మీ పత్రాల జాబితా లేదా ప్రొఫైల్ మారింది. సిఫార్సులను అప్‌డేట్ చేయడానికి మళ్లీ రూపొందించండి.',
      nextActionHeading: 'తక్షణ ముఖ్యమైన తదుపరి చర్య',
      summaryHeading: 'ధృవీకరించబడిన సన్నద్ధత సారాంశం',
      actionsHeading: 'క్రమబద్ధమైన ప్రాధాన్యత చర్యలు',
      checklistHeading: 'ఇంటరాక్టివ్ పత్రాల చెక్‌లిస్ట్',
      applicationStageLabel: 'దరఖాస్తు దశ',
      stageNotStarted: 'ప్రారంభించలేదు',
      stagePreparing: 'పత్రాలు సిద్ధం చేస్తున్నారు',
      stageApplied: 'దరఖాస్తుకు సిద్ధంగా ఉంది',
      stageCompleted: 'పోర్టల్‌లో సమర్పించబడింది',
      missingRulesHeading: 'అర్హత లోపాలు & పెండింగ్ నియమాలు',
      officialSourcesHeading: 'అధికారిక వనరులు & పోర్టల్ లింకులు',
      limitationsHeading: 'ముఖ్యమైన పరిమితులు',
      mandatoryTag: 'తప్పనిసరి',
      conditionalTag: 'షరతులతో కూడినది',
      manualOnlyTag: 'ప్రైవేట్ మాన్యువల్ నిర్ధారణ మాత్రమే',
      readinessLabel: 'తప్పనిసరి సిద్ధత',
      completedTag: 'పూర్తయింది',
      pendingTag: 'పెండింగ్',
      priorityHigh: 'అత్యధిక ప్రాధాన్యత',
      priorityMedium: 'తదుపరి సిఫార్సు',
      priorityAdvisory: 'సలహాదారు తనిఖీ',
      dependencyPrefix: 'ఆధారపడినది',
      completionPrefix: 'పూర్తయ్యే షరతు',
      openPrepBtn: 'తయారీ ప్రణాళిక',
    },
    reportExport: {
      triggerSingleBtn: 'PDF నివేదిక',
      triggerCompareBtn: 'పోలిక PDF',
      modalEyebrow: 'స్కాలర్‌షిప్ సన్నద్ధత నివేదిక ప్రివ్యూ',
      compareModalEyebrow: 'తులనాత్మక స్కాలర్‌షిప్ నివేదిక ప్రివ్యూ',
      compareModalTitle: 'స్కాలర్‌షిప్ పోలిక నివేదిక',
      languageLabel: 'PDF నివేదిక భాష',
      switchEnglishBtn: 'ఇంగ్లీష్ PDF ఎంచుకోండి',
      privacyHeading: 'గోప్యత రక్షణ (పేరు డిఫాల్ట్‌గా దాచబడుతుంది)',
      includeNameLabel: 'కవర్‌పై నా పేరు చేర్చండి',
      includeNameAccountHint: 'మీ ఖాతా పేరు చేర్చబడుతుంది:',
      includeNameGuestHint: 'ఐచ్ఛిక పేరు (ఆధార్, ఫోన్ లేదా ఇమెయిల్ చేర్చబడవు).',
      guestNamePlaceholder: 'ఐచ్ఛిక పేరు నమోదు చేయండి',
      loadingPreview: 'అధికారిక అర్హత & సిద్ధత వివరాలను తనిఖీ చేస్తోంది…',
      staleNotice:
        'ఈ AI ప్రణాళిక తర్వాత మీ పత్రాల జాబితా లేదా ప్రొఫైల్ మారింది. PDF లో తాజా జాబితా స్థితి చూపబడుతుంది.',
      sectionsTitle: 'PDF లో చేర్చబడే విభాగాలు',
      excludedTitle: 'గోప్యత కోసం మినహాయించబడినవి',
      displayNameStatusLabel: 'కవర్ పేరు స్థితి',
      omittedValue: 'దాచబడింది (గోప్యత డిఫాల్ట్)',
      downloadBtn: 'PDF నివేదిక డౌన్‌లోడ్',
      downloadingBtn: 'PDF తయారవుతోంది…',
      closeBtn: 'మూసివేయండి',
      readyNotice: 'PDF సిద్ధమైంది',
      openFallbackLink: 'PDF తెరవండి',
    },
  },
  hi: {
    brandName: 'JANASATHI AI',
    tagline: 'जटिलता से स्पष्टता की ओर।',
    nav: {
      home: 'होम',
      schemes: 'योजनाएँ',
      eligibility: 'पात्रता',
      documents: 'दस्तावेज़',
      journey: 'मेरी यात्रा',
      assistant: 'AI सहायक',
      login: 'लॉगिन',
      dashboard: 'डैशबोर्ड',
      compare: 'तुलना करें',
      settings: 'सेटिंग्स',
    },
    hero: {
      line1: 'जटिलता समाप्त होती है।',
      line2: 'संभावनाएँ शुरू होती हैं।',
      supporting:
        'अपने योग्य अवसरों की खोज करें। पात्रता समझें, दस्तावेज़ तैयार करें और सरकारी योजनाओं का आत्मविश्वास से लाभ उठाएँ।',
      scrollIndicator: 'जानने के लिए स्क्रॉल करें',
      primaryCta: 'छात्रवृत्तियाँ खोजें',
      secondaryCta: 'मेरी पात्रता जाँचें',
    },
    intelligence: {
      eyebrow: '02 / नागरिक बुद्धिमत्ता संरचना',
      heading: 'हर जनसेवा मार्ग, अब स्पष्ट रूप में।',
      description:
        'सरकारी परिपत्र, पात्रता की शर्तें और बिखरे हुए पोर्टल अनावश्यक उलझन पैदा करते हैं। हमारा सिस्टम योजनाओं, दस्तावेज़ों और क्षेत्रीय मार्गदर्शन को सरल चरणों में प्रस्तुत करता है।',
      sphereCaption: 'इंटरैक्टिव AI कोर — कर्सर से देखें',
    },
    purpose: {
      eyebrow: '03 / उद्देश्यपूर्ण बुद्धिमत्ता',
      heading: 'बुद्धिमत्ता। स्पष्ट उद्देश्य के साथ।',
      lead: 'जनसाथी सरकारी जानकारी को सरल बनाता है, भाषा की बाधाओं को दूर करता है, और नागरिकों को उपलब्ध अवसरों को समझने में मदद करता है।',
      body: 'तेलुगु या हिंदी में छात्रवृत्ति समझने से लेकर दस्तावेज़ की कमियों को पहचानने तक, स्पष्टता हर नागरिक को सम्मानजनक मार्गदर्शन देती है।',
      pillars: [
        {
          title: 'जटिल शब्दावली से मुक्ति',
          detail: 'कठिन प्रशासनिक नियमों को सरल, चरण-दर-चरण चेकलिस्ट में बदलता है।',
        },
        {
          title: 'बहुभाषी सहजता',
          detail: 'अंग्रेज़ी, तेलुगु और हिंदी में स्पष्ट मार्गदर्शन ताकि भाषा कभी बाधा न बने।',
        },
        {
          title: 'नागरिक-प्रथम पारदर्शिता',
          detail: 'बिना किसी झूठे दावे के सीधे आधिकारिक भारत सरकार के पोर्टल से जोड़ता है।',
        },
      ],
    },
    nextStep: {
      heading: 'आपका अगला कदम यहीं से शुरू होता है।',
      subtext: 'बिना अनिवार्य पंजीकरण के सत्यापित योजना अवसरों को देखें या अपनी पात्रता तैयारी शुरू करें।',
      cta: 'अवसर खोजें',
      secondaryCta: 'पात्रता जाँचें',
    },
    footer: {
      about: 'परिचय',
      privacy: 'गोपनीयता',
      officialTitle: 'आधिकारिक सरकारी स्रोत',
      disclaimer:
        'स्वतंत्र मंच अस्वीकरण: JANASATHI AI (Rack It Up 2026) एक स्वतंत्र नागरिक सूचना मंच है। यह भारत सरकार का आधिकारिक पोर्टल नहीं है और किसी भी योजना की स्वीकृति की गारंटी नहीं देता है।',
      copyright: '© 2026 JANASATHI AI. सर्वाधिकार सुरक्षित।',
    },
    workspace: {
      subtitle: 'छात्र कार्यक्षेत्र',
      languageLabel: 'भाषा',
      guestTitle: 'अतिथि सत्र',
      guestBadge: 'अतिथि मोड',
      signedInBadge: 'साइन इन',
      publicHome: 'मुख्य पृष्ठ',
      skipToContent: 'कार्यक्षेत्र सामग्री पर जाएँ',
      openMenuAria: 'कार्यक्षेत्र मेनू खोलें',
      closeMenuAria: 'कार्यक्षेत्र मेनू बंद करें',
      signOutAria: 'JANASATHI AI से साइन आउट करें',
      switchLangAriaPrefix: 'कार्यक्षेत्र की भाषा बदलें:',
    },
    schemesPage: {
      eyebrow: 'छात्रवृत्तियाँ',
      title: 'सत्यापित छात्रवृत्तियाँ खोजें।',
      subtitle: 'आधिकारिक पोर्टल लिंक, प्रमाणित लाभ और स्पष्ट छात्र आवेदन तिथि के साथ आंध्र प्रदेश और केंद्र सरकार की छात्रवृत्तियाँ।',
      searchPlaceholder: 'योजना का नाम, मंत्रालय या कीवर्ड खोजें (उदा: Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'क्षेत्र:',
      categoryLabel: 'श्रेणी:',
      allRegions: 'सभी क्षेत्र',
      andhraPradesh: 'आंध्र प्रदेश',
      centralIndia: 'केंद्र सरकार',
      verifiedHeading: 'सत्यापित सरकारी योजनाएँ',
      centralIssuerFallback: 'केंद्र सरकार',
      benefitsLabel: 'लाभ',
      seeBenefitDetails: 'लाभ विवरण देखें',
      deadlineLabel: 'अंतिम तिथि:',
      studentDeadlineLabel: 'छात्र आवेदन तिथि:',
      deadlineNotConfirmed: 'अंतिम तिथि अभी पुष्ट नहीं है',
      deadlineClosed: 'बंद',
      saveLabel: 'सहेजें',
      savedLabel: 'सहेजा गया',
      viewDetails: 'विवरण देखें',
      officialPortal: 'आधिकारिक पोर्टल',
      checkEligibilityCta: 'सभी योजनाओं के लिए पात्रता जाँचें',
      resetFilters: 'फ़िल्टर रीसेट करें',
      educationLevelLabel: 'शिक्षा स्तर:',
      scholarshipTypeLabel: 'छात्रवृत्ति प्रकार:',
      studentCategoryLabel: 'छात्र श्रेणी:',
      applicationStatusLabel: 'आवेदन स्थिति:',
      allFilterOption: 'सभी',
      statusOpen: 'आवेदन खुला है',
      statusClosed: 'आवेदन बंद',
      statusUnconfirmed: 'तिथि अपुष्ट',
    },
    schemeDetails: {
      backToExplorer: 'योजना खोज पर वापस जाएँ',
      benefitsTitle: 'सत्यापित लाभ',
      deadlineTitle: 'आवेदन की अंतिम तिथि',
      officialSourceTitle: 'आधिकारिक स्रोत',
      rulesTitle: 'आधिकारिक पात्रता शर्तें',
      documentsTitle: 'आवश्यक दस्तावेज़',
      mandatoryTag: 'अनिवार्य',
      conditionalTag: 'शर्ताधीन',
      optionalDoc: '(यदि लागू हो)',
      applyOnPortal: 'आधिकारिक पोर्टल पर आवेदन करें',
      evaluateEligibility: 'मेरी पात्रता जाँचें',
      trackPreparation: 'तैयारी ट्रैक करें',
      trackedInDashboard: 'डैशबोर्ड में ट्रैक किया गया',
      bookmarkScheme: 'योजना सहेजें',
      savedWorkspace: 'कार्यक्षेत्र में सहेजी गई',
    },
    eligibilityPage: {
      eyebrow: 'पात्रता जाँच',
      title: 'मैं किन छात्रवृत्तियों के लिए पात्र हो सकता हूँ?',
      subtitle: 'केवल वे विवरण भरें जो आपको अभी पता हैं। खाली छोड़े गए प्रश्नों का हम अनुमान नहीं लगाते—उन्हें आपकी समीक्षा के लिए चिह्नित रखते हैं।',
      disclaimerTitle: 'कोई गारंटी नहीं सूचना',
      disclaimerBody: 'JANASATHI AI केवल प्रलेखित पात्रता शर्तों का मूल्यांकन करता है और आधिकारिक पोर्टल से जोड़ता है। मानदंड पूरे होने का अर्थ संभावित पात्रता है, सरकारी स्वीकृति की गारंटी नहीं।',
      inputsHeading: 'आपका विवरण',
      missingWhyTitle: 'खाली उत्तरों पर समीक्षा क्यों आवश्यक है',
      missingWhyBody: 'जब आय या अंकों जैसी कोई आवश्यक जानकारी खाली छोड़ी जाती है, तो गलत परिणाम से बचने के लिए हम उस नियम को मैन्युअल समीक्षा हेतु चिह्नित रखते हैं।',
      evaluateBtn: 'पात्रता जाँचें',
      evaluatingBtn: 'आधिकारिक नियम जाँचे जा रहे हैं...',
      summaryEligible: 'संभावित पात्र',
      summaryNeedsInfo: 'समीक्षा आवश्यक',
      summaryNotEligible: 'पात्र नहीं',
      viewSchemeChecklist: 'पूर्ण योजना व चेकलिस्ट देखें',
      officialAppLink: 'आधिकारिक आवेदन लिंक',
      explainInAssistant: 'AI सहायक से सरल व्याख्या प्राप्त करें',
      verdictPotentiallyEligible: 'संभावित पात्र (जाँची गई सभी शर्तें पूर्ण)',
      verdictNeedsMoreInfo: 'अतिरिक्त जानकारी आवश्यक',
      verdictNotEligible: 'पात्र नहीं (अनिवार्य शर्त पूरी नहीं हुई)',
      statusSatisfied: 'पूर्ण',
      statusNotSatisfied: 'अपूर्ण',
      statusMissingInfo: 'अतिरिक्त जानकारी आवश्यक',
      editAnswersBtn: 'उत्तर संपादित करें',
      focusedCheckLabel: 'चयनित छात्रवृत्ति पात्रता जाँच',
      checkAllSchemesBtn: 'सभी योजनाएँ जाँचें',
      priorityInputsTitle: 'इस छात्रवृत्ति के लिए प्रमुख प्रश्न',
      showAllStepsBtn: 'पूरा 4-चरणीय फ़ॉर्म दिखाएँ',
      hideAllStepsBtn: 'अतिरिक्त चरण छिपाएँ',
      otherSchemesTitle: 'अन्य मूल्यांकित छात्रवृत्तियाँ',
      invalidSchemeTitle: 'चयनित छात्रवृत्ति नहीं मिली',
      invalidSchemeBody: 'चयनित लिंक हमारी वर्तमान प्रकाशित सूची में नहीं मिला। इसके बजाय सभी सत्यापित योजनाओं के लिए सामान्य पात्रता जाँच दिखाई जा रही है।',
    },
    assistantPage: {
      eyebrow: 'सत्यापित AI सहायक',
      title: 'अपनी भाषा में प्रश्न पूछें।',
      subtitle: 'हिंदी, तेलुगु या अंग्रेज़ी में पूछें। उत्तर सत्यापित योजना रिकॉर्ड और आधिकारिक पोर्टल लिंक पर आधारित रहते हैं।',
      privacyTitle: 'गोपनीयता एवं सत्यता सुरक्षा',
      privacyGuestBody: 'अतिथि सत्र: लॉगिन आवश्यक नहीं है; आधार, फोन और ईमेल विवरण बाहरी AI API को नहीं भेजे जाते।',
      privacyAuthBody: 'लॉगिन सत्र: आपका नाम, ईमेल और उपयोगकर्ता आईडी केवल Supabase में सुरक्षित रहते हैं—AI प्रदाताओं को नहीं भेजे जाते।',
      shellTitle: 'जनसाथी छात्रवृत्ति मार्गदर्शक',
      starterHeading: 'सुझाए गए प्रश्न',
      inputPlaceholder: 'आवश्यक दस्तावेज़, Fresh बनाम Renewal या आंध्र प्रदेश छात्रवृत्ति के बारे में पूछें...',
      adaptionToggleLabel: 'सरल कार्य-योजना सारांश बनाएँ (Adaption AI)',
      adaptionUnavailableHint: 'सर्वर पर ADAPTION_API_KEY आवश्यक',
      eligibilityToggleLabel: 'मेरा नवीनतम पात्रता परिणाम शामिल करें (बिना व्यक्तिगत पहचान)',
      sourcesHeading: 'सत्यापित आधिकारिक स्रोत',
      actionStepsHeading: 'अगले व्यावहारिक कदम',
      adaptionBriefHeading: 'Adaption AI सरल भाषा सारांश',
      clearChat: 'नयी बातचीत',
      whichScholarshipTitle: 'किस छात्रवृत्ति के दस्तावेज़ चाहिए?',
      whichScholarshipHint: 'अनिवार्य और शर्ताधीन दस्तावेज़ों की सूची तुरंत देखने के लिए नीचे से एक सत्यापित छात्रवृत्ति चुनें (बिना AI कॉल किए)।',
      searchSchemesPlaceholder: 'नाम या विभाग से छात्रवृत्ति खोजें...',
      docsZeroAiNote: 'आधिकारिक दिशानिर्देशों से सीधे प्रदर्शित (बाहरी AI कॉल शून्य)।',
      explainWithAiBtn: 'दस्तावेज़ बारीकियों पर AI से स्पष्टीकरण पूछें',
      suggestedPrompts: [
        'इस छात्रवृत्ति के लिए मुझे कौन-से दस्तावेज़ चाहिए?',
        'PM-USP CSSS Fresh कक्षा 12 बोर्ड पर्सेन्टाइल बनाम Renewal शर्तें समझाएँ।',
        'आंध्र प्रदेश Post-Matric RTF और MTF के लिए संपत्ति व कन्वीनर कोटा नियम क्या हैं?',
      ],
      welcomeMessage:
        'नमस्ते! आप हिंदी, तेलुगु या अंग्रेज़ी में आंध्र प्रदेश और केंद्रीय छात्रवृत्तियों के बारे में पूछ सकते हैं। मैं केवल सत्यापित रिकॉर्ड और आधिकारिक पोर्टल लिंक के आधार पर उत्तर देता हूँ।',
    },
    journeyPage: {
      eyebrow: 'मेरी यात्रा',
      title: 'आपकी चरण-दर-चरण आवेदन तैयारी।',
      subtitle: 'योजना चुनने से लेकर दस्तावेज़ तैयार करने और आधिकारिक पोर्टल पर आवेदन करने तक अपनी प्रगति सहेजें।',
      openTool: 'खोलें',
      notStarted: 'शुरू नहीं हुआ',
      inProgress: 'प्रगति पर',
      completed: 'तैयार',
    },
    settingsPage: {
      eyebrow: 'प्राथमिकताएँ एवं सुलभता',
      title: 'भाषा, मोशन और सेवा स्थिति।',
      subtitle: 'प्रदर्शन भाषा बदलें, एनीमेशन कम करें, स्थानीय ड्राफ्ट हटाएँ और लाइव कनेक्शन की स्थिति देखें।',
      languageSectionTitle: 'भाषा एवं एनीमेशन',
      displayScriptLabel: 'प्रदर्शन एवं AI उत्तर लिपि',
      motionHeading: 'सुलभता एवं मोशन वरीयता',
      motionSystem: 'सिस्टम अनुसार',
      motionFull: 'पूर्ण मोशन',
      motionReduced: 'कम मोशन',
      replaySampleLabel: 'परिचय एनीमेशन फिर से चलाएँ',
      replaySampleHint: 'मुख्य पृष्ठ पर छह सेकंड का सिनेमैटिक परिचय एनीमेशन एक बार फिर से चलाता है।',
      accountPrivacyTitle: 'खाता एवं गोपनीयता नियंत्रण',
      signedInAccountPrefix: 'साइन इन खाता:',
      signedInAccountFallback: 'सत्यापित नागरिक',
      signedInPrivacyCopy: 'आपकी प्रोफ़ाइल और चेकलिस्ट Supabase RLS सुरक्षा के साथ सिंक रहती हैं।',
      guestPrivacyCopy: 'अतिथि मोड सक्रिय है। ड्राफ्ट उत्तर और चरण केवल आपके ब्राउज़र में रहते हैं।',
      clearDraftsBtn: 'स्थानीय ब्राउज़र ड्राफ्ट साफ़ करें',
      confirmRegionAria: 'स्थानीय ड्राफ्ट हटाने की पुष्टि',
      confirmClearQuestion: 'सहेजे गए अतिथि ड्राफ्ट साफ़ करें?',
      confirmClearBtn: 'साफ़ करने की पुष्टि करें',
      cancelBtn: 'रद्द करें',
      draftsClearedNotice: 'स्थानीय ब्राउज़र ड्राफ्ट और अतिथि प्रगति रीसेट हो गई है।',
      signOutBtn: 'साइन आउट',
      signInSyncBtn: 'डिवाइस में सिंक करने के लिए साइन इन करें',
      backendSectionTitle: 'बैकएंड एवं डेटाबेस स्थिति',
      aiSectionTitle: 'AI एवं बहुभाषी सेवा स्थिति',
      recheck: 'पुनः जाँचें',
      supabaseClientLabel: 'फ्रंटएंड Supabase क्लाइंट',
      fastApiLabel: 'FastAPI बैकएंड',
      postgresLabel: 'Supabase PostgreSQL',
      geminiLabel: 'Gemini AI (सर्वर-साइड)',
      adaptionLabel: 'Adaption AI फ़ेलओवर',
      configuredTag: 'सक्रिय सेटअप',
      pendingTag: 'लंबित',
      checkingTag: 'जाँच हो रही है...',
      reachableTag: 'उपलब्ध',
      offlineTag: 'ऑफ़लाइन',
      connectedTag: 'कनेक्टेड',
      unverifiedTag: 'लंबित / असत्यापित',
      activePrefix: 'सक्रिय',
      unavailableTag: 'अनुपलब्ध',
      notConfiguredTag: 'कॉन्फ़िगर नहीं',
      securityFootnote: 'सभी API कुंजियाँ केवल सर्वर के FastAPI परिवेश में रहती हैं और ब्राउज़र बंडल में कभी नहीं आतीं।',
      reviewPrivacyLink: 'गोपनीयता नीति पढ़ें',
      securityCenterTitle: 'सुरक्षा केंद्र (Security Center)',
      securityCenterSubtitle: 'ईमेल पुष्टि, दो-चरणीय सत्यापन स्थिति और वर्तमान सत्र प्रमाणीकरण।',
      securityEmailStatusLabel: 'पंजीकृत ईमेल पुष्टि',
      securityEmailConfirmed: 'पुष्टिकृत',
      securityEmailPending: 'पुष्टि लंबित',
      securityTwoStepLabel: 'ईमेल दो-चरणीय सत्यापन',
      securitySessionLabel: 'वर्तमान सत्र सत्यापन',
      securityProviderLabel: 'ईमेल वितरण सेवा',
      securityRolloutOffBadge: 'नियंत्रित रोलआउट (निष्क्रिय)',
      securityOptionalOffBadge: 'वैकल्पिक (सक्रिय नहीं)',
      securityActiveBadge: 'सक्रिय (ईमेल OTP)',
      securitySessionVerifiedBadge: 'ईमेल कोड द्वारा सत्यापित',
      securitySessionPasswordOnly: 'केवल पासवर्ड सत्र',
      securityProviderReady: 'कॉन्फ़िगर (Resend)',
      securityProviderPending: 'प्रदाता सेटअप लंबित',
      securityRolloutNotice: 'ईमेल दो-चरणीय सत्यापन नियंत्रित रोलआउट फ़्लैग के अधीन है। वास्तविक ईमेल वितरण सत्यापित होने तक सामान्य साइन-इन जारी रहता है।',
      securityMandatoryNotice: 'वर्तमान सुरक्षा नीति के अंतर्गत सभी नए साइन-इन के लिए ईमेल दो-चरणीय सत्यापन अनिवार्य है।',
      securityEnableBtn: 'ईमेल दो-चरणीय सत्यापन सक्षम करें',
      securityDisableBtn: 'दो-चरणीय सत्यापन अक्षम करें',
      securityCancelBtn: 'सेटअप रद्द करें',
      securityEnterCodeHint: 'वितरण की पुष्टि करने और सुरक्षा चालू करने के लिए अपने ईमेल पर प्राप्त छह अंकों का कोड दर्ज करें।',
      securityVerifyEnableBtn: 'पुष्टि करें और सक्षम करें',
    },
    documentsPage: {
      eyebrow: 'दस्तावेज़ जाँच',
      title: 'जाँचें कि कौन-से दस्तावेज़ तैयार हैं।',
      subtitle: 'बिना फ़ाइल अपलोड किए आवश्यक प्रमाणपत्र देखें, या 10 MB तक की गैर-संवेदनशील PDF/JPG/PNG फ़ाइलों से तैयारी स्तर जाँचें।',
      privacyTitle: 'गोपनीयता एवं अस्थायी विश्लेषण सुरक्षा',
      privacyBody: 'अपलोड की गई फ़ाइलें डिस्क पर स्थायी रूप से सहेजी नहीं जातीं और Adaption AI को नहीं भेजी जातीं। आधार, PAN या बैंक पासबुक अपलोड न करें—उन्हें नीचे चेकलिस्ट में निजी रूप से चिह्नित करें।',
      consentLabel: 'मैं फ़ाइलों को स्थायी रूप से सहेजे बिना Gemini द्वारा अस्थायी विश्लेषण के लिए स्पष्ट सहमति देता/देती हूँ।',
      consentWarning: 'दस्तावेज़ विश्लेषण चलाने से पहले कृपया ऊपर सहमति बॉक्स पर टिक करें।',
      schemeLabel: 'लक्षित सत्यापित छात्रवृत्ति योजना',
      loadingSchemeLabel: 'छात्रवृत्ति विवरण लोड हो रहा है...',
      unknownSchemeTitle: 'वर्तमान सूची में यह छात्रवृत्ति नहीं मिली',
      unknownSchemeNotice: 'चयनित लिंक वर्तमान सूची में उपलब्ध नहीं है। नीचे सूची से योजना चुनें या पुनः लोड करें।',
      schemesLoadErrorNotice: 'बैकएंड से सत्यापित योजनाओं की सूची लोड नहीं हो सकी।',
      retrySchemesBtn: 'सूची फिर लोड करें',
      dropTitle: 'यहाँ फ़ाइलें ड्रैग और ड्रॉप करें या चुनें',
      dropHint: 'PDF, JPG, JPEG, PNG स्वीकार्य (प्रति फ़ाइल <= 10 MB, अधिकतम 8 फ़ाइलें)। अपठनीय फ़ाइलें मैन्युअल समीक्षा के लिए चिह्नित होंगी।',
      chooseFiles: 'दस्तावेज़ चुनें',
      loadSamplesBtn: 'सिंथेटिक डेमो नमूने लोड करें',
      analyzeBtn: 'दस्तावेज़ जाँचें और तैयारी देखें',
      analyzingBtn: 'फ़ाइल हस्ताक्षर और दस्तावेज़ जाँचे जा रहे हैं...',
      clearResultsBtn: 'परिणाम व फ़ाइलें साफ़ करें',
      readinessTitle: 'आवेदन दस्तावेज़ तैयारी स्कोर',
      readinessDisclaimer: 'यह स्कोर केवल दस्तावेज़ चेकलिस्ट पूर्णता दर्शाता है—यह दस्तावेज़ की प्रामाणिकता, योजना पात्रता या सरकारी स्वीकृति की गारंटी नहीं देता।',
      presentHeading: 'उपस्थित / सत्यापित आवश्यक दस्तावेज़',
      missingMandatoryHeading: 'अनुपलब्ध अनिवार्य दस्तावेज़',
      conditionalHeading: 'शर्ताधीन / वैकल्पिक दस्तावेज़',
      unreadableHeading: 'अपठनीय / मैन्युअल समीक्षा आवश्यक',
      validityHeading: 'संभावित वैधता चेतावनियाँ',
      nextStepsHeading: 'व्यक्तिगत अगले कदम',
      adaptionPlanHeading: 'Adaption AI तैयारी कार्य-योजना',
      saveChecklistBtn: 'डैशबोर्ड पर चेकलिस्ट सहेजें',
      checklistSavedNotice: 'आपकी चेकलिस्ट RLS सुरक्षा के साथ Supabase कार्यक्षेत्र में सहेजी गई है।',
      signInToSaveHint: 'अतिथि मोड: चेकलिस्ट को क्लाउड में सहेजने के लिए /login पर साइन इन करें।',
    },
    auth: {
      skipAnimation: 'छोड़ें',
      backToHome: 'होम पर वापस',
      gatewayHeadlineLead: 'हर अवसर की शुरुआत',
      gatewayHeadlineAccent: 'सही पहुँच से होती है।',
      gatewaySub: 'अवसर खोजें, अपनी पात्रता समझें और आत्मविश्वास के साथ तैयारी करें।',
      loginBadge: 'नागरिक प्रवेश',
      loginHeading: 'वापसी पर स्वागत है।',
      loginSubtitle: 'अपनी छात्रवृत्ति यात्रा जारी रखें।',
      registerBadge: 'नया खाता',
      registerHeading: 'अपना खाता बनाएँ।',
      registerSubtitle: 'पात्र योजनाएँ सहेजें और अपनी तैयारी को निजी रूप से ट्रैक करें।',
      fullNameLabel: 'पूरा नाम',
      fullNamePlaceholder: 'उदा: साई किरण',
      stateLabel: 'राज्य / केंद्र शासित प्रदेश (वैकल्पिक)',
      statePlaceholder: 'उदा: आंध्र प्रदेश',
      emailLabel: 'ईमेल पता',
      emailPlaceholder: 'citizen@example.in',
      passwordLabel: 'पासवर्ड',
      passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
      registerPasswordPlaceholder: 'न्यूनतम 6 अक्षर',
      showPasswordAria: 'पासवर्ड दिखाएँ',
      hidePasswordAria: 'पासवर्ड छिपाएँ',
      signInBtn: 'साइन इन करें',
      signingInBtn: 'साइन इन हो रहा है...',
      createAccountBtn: 'खाता बनाएँ',
      creatingAccountBtn: 'खाता बनाया जा रहा है...',
      newCitizenPrompt: 'JANASATHI AI पर नए हैं?',
      createAccountLink: 'नया खाता बनाएँ',
      existingCitizenPrompt: 'पहले से खाता है?',
      signInLink: 'साइन इन करें',
      guestBtn: 'अतिथि के रूप में योजनाएँ देखें',
      privacyNoteLogin: 'आपकी सहेजी गई छात्रवृत्तियाँ और चेकलिस्ट केवल आपके खाते तक निजी रहती हैं।',
      privacyNoteRegister: 'हम कभी भी आधार नंबर, पैन कार्ड या बैंक पासवर्ड नहीं माँगते।',
      privacyPolicyLink: 'गोपनीयता नीति',
      supabaseMissingTitle: 'प्रमाणीकरण सेटअप अनुपस्थित',
      supabaseMissingLogin: 'साइन इन सक्षम करने के लिए VITE_SUPABASE_URL और VITE_SUPABASE_PUBLISHABLE_KEY सेट करें।',
      supabaseMissingRegister: 'खाता पंजीकरण के लिए VITE_SUPABASE_URL और VITE_SUPABASE_PUBLISHABLE_KEY कॉन्फ़िगर करें।',
      otpBadge: 'दो-चरणीय सत्यापन',
      otpHeading: 'अपनी पहचान सत्यापित करें।',
      otpSubtitle: 'अपने पंजीकृत ईमेल पर भेजा गया छह अंकों का सुरक्षा कोड दर्ज करें।',
      otpSentToPrefix: 'पंजीकृत पते पर भेजा गया:',
      otpExpiresLabel: 'कोड समाप्ति:',
      otpExpiredLabel: 'कोड समाप्त हो गया — नया सुरक्षा कोड मँगवाएँ।',
      otpAttemptsPrefix: 'शेष प्रयास:',
      otpVerifyBtn: 'सत्यापित करें और आगे बढ़ें',
      otpVerifyingBtn: 'कोड सत्यापित हो रहा है...',
      otpResendReadyBtn: 'नया सुरक्षा कोड भेजें',
      otpResendWaitPrefix: 'पुनः भेजने में समय:',
      otpSendingCode: 'ईमेल सुरक्षा कोड भेजा जा रहा है...',
      otpChangeAccountBtn: 'खाता बदलें / साइन आउट',
      otpSecurityNote: 'अपना छह अंकों का सुरक्षा कोड कभी किसी के साथ साझा न करें। कोड 5 मिनट में समाप्त हो जाता है और इस सत्र में केवल एक बार मान्य है।',
    },
    intelligenceHub: {
      eyebrow: 'व्यक्तिगत छात्रवृत्ति बुद्धिमत्ता',
      title: 'आपकी प्रोफ़ाइल के अनुरूप अवसर।',
      subtitle: 'सभी सत्यापित आधिकारिक नियमों पर आधारित सटीक मूल्यांकन—पात्रता, आवश्यक विवरण और अगले कदमों के साथ।',
      findMyScholarshipsBtn: 'मेरी छात्रवृत्तियाँ खोजें',
      refreshMatchesBtn: 'परिणाम रीफ़्रेश करें',
      matchingInProgress: 'सत्यापित नियम जाँचे जा रहे हैं...',
      tabEligible: 'संभावित रूप से पात्र',
      tabNeedsInfo: 'अतिरिक्त जानकारी आवश्यक',
      tabNotEligible: 'अनिवार्य शर्तें पूरी नहीं',
      tabAll: 'सभी मूल्यांकित',
      coverageLabel: 'नियम विवरण पूर्णता',
      coverageHint: 'उन नियमों का प्रतिशत जिनके लिए आपने जानकारी दी है। यह केवल प्रोफ़ाइल पूर्णता दर्शाता है, सरकारी स्वीकृति की गारंटी नहीं देता।',
      rulesMetPrefix: 'संतुष्ट',
      rulesUnmetPrefix: 'अपूर्ण',
      rulesMissingPrefix: 'अज्ञात',
      missingProfileTitle: 'स्पष्ट पात्रता जानने के लिए आवश्यक प्रोफ़ाइल विवरण',
      missingProfileAction: 'अधूरी प्रोफ़ाइल भरें',
      nextActionHeading: 'अनुशंसित अगला कदम',
      priorityActionsTitle: 'आपके व्यक्तिगत अगले कदम',
      inspectGraphBtn: 'निर्णय ग्राफ़ देखें',
      hideGraphBtn: 'निर्णय ग्राफ़ छिपाएँ',
      ruleBreakdownSummary: 'नियम-दर-नियम स्पष्टीकरण',
      addToCompareBtn: 'तुलना करें',
      inCompareBtn: 'तुलना में चयनित',
      compareLimitHint: 'आप एक साथ अधिकतम 3 छात्रवृत्तियों की तुलना कर सकते हैं।',
      compareBarTitle: 'तुलना हेतु चयनित',
      compareSelectedBtn: 'आमने-सामने तुलना करें',
      clearCompareBtn: 'हटाएँ',
      compareEyebrow: 'तुलना इंजन',
      compareTitle: 'सत्यापित छात्रवृत्तियों की स्पष्ट तुलना करें।',
      compareSubtitle: 'तीन योजनाओं तक के वित्तीय लाभ, आपकी पात्रता स्थिति, आय सीमा, अनिवार्य दस्तावेज़ और तैयारी स्तर को एक साथ देखें।',
      compareEmptyTitle: 'तुलना के लिए छात्रवृत्ति चुनें',
      compareEmptyBody: 'सभी शर्तों को आमने-सामने देखने के लिए नीचे या योजना एक्सप्लोरर / डैशबोर्ड से 3 तक योजनाएँ चुनें।',
      compareDifferencesTitle: 'मुख्य अंतर और पात्रता चेतावनी',
      dimEligibility: 'व्यक्तिगत पात्रता और नियम',
      dimBenefits: 'सत्यापित वित्तीय लाभ',
      dimRegion: 'लागू क्षेत्र और मंत्रालय',
      dimAcademics: 'शैक्षणिक आवश्यकताएँ',
      dimIncome: 'आय और संपत्ति शर्तें',
      dimDocuments: 'अनिवार्य दस्तावेज़',
      dimReadiness: 'दस्तावेज़ तैयारी स्तर',
      dimDeadline: 'आवेदन अंतिम तिथि',
      dimOfficialLink: 'आधिकारिक आवेदन पोर्टल',
      emptyGroupNotice: 'आपकी वर्तमान प्रोफ़ाइल के लिए इस श्रेणी में कोई छात्रवृत्ति नहीं है।',
    },
    prepWorkspace: {
      eyebrow: 'Adaption AI तैयारी एजेंट',
      title: 'व्यक्तिगत आवेदन तैयारी कार्यक्षेत्र',
      subtitle:
        'निर्धारित पात्रता नियमों, अधूरे प्रोफ़ाइल विवरण और आपकी पुष्टि की गई दस्तावेज़ चेकलिस्ट पर आधारित चरणबद्ध योजना।',
      schemeSelectLabel: 'लक्षित छात्रवृत्ति',
      generatePlanBtn: 'Adaption AI योजना बनाएँ',
      regeneratePlanBtn: 'योजना पुनः बनाएँ',
      refreshStateBtn: 'तैयारी रीफ़्रेश करें',
      generatingPlan: 'Adaption AI (Qwen3.5-397B) आपकी योजना तैयार कर रहा है…',
      refreshingState: 'दस्तावेज़ तैयारी अपडेट हो रही है…',
      adaptionBadge: 'Adaption AI · qwen3.5-397b',
      deterministicBadge: 'निर्धारित तैयारी चेकलिस्ट',
      materialChangeBanner:
        'आपकी पिछली AI योजना के बाद आपकी चेकलिस्ट या प्रोफ़ाइल बदल गई है। सुझाव अपडेट करने के लिए योजना पुनः बनाएँ।',
      nextActionHeading: 'उच्च-प्राथमिकता अगला कदम',
      summaryHeading: 'सत्यापित तैयारी सारांश',
      actionsHeading: 'प्राथमिकता-आधारित कार्य चरण',
      checklistHeading: 'इंटरैक्टिव दस्तावेज़ चेकलिस्ट',
      applicationStageLabel: 'आवेदन चरण',
      stageNotStarted: 'शुरू नहीं हुआ',
      stagePreparing: 'दस्तावेज़ तैयार किए जा रहे हैं',
      stageApplied: 'आवेदन के लिए तैयार',
      stageCompleted: 'आधिकारिक पोर्टल पर जमा किया गया',
      missingRulesHeading: 'पात्रता अंतराल और अधूरी शर्तें',
      officialSourcesHeading: 'आधिकारिक स्रोत और पोर्टल लिंक',
      limitationsHeading: 'महत्वपूर्ण सीमाएँ',
      mandatoryTag: 'अनिवार्य',
      conditionalTag: 'शर्त के अनुसार',
      manualOnlyTag: 'केवल निजी मैनुअल पुष्टि',
      readinessLabel: 'अनिवार्य तैयारी',
      completedTag: 'पूर्ण',
      pendingTag: 'लंबित',
      priorityHigh: 'उच्च प्राथमिकता',
      priorityMedium: 'अगला सुझाव',
      priorityAdvisory: 'सलाहकार जाँच',
      dependencyPrefix: 'निर्भर करता है',
      completionPrefix: 'पूर्ण होने की शर्त',
      openPrepBtn: 'तैयारी योजना खोलें',
    },
    reportExport: {
      triggerSingleBtn: 'PDF रिपोर्ट',
      triggerCompareBtn: 'तुलना PDF',
      modalEyebrow: 'छात्रवृत्ति तैयारी रिपोर्ट पूर्वावलोकन',
      compareModalEyebrow: 'तुलनात्मक छात्रवृत्ति रिपोर्ट पूर्वावलोकन',
      compareModalTitle: 'छात्रवृत्ति तुलना रिपोर्ट',
      languageLabel: 'PDF निर्यात भाषा',
      switchEnglishBtn: 'अंग्रेज़ी PDF चुनें',
      privacyHeading: 'गोपनीयता सुरक्षा (नाम डिफ़ॉल्ट रूप से छिपा है)',
      includeNameLabel: 'कवर पर प्रदर्शन नाम शामिल करें',
      includeNameAccountHint: 'आपका खाता नाम शामिल होगा:',
      includeNameGuestHint: 'वैकल्पिक नाम (आधार, फ़ोन या ईमेल शामिल नहीं)।',
      guestNamePlaceholder: 'वैकल्पिक नाम लिखें',
      loadingPreview: 'सत्यापित पात्रता और तैयारी विवरण तैयार हो रहा है…',
      staleNotice:
        'इस AI योजना के बाद आपकी प्रोफ़ाइल या चेकलिस्ट बदली है। PDF में नवीनतम चेकलिस्ट स्थिति दिखाई जाएगी।',
      sectionsTitle: 'PDF में शामिल अनुभाग',
      excludedTitle: 'गोपनीयता हेतु बाहर रखे गए विवरण',
      displayNameStatusLabel: 'कवर नाम स्थिति',
      omittedValue: 'गोपनीयता हेतु शामिल नहीं',
      downloadBtn: 'PDF रिपोर्ट डाउनलोड करें',
      downloadingBtn: 'PDF बन रही है…',
      closeBtn: 'बंद करें',
      readyNotice: 'PDF तैयार है',
      openFallbackLink: 'PDF खोलें',
    },
  },
}
