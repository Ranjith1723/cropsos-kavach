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
      'ఖాతా లేకుండానే పంట సమస్యను నమోదు చేయండి. స్థానిక నిపుణులను సంప్రదించి పంట పురోగతిని చూడండి.',
    launchDemo: 'గ్రామ డెమో వర్క్‌స్పేస్ ప్రారంభించండి',
    voiceGuide: 'వాయిస్ గైడ్ వినండి',
    tabOverview: 'అవలోకనం',
    tabReport: 'CropSOS నివేదిక',
    tabKavach: 'కిసాన్ కవచ్',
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
      'Report crop emergencies, connect with local experts, and track recovery from the field. No account needed to report.',
    launchDemo: 'Launch Village Demo Workspace',
    voiceGuide: 'Listen (Voice Guide)',
    tabOverview: 'Command Center',
    tabReport: 'CropSOS Report',
    tabKavach: 'KisanKavach',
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
      'बिना खाते के फसल की समस्या दर्ज करें। स्थानीय विशेषज्ञों से जुड़ें और फसल में सुधार देखें।',
    launchDemo: 'ग्राम डेमो वर्कस्पेस खोलें',
    voiceGuide: 'वॉइस गाइड सुनें',
    tabOverview: 'कमांड सेंटर',
    tabReport: 'CropSOS रिपोर्ट',
    tabKavach: 'किसान कवच',
    tabRecovery: 'रिकवरी केंद्र',
    tabExperts: 'KVK विशेषज्ञ',
    tabExpertPortal: 'विशेषज्ञ पोर्टल',
    offlineBanner: 'ऑफ़लाइन मोड — ड्राफ्ट रिपोर्ट सुरक्षित हैं और इंटरनेट आने पर सिंक होंगी।',
    syncNow: 'अभी सिंक करें',
  },
};
