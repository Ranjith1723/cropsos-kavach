export type LangCode = 'te' | 'en' | 'hi';

export const LANG_LABELS: Record<LangCode, string> = {
  te: 'తెలుగు',
  en: 'English',
  hi: 'हिन्दी',
};

export const UI_TEXT: Record<
  LangCode,
  {
    brandTag: string;
    heroHeadline: string;
    heroSub: string;
    launchDemo: string;
    voiceGuide: string;
    tabOverview: string;
    tabReport: string;
    tabKavach: string;
    tabRecovery: string;
    tabExperts: string;
    tabExpertPortal: string;
    offlineBanner: string;
    syncNow: string;
  }
> = {
  te: {
    brandTag: 'భారతదేశ పంట అత్యవసర & మేధస్సు నెట్‌వర్క్',
    heroHeadline: 'మీ పంటకు సమస్య ఉందా? మేము సహాయం చేయడానికి సిద్ధంగా ఉన్నాము.',
    heroSub:
      'పంట ఫోటోలు, వాయిస్ లేదా లక్షణాలతో సమస్యను గుర్తించండి, స్థానికంగా నిరూపితమైన చికిత్సలను పొందండి మరియు 72 గంటల PMFBY తుఫాను నష్ట పరిహార పత్రాలను సిద్ధం చేయండి.',
    launchDemo: 'గ్రామ డెమో వర్క్‌స్పేస్ ప్రారంభించండి',
    voiceGuide: 'వాయిస్ గైడ్ వినండి',
    tabOverview: 'అవలోకనం',
    tabReport: 'CropSOS నివేదిక',
    tabKavach: '72గంటల PMFBY',
    tabRecovery: 'రికవరీ కేంద్రం',
    tabExperts: 'KVK నిపుణులు',
    tabExpertPortal: 'నిపుణుల పోర్టల్',
    offlineBanner: 'ఆఫ్‌లైన్ మోడ్ — డ్రాఫ్ట్ నివేదికలు ఇంటర్నెట్ వచ్చినప్పుడు సింక్ అవుతాయి.',
    syncNow: 'ఇప్పుడు సింక్ చేయండి',
  },
  en: {
    brandTag: "India's Crop Emergency & Intelligence Network",
    heroHeadline: "Your Crop Has a Problem. We're Here to Help.",
    heroSub:
      'Report crop emergencies with photos, voice, or symptoms, get locally validated treatment guidance, and prepare 72-hour PMFBY storm-loss documentation.',
    launchDemo: 'Launch Village Demo Workspace',
    voiceGuide: 'Listen (Voice Guide)',
    tabOverview: 'Command Center',
    tabReport: 'CropSOS Report',
    tabKavach: '72h PMFBY',
    tabRecovery: 'Recovery Centre',
    tabExperts: 'KVK Experts',
    tabExpertPortal: 'Expert Portal',
    offlineBanner: 'Offline Mode — Draft reports are saved locally and will sync when online.',
    syncNow: 'Sync Queued Reports',
  },
  hi: {
    brandTag: 'भारत का फसल आपातकालीन एवं बुद्धिमत्ता नेटवर्क',
    heroHeadline: 'आपकी फसल में समस्या है? हम मदद के लिए यहाँ हैं।',
    heroSub:
      'फ़ोटो, आवाज़ या लक्षणों से फसल समस्या दर्ज करें, स्थानीय रूप से प्रमाणित उपचार पाएं और 72 घंटे के PMFBY तूफ़ान-नुकसान दस्तावेज़ तैयार करें।',
    launchDemo: 'ग्राम डेमो वर्कस्पेस खोलें',
    voiceGuide: 'वॉइस गाइड सुनें',
    tabOverview: 'कमांड सेंटर',
    tabReport: 'CropSOS रिपोर्ट',
    tabKavach: '72घंटे PMFBY',
    tabRecovery: 'रिकवरी केंद्र',
    tabExperts: 'KVK विशेषज्ञ',
    tabExpertPortal: 'विशेषज्ञ पोर्टल',
    offlineBanner: 'ऑफ़लाइन मोड — ड्राफ्ट रिपोर्ट सुरक्षित हैं और इंटरनेट आने पर सिंक होंगी।',
    syncNow: 'अभी सिंक करें',
  },
};
