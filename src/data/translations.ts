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
    benefitsLabel: string
    deadlineLabel: string
    viewDetails: string
    officialPortal: string
    checkEligibilityCta: string
    resetFilters: string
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
    backendSectionTitle: string
    aiSectionTitle: string
    recheck: string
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
    schemesPage: {
      eyebrow: '01 / Scheme Explorer',
      title: 'Discover verified public pathways.',
      subtitle: 'Search verified Andhra Pradesh and Central Government scholarships backed by official portals, documented benefits, and transparent deadlines.',
      searchPlaceholder: 'Search schemes by name, ministry, or keyword (e.g., Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'Region:',
      categoryLabel: 'Category:',
      allRegions: 'All Regions',
      andhraPradesh: 'Andhra Pradesh',
      centralIndia: 'Central India',
      verifiedHeading: 'Verified Government Schemes',
      benefitsLabel: 'Benefits:',
      deadlineLabel: 'Deadline:',
      viewDetails: 'View Details',
      officialPortal: 'Official Portal',
      checkEligibilityCta: 'Check My Eligibility Across Schemes',
      resetFilters: 'Reset Filters',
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
      eyebrow: '02 / Eligibility Transparency Engine',
      title: 'Deterministic rule-by-rule clarity.',
      subtitle: 'Evaluate individual scheme requirements against verified official criteria. Unprovided inputs are flagged as Additional information required—never guessed.',
      disclaimerTitle: 'No Guarantee Disclaimer',
      disclaimerBody: 'JANASATHI AI evaluates documented eligibility conditions transparently and links directly to official sources. Meeting criteria indicates potential eligibility only and never guarantees government approval.',
      inputsHeading: 'Citizen Criteria Inputs',
      evaluateBtn: 'Evaluate Eligibility',
      evaluatingBtn: 'Evaluating Official Rules...',
      summaryEligible: 'Potentially Eligible',
      summaryNeedsInfo: 'Needs More Info',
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
    },
    assistantPage: {
      eyebrow: '04 / Verified AI Assistant',
      title: 'Multilingual guidance grounded in verified portals.',
      subtitle: 'Ask questions in English, Telugu, or Hindi. FastAPI retrieves verified scheme records from Supabase before consulting Gemini AI.',
      privacyTitle: 'Privacy & Grounding Protection',
      privacyGuestBody: 'Guest Session: Your queries never require login, and Aadhaar numbers, phone numbers, and emails are redacted before reaching external AI APIs.',
      privacyAuthBody: 'Authenticated Session: Your account credentials, email, and user ID stay strictly within Supabase Auth/PostgreSQL and are never sent to Gemini or Adaption AI.',
      shellTitle: 'JANASATHI VERIFIED RAG ASSISTANT',
      starterHeading: 'Suggested Questions',
      inputPlaceholder: 'Ask about scheme eligibility, documents, Fresh vs Renewal, or AP scholarships...',
      adaptionToggleLabel: 'Generate Plain-Language Action Brief (Adaption AI)',
      adaptionUnavailableHint: 'Requires server-side ADAPTION_API_KEY',
      eligibilityToggleLabel: 'Include my latest eligibility summary (anonymized, no PII)',
      sourcesHeading: 'Verified Official Citations',
      actionStepsHeading: 'Actionable Next Steps',
      adaptionBriefHeading: 'Adaption AI Plain-Language Brief',
      clearChat: 'New Conversation',
      suggestedPrompts: [
        'Compare PM-USP CSSS Fresh Class 12 Board percentile vs Renewal requirements.',
        'What asset and Convener Quota rules apply to Andhra Pradesh Post-Matric RTF & MTF?',
        'Which documents are mandatory for AICTE Saksham & Pragati scholarships?',
      ],
      welcomeMessage:
        'Namaste! Ask me about any verified Andhra Pradesh or Central scholarship in English, Telugu, or Hindi. I retrieve live Supabase records first, cite official portals, and never fabricate deadlines or approval guarantees.',
    },
    journeyPage: {
      eyebrow: '04 / My Journey',
      title: 'Your step-by-step civic roadmap.',
      subtitle: 'Track preparation from initial scheme discovery to official portal submission. Click any milestone state to update your readiness.',
      openTool: 'Open Tool',
      notStarted: 'Not Started',
      inProgress: 'In Progress',
      completed: 'Ready',
    },
    settingsPage: {
      eyebrow: 'Preferences & Accessibility',
      title: 'Language, motion, and connection diagnostics.',
      subtitle: 'Customize regional scripts, animation intensity, session status, and verify live FastAPI, Supabase, and AI provider connectivity.',
      languageSectionTitle: 'Language & Animation',
      backendSectionTitle: 'Backend & Database Status',
      aiSectionTitle: 'AI & Multilingual Services',
      recheck: 'Recheck',
    },
    documentsPage: {
      eyebrow: '03 / Document Intelligence & Application Readiness',
      title: 'Verify document readiness with clarity.',
      subtitle: 'Upload non-sensitive PDF, JPG, JPEG, or PNG certificates (up to 10 MB each) to extract metadata in-memory via Gemini and compute deterministic scholarship readiness.',
      privacyTitle: 'Privacy & Non-Retention Safeguards',
      privacyBody: 'Raw files are validated in memory only and never saved to disk or sent to Adaption AI. Do NOT upload Aadhaar, PAN, bank passbooks, or passwords—confirm those privately in the checklist below.',
      consentLabel: 'I give explicit consent to analyze non-sensitive uploaded documents temporarily in-memory via Gemini without permanently storing files.',
      consentWarning: 'Please tick the explicit AI processing consent checkbox above before running document analysis.',
      schemeLabel: 'Target Verified Scholarship',
      dropTitle: 'Drag & drop certificates here, or select files',
      dropHint: 'Supports PDF, JPG, JPEG, PNG up to 10 MB per file (max 8 per batch). Unreadable scans are flagged for manual review.',
      chooseFiles: 'Choose Documents',
      loadSamplesBtn: 'Load Synthetic Sample Pack',
      analyzeBtn: 'Analyze Documents & Check Readiness',
      analyzingBtn: 'Validating Signatures & Analyzing Documents...',
      clearResultsBtn: 'Clear Results & Files',
      readinessTitle: 'Deterministic Application Readiness',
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
    schemesPage: {
      eyebrow: '01 / పథకాల అన్వేషణ',
      title: 'ధృవీకరించబడిన ప్రభుత్వ పథకాలను కనుగొనండి.',
      subtitle: 'అధికారిక పోర్టల్స్, ఆమోదించబడిన ప్రయోజనాలు మరియు గడువు వివరాలతో కూడిన ఆంధ్రప్రదేశ్ మరియు కేంద్ర ప్రభుత్వ విద్యార్థి పథకాలు.',
      searchPlaceholder: 'పథకం పేరు, మంత్రిత్వ శాఖ లేదా కీవర్డ్ ద్వారా వెతకండి (ఉదా: Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'ప్రాంతం:',
      categoryLabel: 'విభాగం:',
      allRegions: 'అన్ని ప్రాంతాలు',
      andhraPradesh: 'ఆంధ్రప్రదేశ్',
      centralIndia: 'కేంద్ర ప్రభుత్వం',
      verifiedHeading: 'ధృవీకరించబడిన ప్రభుత్వ పథకాలు',
      benefitsLabel: 'ప్రయోజనాలు:',
      deadlineLabel: 'చివరి తేదీ:',
      viewDetails: 'వివరాలు చూడండి',
      officialPortal: 'అధికారిక పోర్టల్',
      checkEligibilityCta: 'అన్ని పథకాలకు నా అర్హత తనిఖీ చేయండి',
      resetFilters: 'ఫిల్టర్లు రీసెట్ చేయండి',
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
      eyebrow: '02 / అర్హత పారదర్శకత ఇంజిన్',
      title: 'నియమం-నియమంగా స్పష్టమైన అర్హత తనిఖీ.',
      subtitle: 'అధికారిక ప్రమాణాలతో ప్రతి షరతును వేరువేరుగా తనిఖీ చేయండి. సమాచారం ఇవ్వని అంశాలు అంచనా వేయబడవు—తప్పనిసరి అదనపు సమాచారంగా చూపబడతాయి.',
      disclaimerTitle: 'హామీ లేని ప్రకటన',
      disclaimerBody: 'JANASATHI AI అధికారిక నిబంధనలను మాత్రమే పారదర్శకంగా సరిపోల్చుతుంది. అర్హత సరిపోలడం అంటే సంభావ్య అర్హత మాత్రమే—ప్రభుత్వ ఆమోదానికి హామీ కాదు.',
      inputsHeading: 'పౌరుల అర్హత వివరాలు',
      evaluateBtn: 'అర్హతను తనిఖీ చేయండి',
      evaluatingBtn: 'నిబంధనలు పరిశీలిస్తోంది...',
      summaryEligible: 'సంభావ్య అర్హులు',
      summaryNeedsInfo: 'మరింత సమాచారం అవసరం',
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
    },
    assistantPage: {
      eyebrow: '04 / ధృవీకరించబడిన AI సహాయకుడు',
      title: 'అధికారిక సమాచారంతో బహుభాషా మార్గదర్శనం.',
      subtitle: 'ఇంగ్లీష్, తెలుగు లేదా హిందీలో ప్రశ్నలు అడగండి. FastAPI ముందుగా Supabase నుండి ధృవీకరించబడిన పథకాలను తీసుకుని సమాధానమిస్తుంది.',
      privacyTitle: 'గోప్యత & ఖచ్చితత్వ రక్షణ',
      privacyGuestBody: 'అతిథి సెషన్: లాగిన్ అవసరం లేదు; ఆధార్, ఫోన్ మరియు ఇమెయిల్ వివరాలు బాహ్య AI కు పంపబడవు.',
      privacyAuthBody: 'లాగిన్ సెషన్: మీ పేరు, ఇమెయిల్ మరియు యూజర్ ఐడీ Supabase లోనే ఉంటాయి—AI ప్రొవైడర్లకు పంపబడవు.',
      shellTitle: 'జనసాథి ధృవీకరించబడిన RAG సహాయకుడు',
      starterHeading: 'సూచించిన ప్రశ్నలు',
      inputPlaceholder: 'పథకాల అర్హత, పత్రాలు, Fresh vs Renewal లేదా AP స్కాలర్‌షిప్ గురించి అడగండి...',
      adaptionToggleLabel: 'సరళమైన కార్యాచరణ సారాంశం పొందండి (Adaption AI)',
      adaptionUnavailableHint: 'సర్వర్ ADAPTION_API_KEY అవసరం',
      eligibilityToggleLabel: 'నా తాజా అర్హత ఫలితాన్ని చేర్చండి (వ్యక్తిగత వివరాలు లేకుండా)',
      sourcesHeading: 'అధికారిక ప్రభుత్వ మూలాలు',
      actionStepsHeading: 'తదుపరి కార్యాచరణ దశలు',
      adaptionBriefHeading: 'Adaption AI సరళీకృత సారాంశం',
      clearChat: 'కొత్త సంభాషణ',
      suggestedPrompts: [
        'PM-USP CSSS Fresh ఇంటర్ బోర్డ్ పర్సంటైల్ మరియు Renewal నిబంధనలు వివరించండి.',
        'ఆంధ్రప్రదేశ్ Post-Matric RTF & MTF కోసం ఆస్తి మరియు కన్వీనర్ కోటా నియమాలు ఏమిటి?',
        'AICTE Saksham మరియు Pragati స్కాలర్‌షిప్‌లకు ఏ పత్రాలు తప్పనిసరి?',
      ],
      welcomeMessage:
        'నమస్కారం! తెలుగు, ఇంగ్లీష్ లేదా హిందీలో ఆంధ్రప్రదేశ్ మరియు కేంద్ర విద్యార్థి పథకాల గురించి అడగండి. నేను Supabase అధికారిక రికార్డుల ఆధారంగా మాత్రమే సమాధానమిస్తాను.',
    },
    journeyPage: {
      eyebrow: '04 / నా ప్రయాణం',
      title: 'దశలవారీ దరఖాస్తు మార్గదర్శనం.',
      subtitle: 'పథకం అన్వేషణ నుండి అధికారిక పోర్టల్ సమర్పణ వరకు మీ సన్నాహాన్ని ట్రాక్ చేయండి.',
      openTool: 'తెరవండి',
      notStarted: 'ప్రారంభం కాలేదు',
      inProgress: 'కొనసాగుతోంది',
      completed: 'సిద్ధంగా ఉంది',
    },
    settingsPage: {
      eyebrow: 'ప్రాధాన్యతలు & యాక్సెసిబిలిటీ',
      title: 'భాష, యానిమేషన్ మరియు కనెక్షన్ వివరాలు.',
      subtitle: 'ప్రాంతీయ భాష, మోషన్ మరియు FastAPI / Supabase / AI స్థితిని తనిఖీ చేయండి.',
      languageSectionTitle: 'భాష & యానిమేషన్',
      backendSectionTitle: 'బ్యాకెండ్ & డేటాబేస్ స్థితి',
      aiSectionTitle: 'AI & బహుభాషా సేవల స్థితి',
      recheck: 'మళ్ళీ తనిఖీ చేయండి',
    },
    documentsPage: {
      eyebrow: '03 / పత్రాల విశ్లేషణ & దరఖాస్తు సంసిద్ధత',
      title: 'పత్రాల సంసిద్ధతను స్పష్టంగా నిర్ధారించుకోండి.',
      subtitle: '10 MB లోపు PDF, JPG, JPEG లేదా PNG సర్టిఫికెట్లను అప్‌లోడ్ చేసి పత్రాల రకం, జారీ అధికారి, విద్యా సంవత్సరం మరియు దరఖాస్తు సంసిద్ధతను తెలుసుకోండి.',
      privacyTitle: 'గోప్యత & తాత్కాలిక విశ్లేషణ భద్రత',
      privacyBody: 'అసలు ఫైళ్లు శాశ్వతంగా సేవ్ చేయబడవు మరియు Adaption AI కు పంపబడవు. ఆధార్, PAN లేదా బ్యాంక్ పాస్‌బుక్ అప్‌లోడ్ చేయవద్దు—వాటిని చెక్‌లిస్ట్‌లో ప్రైవేట్‌గా నిర్ధారించండి.',
      consentLabel: 'ఫైళ్లను శాశ్వతంగా నిల్వ చేయకుండా Gemini ద్వారా తాత్కాలికంగా విశ్లేషించడానికి నేను స్పష్టమైన అనుమతి ఇస్తున్నాను.',
      consentWarning: 'పత్రాల విశ్లేషణ ప్రారంభించే ముందు దయచేసి పై అనుమతి బాక్స్‌ను టిక్ చేయండి.',
      schemeLabel: 'ఎంచుకున్న ధృవీకరించబడిన పథకం',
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
    schemesPage: {
      eyebrow: '01 / योजना खोज',
      title: 'सत्यापित सरकारी मार्ग खोजें।',
      subtitle: 'आधिकारिक पोर्टल, प्रमाणित लाभ और स्पष्ट अंतिम तिथि के साथ आंध्र प्रदेश और केंद्र सरकार की छात्रवृत्तियाँ खोजें।',
      searchPlaceholder: 'योजना का नाम, मंत्रालय या कीवर्ड खोजें (उदा: Pragati, Jnanabhumi, CSSS)...',
      regionLabel: 'क्षेत्र:',
      categoryLabel: 'श्रेणी:',
      allRegions: 'सभी क्षेत्र',
      andhraPradesh: 'आंध्र प्रदेश',
      centralIndia: 'केंद्र सरकार',
      verifiedHeading: 'सत्यापित सरकारी योजनाएँ',
      benefitsLabel: 'लाभ:',
      deadlineLabel: 'अंतिम तिथि:',
      viewDetails: 'विवरण देखें',
      officialPortal: 'आधिकारिक पोर्टल',
      checkEligibilityCta: 'सभी योजनाओं के लिए पात्रता जाँचें',
      resetFilters: 'फ़िल्टर रीसेट करें',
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
      eyebrow: '02 / पात्रता पारदर्शिता इंजन',
      title: 'नियम-दर-नियम स्पष्ट पात्रता जाँच।',
      subtitle: 'सत्यापित सरकारी शर्तों के विरुद्ध हर मानदंड को अलग-अलग परखें। अधूरी जानकारी का अनुमान नहीं लगाया जाता—उसे अतिरिक्त जानकारी आवश्यक के रूप में दिखाया जाता है।',
      disclaimerTitle: 'कोई गारंटी नहीं सूचना',
      disclaimerBody: 'JANASATHI AI केवल प्रलेखित पात्रता शर्तों का मूल्यांकन करता है और आधिकारिक पोर्टल से जोड़ता है। मानदंड पूरे होने का अर्थ संभावित पात्रता है, सरकारी स्वीकृति की गारंटी नहीं।',
      inputsHeading: 'नागरिक पात्रता विवरण',
      evaluateBtn: 'पात्रता जाँचें',
      evaluatingBtn: 'आधिकारिक नियम जाँचे जा रहे हैं...',
      summaryEligible: 'संभावित पात्र',
      summaryNeedsInfo: 'अधिक जानकारी आवश्यक',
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
    },
    assistantPage: {
      eyebrow: '04 / सत्यापित AI सहायक',
      title: 'सत्यापित स्रोतों पर आधारित बहुभाषी मार्गदर्शन।',
      subtitle: 'अंग्रेज़ी, तेलुगु या हिंदी में प्रश्न पूछें। FastAPI पहले Supabase से सत्यापित योजना विवरण लाता है और फिर Gemini AI से समझाता है।',
      privacyTitle: 'गोपनीयता एवं सत्यता सुरक्षा',
      privacyGuestBody: 'अतिथि सत्र: लॉगिन आवश्यक नहीं है; आधार, फोन और ईमेल विवरण बाहरी AI API को नहीं भेजे जाते।',
      privacyAuthBody: 'लॉगिन सत्र: आपका नाम, ईमेल और उपयोगकर्ता आईडी केवल Supabase में सुरक्षित रहते हैं—AI प्रदाताओं को नहीं भेजे जाते।',
      shellTitle: 'जनसाथी सत्यापित RAG सहायक',
      starterHeading: 'सुझाए गए प्रश्न',
      inputPlaceholder: 'पात्रता, दस्तावेज़, Fresh बनाम Renewal या आंध्र प्रदेश छात्रवृत्ति के बारे में पूछें...',
      adaptionToggleLabel: 'सरल कार्य-योजना सारांश बनाएँ (Adaption AI)',
      adaptionUnavailableHint: 'सर्वर पर ADAPTION_API_KEY आवश्यक',
      eligibilityToggleLabel: 'मेरा नवीनतम पात्रता परिणाम शामिल करें (बिना व्यक्तिगत पहचान)',
      sourcesHeading: 'सत्यापित आधिकारिक स्रोत',
      actionStepsHeading: 'अगले व्यावहारिक कदम',
      adaptionBriefHeading: 'Adaption AI सरल भाषा सारांश',
      clearChat: 'नयी बातचीत',
      suggestedPrompts: [
        'PM-USP CSSS Fresh कक्षा 12 बोर्ड पर्सेन्टाइल बनाम Renewal शर्तें समझाएँ।',
        'आंध्र प्रदेश Post-Matric RTF और MTF के लिए संपत्ति व कन्वीनर कोटा नियम क्या हैं?',
        'AICTE Saksham और Pragati छात्रवृत्ति के लिए कौन-से दस्तावेज़ अनिवार्य हैं?',
      ],
      welcomeMessage:
        'नमस्ते! आप हिंदी, तेलुगु या अंग्रेज़ी में आंध्र प्रदेश और केंद्रीय छात्रवृत्तियों के बारे में पूछ सकते हैं। मैं केवल सत्यापित Supabase रिकॉर्ड और आधिकारिक पोर्टल लिंक के आधार पर उत्तर देता हूँ।',
    },
    journeyPage: {
      eyebrow: '04 / मेरी यात्रा',
      title: 'आपका चरण-दर-चरण नागरिक रोडमैप।',
      subtitle: 'योजना खोज से आधिकारिक पोर्टल पर आवेदन तक अपनी तैयारी ट्रैक करें।',
      openTool: 'टूल खोलें',
      notStarted: 'शुरू नहीं हुआ',
      inProgress: 'प्रगति पर',
      completed: 'तैयार',
    },
    settingsPage: {
      eyebrow: 'प्राथमिकताएँ एवं सुलभता',
      title: 'भाषा, मोशन और कनेक्शन जांच।',
      subtitle: 'क्षेत्रीय लिपि, एनीमेशन वरीयता और FastAPI / Supabase / AI सेवा की स्थिति जाँचें।',
      languageSectionTitle: 'भाषा एवं एनीमेशन',
      backendSectionTitle: 'बैकएंड एवं डेटाबेस स्थिति',
      aiSectionTitle: 'AI एवं बहुभाषी सेवा स्थिति',
      recheck: 'पुनः जाँचें',
    },
    documentsPage: {
      eyebrow: '03 / दस्तावेज़ विश्लेषण एवं आवेदन तैयारी',
      title: 'आवेदन से पहले दस्तावेज़ों की तैयारी स्पष्ट रूप से परखें।',
      subtitle: '10 MB तक के गैर-संवेदनशील PDF, JPG, JPEG या PNG प्रमाण-पत्र अपलोड करें और Gemini तथा सत्यापित योजना सूची के माध्यम से तैयारी प्रतिशत जानें।',
      privacyTitle: 'गोपनीयता एवं अस्थायी विश्लेषण सुरक्षा',
      privacyBody: 'अपलोड की गई फ़ाइलें डिस्क पर स्थायी रूप से सहेजी नहीं जातीं और Adaption AI को नहीं भेजी जातीं। आधार, PAN या बैंक पासबुक अपलोड न करें—उन्हें नीचे चेकलिस्ट में निजी रूप से चिह्नित करें।',
      consentLabel: 'मैं फ़ाइलों को स्थायी रूप से सहेजे बिना Gemini द्वारा अस्थायी विश्लेषण के लिए स्पष्ट सहमति देता/देती हूँ।',
      consentWarning: 'दस्तावेज़ विश्लेषण चलाने से पहले कृपया ऊपर सहमति बॉक्स पर टिक करें।',
      schemeLabel: 'लक्षित सत्यापित छात्रवृत्ति योजना',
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
  },
}
