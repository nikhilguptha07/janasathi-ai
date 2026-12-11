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
      supporting: 'Intelligence designed for every citizen.',
      scrollIndicator: 'Scroll to Explore',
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
      subtext: 'Begin exploring verified scheme domains or prepare your eligibility checklist—no mandatory registration required.',
      cta: 'Get Started',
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
      supporting: 'ప్రతి పౌరుని కోసం రూపొందించబడిన మేధస్సు.',
      scrollIndicator: 'తెలుసుకోవడానికి స్క్రోల్ చేయండి',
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
      subtext: 'తప్పనిసరి రిజిస్ట్రేషన్ లేకుండానే పథకాలను అన్వేషించండి లేదా మీ అర్హత చెక్‌లిస్ట్ సిద్ధం చేసుకోండి.',
      cta: 'ప్రారంభించండి',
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
      supporting: 'प्रत्येक नागरिक के लिए निर्मित बुद्धिमत्ता।',
      scrollIndicator: 'जानने के लिए स्क्रॉल करें',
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
      subtext: 'बिना अनिवार्य पंजीकरण के सत्यापित योजना श्रेणियों को देखें या अपनी पात्रता तैयारी शुरू करें।',
      cta: 'शुरू करें',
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
  },
}
