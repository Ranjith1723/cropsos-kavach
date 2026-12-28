import { createContext, useContext } from 'react';
import type { LangCode } from './types';
export const Language = createContext<LangCode>('en');
const catalog = new Map<string, string[]>();
const entries = `
How it works|ఎలా పనిచేస్తుంది|कैसे काम करता है
FAQs|సందేహాలు|आम सवाल
Track Case|కేసు స్థితి|केस देखें
Sign In|ప్రవేశం|लॉग इन
Sign Out|బయటకు|लॉग आउट
Village agricultural intelligence|గ్రామ వ్యవసాయ సమాచారం|ग्राम कृषि जानकारी
Report a Crop Emergency|పంట సమస్య నమోదు చేయండి|फसल की समस्या दर्ज करें
Explore Village Demo|గ్రామ డెమో చూడండి|गाँव का डेमो देखें
Opening...|తెరుస్తున్నాం…|खुल रहा है…
• Demo uses sample data|• డెమోలో నమూనా వివరాలు|• डेमो में नमूना डेटा
Crop diagnosis|పంట పరిశీలన|फसल जाँच
Storm claims|తుఫాను నష్టం|तूफ़ान का नुकसान
Expert Network|నిపుణులు|विशेषज्ञ
KVK guidance|కేవీకే సలహా|केवीके सलाह
Village Intelligence|గ్రామ సమాచారం|ग्राम जानकारी
Outbreak alerts|వ్యాధి హెచ్చరికలు|रोग की चेतावनी
Crop Recovery|పంట కోలుకోవడం|फसल सुधार
Follow-up tracking|తదుపరి పరిశీలన|प्रगति जाँच
Track Submitted Emergency Report|నివేదిక స్థితి చూడండి|रिपोर्ट की स्थिति देखें
Close|మూసివేయి|बंद करें
Case ID (e.g. CSOS-2026-0006)|కేసు సంఖ్య|केस नंबर
Phone Number|ఫోన్ నంబర్|फ़ोन नंबर
Check Status|స్థితి చూడండి|स्थिति देखें
← Back to Homepage|← హోమ్‌కు తిరిగి|← मुख्य पृष्ठ
Live Workspace|ప్రత్యక్ష సేవలు|लाइव सेवाएँ
Live workspace|ప్రత్యక్ష సేవలు|लाइव सेवाएँ
Sign in or register to work with real village records.|నిజమైన నివేదికలకు ప్రవేశించండి లేదా నమోదు చేసుకోండి.|वास्तविक रिपोर्ट के लिए प्रवेश या पंजीकरण करें।
Create Real Account|కొత్త ఖాతా|नया खाता
Create Account|ఖాతా సృష్టించండి|खाता बनाएँ
Full Name|పూర్తి పేరు|पूरा नाम
District|జిల్లా|ज़िला
Village|గ్రామం|गाँव
Gram Sahayak / Volunteer|గ్రామ సహాయకుడు|ग्राम सहायक
Farmer|రైతు|किसान
Expert application|నిపుణుడి దరఖాస్తు|विशेषज्ञ आवेदन
Organisation, state, mandal, qualifications and specialisation|సంస్థ, రాష్ట్రం, మండలం, అర్హతలు, నైపుణ్యం|संस्था, राज्य, मंडल, योग्यता और विशेषज्ञता
Staff access requires independent verification. Only your own records are available until approval.|ఆమోదం వరకు మీ స్వంత నివేదికలు మాత్రమే కనిపిస్తాయి.|सत्यापन तक केवल अपनी रिपोर्ट देख सकते हैं।
Email|ఈమెయిల్|ईमेल
Password|పాస్‌వర్డ్|पासवर्ड
I consent to storing crop reports & photos for diagnosis and anonymised village alerts.|పంట పరిశీలన, పేర్లు లేని గ్రామ హెచ్చరికల కోసం చిత్రాలు, నివేదికలు భద్రపరచడానికి అంగీకరిస్తున్నాను.|जाँच और पहचान रहित ग्राम अलर्ट के लिए रिपोर्ट और फोटो सहेजने की सहमति देता हूँ।
Demo|డెమో|डेमो
Live|ప్రత్యక్షం|लाइव
Demo · Sample data|డెమో · నమూనా వివరాలు|डेमो · नमूना डेटा
Simulated reviews and claims. Use fictional details.|నమూనా సమీక్షలు, క్లెయిమ్‌లు. కల్పిత వివరాలే వాడండి.|समीक्षा और दावे काल्पनिक हैं। नमूना विवरण ही डालें।
Presentation mode|డెమో పర్యటన|प्रस्तुति शुरू करें
End tour|పర్యటన ముగించు|प्रस्तुति रोकें
Reset demo|డెమో పునఃప్రారంభం|डेमो रीसेट करें
Exit demo|డెమో నుండి బయటకు|डेमो से बाहर
Back|వెనుకకు|पीछे
Next|తరువాత|आगे
Finish|ముగించు|समाप्त करें
Continue|కొనసాగించు|आगे बढ़ें
Document damage|నష్టం నమోదు|नुकसान दर्ज करें
Crop reports|పంట నివేదికలు|फसल रिपोर्ट
Awaiting review|సమీక్ష కోసం|समीक्षा बाकी
Recovery pending|తదుపరి పరిశీలన|सुधार जाँच बाकी
Urgent reminders|అత్యవసర గడువులు|ज़रूरी अनुस्मारक
Village signals|గ్రామ సూచనలు|ग्राम संकेत
Field records|పొలం వివరాలు|खेत के रिकॉर्ड
Updated|నవీకరణ|अपडेट
Search reports|నివేదికలు వెతకండి|रिपोर्ट खोजें
All crops|అన్ని పంటలు|सभी फसलें
All villages|అన్ని గ్రామాలు|सभी गाँव
All severities|అన్ని స్థాయిలు|सभी स्तर
All outcomes|అన్ని ఫలితాలు|सभी परिणाम
Verification|ధృవీకరణ|सत्यापन
Consultations|సంప్రదింపులు|परामर्श
Reviewed|సమీక్షించారు|समीक्षित
Pending|పెండింగ్|लंबित
Since|నుండి|से
Clear filters|ఫిల్టర్లు తొలగించు|फ़िल्टर हटाएँ
No matching reports|నివేదికలు లేవు|कोई रिपोर्ट नहीं मिली
View recovery|పురోగతి చూడండి|सुधार देखें
Crop distribution|పంటల పంపిణీ|फसल वितरण
Recorded outcomes|నమోదైన ఫలితాలు|दर्ज परिणाम
days|రోజులు|दिन
Similar reports are signals for review. They do not confirm an outbreak.|ఒకే విధమైన నివేదికలకు సమీక్ష అవసరం. వ్యాధి వ్యాప్తి నిర్ధారణ కాలేదు.|मिलती रिपोर्टों की जाँच ज़रूरी है। ये प्रकोप की पुष्टि नहीं हैं।
No clusters in the available records|సారూప్య నివేదికల సమూహాలు లేవు|कोई समूह नहीं मिला
Treatment outcomes|చికిత్స ఫలితాలు|उपचार के परिणाम
Insufficient sample|తగిన సమాచారం లేదు|अपर्याप्त डेटा
No activity yet|ఇంకా నమోదు కాలేదు|अभी कोई गतिविधि नहीं
Case history|కేసు చరిత్ర|केस का इतिहास
Could not load records|వివరాలు తెరవలేకపోయాం|रिकॉर्ड नहीं मिले
farmer|రైతు|किसान
volunteer|గ్రామ సహాయకుడు|ग्राम सहायक
expert|నిపుణుడు|विशेषज्ञ
admin|నిర్వాహకుడు|प्रशासक
reviewed|సమీక్షించారు|समीक्षित
needs_information|మరింత సమాచారం కావాలి|अधिक जानकारी चाहिए
follow_up|తదుపరి పరిశీలన|अगली जाँच
closed|ముగిసింది|बंद
recovered|కోలుకుంది|ठीक हुई
partial|పాక్షికం|आंशिक
failed|విఫలం|असफल
pending|పెండింగ్|लंबित
critical|అత్యవసరం|गंभीर
high|అధికం|अधिक
moderate|మధ్యస్థం|मध्यम
low|తక్కువ|कम
Guided CropSOS Reporting|పంట సమస్య నమోదు|फसल रिपोर्ट मार्गदर्शिका
Symptom matching is preliminary. Photos are for expert review.|లక్షణాల ఆధారంగా ప్రాథమిక అంచనా. చిత్రాలు నిపుణుల సమీక్ష కోసం.|लक्षणों का मिलान शुरुआती अनुमान है। फोटो विशेषज्ञ समीक्षा के लिए हैं।
Emergency Crop Report (No Account Needed)|అత్యవసర నివేదిక (ఖాతా అవసరం లేదు)|आपात रिपोर्ट (खाता ज़रूरी नहीं)
Report Crop Emergency|పంట సమస్య నమోదు|फसल की समस्या दर्ज करें
1. Farmer & Farm|1. రైతు, పొలం|1. किसान और खेत
2. Crop & Stage|2. పంట, దశ|2. फसल और अवस्था
3. Symptoms & Weather|3. లక్షణాలు, వాతావరణం|3. लक्षण और मौसम
4. Photos & Voice|4. ఫోటోలు, వాయిస్|4. फोटो और आवाज़
5. Area & Spread|5. విస్తీర్ణం, వ్యాప్తి|5. क्षेत्र और फैलाव
6. Review & Analyze|6. పరిశీలన|6. समीक्षा और जाँच
Step|దశ|चरण
of 6|/ 6|/ 6
Farmer Name *|రైతు పేరు *|किसान का नाम *
e.g. Subba Rao|ఉదా. సుబ్బారావు|जैसे सुब्बा राव
10-digit mobile for case tracking|10 అంకెల ఫోన్ నంబర్|10 अंकों का मोबाइल
Land / Soil Type *|నేల రకం *|मिट्टी का प्रकार *
Black Cotton (Regur)|నల్లరేగడి|काली मिट्टी
Alluvial / River Delta|ఒండ్రు మట్టి|जलोढ़ मिट्टी
Red Loamy Soil|ఎర్ర నేల|लाल दोमट मिट्टी
Coastal Saline Land|తీర ఉప్పు నేల|तटीय खारी मिट्टी
Sandy Loam|ఇసుక నేల|बलुई दोमट
District *|జిల్లా *|ज़िला *
Village *|గ్రామం *|गाँव *
Pin-code *|పిన్ కోడ్ *|पिन कोड *
Tap Crop (పంట / फसल)|పంట ఎంచుకోండి|फसल चुनें
Crop Variety (optional)|పంట రకం (ఐచ్ఛికం)|किस्म (वैकल्पिक)
Growth Stage|పెరుగుదల దశ|विकास अवस्था
Seedling|నారు|पौध
Vegetative|పెరుగుదల|वानस्पतिक
Flowering|పూత|फूल
Fruiting / Boll|కాయ దశ|फल अवस्था
Ready to Harvest|కోతకు సిద్ధం|कटाई के लिए तैयार
Paddy|వరి|धान
Cotton|పత్తి|कपास
Tomato|టమాటా|टमाटर
Chilli|మిర్చి|मिर्च
Wheat|గోధుమ|गेहूँ
Potato|బంగాళాదుంప|आलू
Recent Weather Condition|ఇటీవలి వాతావరణం|हाल का मौसम
Observed Symptoms|గమనించిన లక్షణాలు|देखे गए लक्षण
When Did Symptoms Appear?|లక్షణాలు ఎప్పుడు కనిపించాయి?|लक्षण कब दिखे?
Cyclone / Tufan|తుఫాను|चक्रवात
Heavy Rain|భారీ వర్షం|भारी बारिश
Waterlogging|నీరు నిలవడం|जलभराव
Humid / Cloudy|తేమ / మేఘాలు|उमस / बादल
Dry Heatwave|వడగాలులు|लू
Yellowing Leaf Tips|ఆకు చివర్లు పసుపు|पत्तियों के पीले सिरे
Water-Soaked Spots|నీటి మచ్చలు|पानी जैसे धब्बे
Diamond / Spindle Spots|వజ్రాకార మచ్చలు|हीरे जैसे धब्बे
Dark Brown Patches|ముదురు గోధుమ మచ్చలు|गहरे भूरे धब्बे
White Mold Under Leaf|ఆకు కింద తెల్ల బూజు|पत्ती के नीचे सफेद फफूँद
Curled / Twisted Leaves|ముడుచుకున్న ఆకులు|मुड़ी पत्तियाँ
Sudden Wilting / Drooping|అకస్మాత్తుగా వాడటం|अचानक मुरझाना
Fruit / Boll Rotting|కాయ కుళ్ళు|फल सड़ना
Crop Photographs (Up to 4 photos — optional on slow 2G/3G networks)|పంట ఫోటోలు (గరిష్ఠంగా 4, ఐచ్ఛికం)|फसल की फोटो (अधिकतम 4, वैकल्पिक)
Voice or Text Description|మాటల్లో లేదా రాతలో వివరించండి|बोलकर या लिखकर बताएँ
Speak in Telugu/Hindi/English or type what you observe...|మీరు గమనించినది చెప్పండి లేదా రాయండి|जो देखा वह बोलें या लिखें
Affected Area (Acres)|ప్రభావిత విస్తీర్ణం (ఎకరాలు)|प्रभावित क्षेत्र (एकड़)
Symptoms are actively spreading to nearby plants|లక్షణాలు దగ్గరి మొక్కలకు వ్యాపిస్తున్నాయి|लक्षण पास के पौधों में फैल रहे हैं
I consent to CropSOS Kavach storing this report and photographs for diagnosis, KVK expert review, and anonymised village outbreak alerts (personal contact info is never shown publicly).|పంట పరిశీలన, నిపుణుల సమీక్ష, పేర్లు లేని గ్రామ హెచ్చరికల కోసం నివేదిక, చిత్రాలు భద్రపరచడానికి అంగీకరిస్తున్నాను.|जाँच, विशेषज्ञ समीक्षा और पहचान रहित ग्राम अलर्ट के लिए रिपोर्ट और फोटो सहेजने की सहमति देता हूँ।
Run Preliminary Analysis|ప్రాథమిక పరిశీలన|शुरुआती जाँच करें
Re-Run Analysis|మళ్లీ పరిశీలించండి|दोबारा जाँचें
Analyzing...|పరిశీలిస్తున్నాం…|जाँच जारी है…
Submit Report & Get Case ID|నివేదిక పంపి కేసు సంఖ్య పొందండి|रिपोर्ट भेजें और केस नंबर पाएँ
Submitting...|పంపుతున్నాం…|भेज रहे हैं…
Listen Advice|సలహా వినండి|सलाह सुनें
Case Records & Outcome Tracking (|కేసులు, ఫలితాలు (|केस और परिणाम (
Treatment:|చికిత్స:|उपचार:
Outcome:|ఫలితం:|परिणाम:
Escalated|పంపారు|भेजा गया
Escalate to|సంప్రదించండి|भेजें
Voice input unavailable. Please type your observations.|వాయిస్ అందుబాటులో లేదు. వివరాలు రాయండి.|आवाज़ उपलब्ध नहीं। विवरण लिखें।
Storm damage documentation|తుఫాను నష్టం నమోదు|तूफ़ान नुकसान का विवरण
KisanKavach Storm Shield|కిసాన్ కవచ్|किसान कवच
New incident|కొత్త ఘటన|नई घटना
PMFBY operational guidelines ↗|పీఎంఎఫ్‌బీవై మార్గదర్శకాలు ↗|पीएमएफबीवाई दिशानिर्देश ↗
Documentation Helper Only|పత్రాల సహాయం మాత్రమే|केवल दस्तावेज़ सहायता
The 72-hour timer is a planning reminder. Confirm the applicable deadline with your insurer. This tool does not file claims.|72 గంటల గడియారం గుర్తు కోసం మాత్రమే. గడువును బీమా సంస్థతో నిర్ధారించండి. ఈ యాప్ క్లెయిమ్ దాఖలు చేయదు.|72 घंटे का समय केवल अनुस्मारक है। बीमा कंपनी से समय सीमा जाँचें। यह ऐप दावा नहीं भेजता।
Pre-Storm Crop & Land Survival Advisor|తుఫాను ముందు జాగ్రత్తలు|तूफ़ान से पहले सावधानियाँ
Crop|పంట|फसल
Land / Soil Type|నేల రకం|मिट्टी का प्रकार
Weather Threat|వాతావరణ ప్రమాదం|मौसम का खतरा
Heavy Unseasonal Rain|అకాల వర్షం|बेमौसम बारिश
Hailstorm|వడగండ్లు|ओलावृष्टि
Field Waterlogging|పొలంలో నీరు నిలవడం|खेत में जलभराव
Get Survival Steps|జాగ్రత్తలు చూడండి|सावधानियाँ देखें
Listen Instructions|సూచనలు వినండి|निर्देश सुनें
Document damage|నష్టం నమోదు|नुकसान दर्ज करें
Reporting category|నష్టం రకం|नुकसान की श्रेणी
Unconfirmed or other loss|నిర్ధారణ కాని ఇతర నష్టం|अनिश्चित या अन्य नुकसान
Notified localised calamity|ప్రకటిత స్థానిక విపత్తు|अधिसूचित स्थानीय आपदा
Notified post-harvest loss|ప్రకటిత కోత తర్వాత నష్టం|अधिसूचित कटाई के बाद नुकसान
Farmer Name|రైతు పేరు|किसान का नाम
Pin-code|పిన్ కోడ్|पिन कोड
Survey / Khasra No.|సర్వే నంబర్|खसरा नंबर
PMFBY Policy ID (optional)|పాలసీ సంఖ్య (ఐచ్ఛికం)|पॉलिसी नंबर (वैकल्पिक)
Affected Acres|ఎకరాలు|प्रभावित एकड़
Estimated Loss (%)|నష్టం అంచనా (%)|अनुमानित नुकसान (%)
Damage details (e.g. lodging, submerged field)|నష్టం వివరాలు|नुकसान का विवरण
Cancel|రద్దు|रद्द करें
Save incident|ఘటన భద్రపరచు|घटना सहेजें
Demo Record|నమూనా రికార్డు|नमूना रिकॉर्ड
Marked Submitted|నివేదించారు|सूचित किया गया
Reminder elapsed|గడువు దాటింది|समय बीता
left|మిగిలింది|बाकी
Incident Summary|ఘటన సారాంశం|घटना सारांश
Mark as reported externally|బయట నివేదించినట్లు గుర్తించు|बाहर सूचना दर्ज की
PMFBY Localized Calamity Incident Summary|నష్టం సారాంశం|नुकसान सारांश
Download summary|సారాంశం డౌన్‌లోడ్|सारांश डाउनलोड करें
Confirm deadline with insurer|బీమా సంస్థను గడువు అడగండి|बीमा कंपनी से समय पूछें
Confirm the event category with your insurer immediately.|వెంటనే బీమా సంస్థతో నష్టం రకం నిర్ధారించండి.|बीमा कंपनी से तुरंत श्रेणी जाँचें।
72-hour reminder only. Check your crop, policy and state notification.|72 గంటలు గుర్తు కోసం మాత్రమే. పంట, పాలసీ, రాష్ట్ర ప్రకటన చూడండి.|72 घंटे केवल अनुस्मारक है। फसल, पॉलिसी और राज्य अधिसूचना जाँचें।
Crop Recovery Centre (Day 3 / Day 7 / Day 14)|పంట పురోగతి (3, 7, 14 రోజులు)|फसल सुधार (दिन 3, 7, 14)
Track follow-up observations, compare field photos, and record real treatment outcomes|పొలం ఫోటోలు పోల్చి చికిత్స ఫలితాలు నమోదు చేయండి|खेत की फोटो की तुलना करें और उपचार के परिणाम दर्ज करें
Timeline Summary|పురోగతి సారాంశం|प्रगति सारांश
Case:|కేసు:|केस:
Current Outcome:|ప్రస్తుత ఫలితం:|वर्तमान परिणाम:
Before / Follow-Up Photo Comparison|ముందు, తరువాత చిత్రాలు|पहले और बाद की फोटो
No initial photo|మొదటి చిత్రం లేదు|पहली फोटो नहीं है
Day 0 (Reported)|మొదటి రోజు|पहला दिन
No follow-up photo|తదుపరి చిత్రం లేదు|अगली फोटो नहीं है
Latest Follow-Up|తాజా పరిశీలన|ताज़ा जाँच
Log Follow-Up Check|తదుపరి పరిశీలన నమోదు|अगली जाँच दर्ज करें
Day 3 Follow-Up|3వ రోజు|दिन 3
Day 7 Follow-Up|7వ రోజు|दिन 7
Day 14 Follow-Up|14వ రోజు|दिन 14
Visible Improvement|మెరుగైంది|सुधार दिखा
No Change Yet|మార్పు లేదు|बदलाव नहीं
Worsened / Spreading|పెరిగింది|बिगड़ रही है
Fully Recovered|పూర్తిగా కోలుకుంది|पूरी तरह ठीक
Describe new leaf growth, lesion drying, or remaining symptoms...|కొత్త ఆకులు లేదా మిగిలిన లక్షణాలు వివరించండి|नई पत्तियाँ या बचे लक्षण लिखें
Treatment applied|చేసిన చికిత్స|किया गया उपचार
Save Follow-Up|పరిశీలన భద్రపరచు|जाँच सहेजें
Day|రోజు|दिन
Add Photo|చిత్రం జోడించండి|फोटो जोड़ें
Agricultural Expert Review Portal|వ్యవసాయ నిపుణుల సమీక్ష|कृषि विशेषज्ञ समीक्षा
Check evidence, request more information or record a review.|వివరాలు చూసి సమాచారం అడగండి లేదా సమీక్ష రాయండి.|विवरण देखें, जानकारी माँगें या समीक्षा लिखें।
All Districts|అన్ని జిల్లాలు|सभी ज़िले
All Severities|అన్ని స్థాయిలు|सभी स्तर
Expert Verified|నిపుణుల ధృవీకరణ|विशेषज्ञ द्वारा सत्यापित
Needs Review|సమీక్ష అవసరం|समीक्षा चाहिए
Photo|చిత్రం|फोटो
Expert Guidance:|నిపుణుల సలహా:|विशेषज्ञ सलाह:
Confirmed / Corrected Diagnosis|నిర్ధారణ లేదా సవరణ|पुष्टि या सुधार
Verified Agronomic Recommendation & Precautions|సలహా, జాగ్రత్తలు|सलाह और सावधानियाँ
Confirm or correct|నిర్ధారించు లేదా సవరించు|पुष्टि या सुधार
Request more information|మరింత సమాచారం అడుగు|अधिक जानकारी माँगें
Schedule follow-up|తదుపరి పరిశీలన తేదీ|अगली जाँच तय करें
Close case|కేసు ముగించు|केस बंद करें
Save decision|నిర్ణయం భద్రపరచు|निर्णय सहेजें
Review / Correct|సమీక్షించు|समीक्षा करें
KVK & Agricultural Expert Directory|వ్యవసాయ నిపుణుల జాబితా|कृषि विशेषज्ञ सूची
Sample Directory|నమూనా జాబితా|नमूना सूची
Open consultation|సంప్రదించండి|परामर्श खोलें
Simulated specialist|నమూనా నిపుణుడు|नमूना विशेषज्ञ
No verified contacts are listed yet.|ధృవీకరించిన వివరాలు ఇంకా లేవు.|अभी सत्यापित संपर्क नहीं हैं।
Check the sample village dashboard and spot reports needing attention.|గ్రామ నివేదికలు చూసి అత్యవసర సమస్యలు గుర్తించండి.|गाँव की रिपोर्ट देखें और ज़रूरी मामले पहचानें।
Explore the six reporting steps using fictional farmer details only.|నమూనా రైతు వివరాలతో ఆరు దశలు చూడండి.|काल्पनिक जानकारी से छह चरण देखें।
Review a sample case as a simulated specialist.|నిపుణుడిగా నమూనా కేసు సమీక్షించండి.|विशेषज्ञ की तरह नमूना केस जाँचें।
Inspect a sample claim and its evidence checklist. No claim is sent.|నమూనా క్లెయిమ్ చూడండి. ఏదీ పంపబడదు.|नमूना दावा देखें। कुछ भेजा नहीं जाता।
Record a follow-up and compare the reported crop condition.|పంట స్థితి పోల్చి పురోగతి నమోదు చేయండి.|फसल की स्थिति की तुलना करके प्रगति दर्ज करें।
Explore the illustrative expert directory.|నమూనా నిపుణుల జాబితా చూడండి.|नमूना विशेषज्ञ सूची देखें।
Stop audio|ఆడియో ఆపు|आवाज़ रोकें
Audio unavailable|ఆడియో అందుబాటులో లేదు|आवाज़ उपलब्ध नहीं है
Please enter farmer name, village, district, and pin-code.|రైతు పేరు, గ్రామం, జిల్లా, పిన్ కోడ్ ఇవ్వండి.|किसान का नाम, गाँव, ज़िला और पिन कोड भरें।
Please enter a phone number so you can track your emergency case.|కేసు స్థితి చూడటానికి ఫోన్ నంబర్ ఇవ్వండి.|केस की स्थिति के लिए फ़ोन नंबर दें।
Please confirm consent to submit an emergency crop report.|నివేదిక పంపడానికి సమ్మతి ఇవ్వండి.|रिपोर्ट भेजने के लिए सहमति दें।
Add a symptom, a photo or a description.|లక్షణం, చిత్రం లేదా వివరణ జోడించండి.|लक्षण, फोटो या विवरण जोड़ें।
Capture Camera / Upload Photos|చిత్రాలు జోడించండి|फोटो जोड़ें
Upload Before-Storm Photo|తుఫాను ముందరి చిత్రం|तूफ़ान से पहले की फोटो
Capture / Upload Damage Photo|నష్టం చిత్రం|नुकसान की फोटो
Copy Summary|సారాంశం కాపీ|सारांश कॉपी करें
Temporary storage. Use fictional details only.|తాత్కాలిక నిల్వ. నమూనా వివరాలు మాత్రమే వాడండి.|अस्थायी संग्रह। केवल काल्पनिक जानकारी दें।
Cannot read this photo|చిత్రం తెరవలేకపోయాం|फोटो नहीं खुली
Check the light and image size. Try a clearer close-up.|వెలుతురు, చిత్రం పరిమాణం చూడండి. దగ్గరి నుంచి తీయండి.|रोशनी और आकार देखें। पास से साफ़ फोटो लें।
Check with an expert|నిపుణుడితో నిర్ధారించండి|विशेषज्ञ से पुष्टि करें
Check your connection and retry|కనెక్షన్ చూసి మళ్లీ ప్రయత్నించండి|कनेक्शन जाँचकर फिर कोशिश करें
Do I need an account?|ఖాతా అవసరమా?|क्या खाता ज़रूरी है?
No. Save the case ID and use your phone number to check a guest report.|లేదు. కేసు సంఖ్యను భద్రపరచి ఫోన్ నంబరుతో స్థితి చూడండి.|नहीं। केस नंबर सहेजें और फ़ोन नंबर से स्थिति देखें।
Who can see demo records?|డెమో వివరాలు ఎవరు చూడగలరు?|डेमो रिकॉर्ड कौन देख सकता है?
Your demo uses a temporary database separate from live reports. Reset clears your sample session.|మీ డెమో వివరాలు వేరుగా తాత్కాలికంగా నిల్వ ఉంటాయి. రీసెట్ చేస్తే అవి తొలగుతాయి.|आपका डेमो अलग अस्थायी डेटाबेस में रहता है। रीसेट से नमूना सत्र मिटता है।
Why is the sample too small?|తగిన సమాచారం ఎందుకు లేదు?|नमूना छोटा क्यों है?
A rate is shown only after five recorded outcomes. Reported results cannot guarantee treatment success.|ఐదు ఫలితాల తరువాతే శాతం చూపిస్తాం. చికిత్స విజయానికి హామీ లేదు.|पाँच परिणामों के बाद ही दर दिखती है। उपचार की सफलता तय नहीं है।
Does this app submit insurance claims?|ఈ యాప్ బీమా క్లెయిమ్ పంపుతుందా?|क्या ऐप बीमा दावा भेजता है?
No. Contact your insurer directly. This tool only organises documentation.|లేదు. బీమా సంస్థను నేరుగా సంప్రదించండి. ఇది పత్రాల సహాయం మాత్రమే.|नहीं। बीमा कंपनी से सीधे संपर्क करें। यह केवल दस्तावेज़ तैयार करता है।
Add photos, symptoms and voice notes. Ask a specialist to check possible causes.|చిత్రాలు, లక్షణాలు, వాయిస్ జోడించి నిపుణుని సలహా పొందండి.|फोटो, लक्षण और आवाज़ जोड़ें और विशेषज्ञ से जाँच कराएँ।
Collect photos and export a damage summary for your insurer.|చిత్రాలు సేకరించి నష్టం సారాంశాన్ని డౌన్‌లోడ్ చేయండి.|फोटो जोड़ें और बीमा के लिए नुकसान का सारांश डाउनलोड करें।
Find an available specialist and track their response.|నిపుణుడిని సంప్రదించి సమాధానం చూడండి.|उपलब्ध विशेषज्ञ का जवाब देखें।
Compare progress on days 3, 7 and 14.|3, 7, 14 రోజుల్లో పురోగతి పోల్చండి.|दिन 3, 7 और 14 की प्रगति की तुलना करें।
The plant illustrates recorded observations only.|మొక్క చిత్రం నమోదైన పరిశీలనలకు సూచన మాత్రమే.|पौधा केवल दर्ज प्रगति को दर्शाता है।
Confirm the reporting window|గడువు నిర్ధారించండి|समय सीमा जाँचें
Keep before and after photos|ముందు, తరువాత చిత్రాలు ఉంచండి|पहले और बाद की फोटो रखें
Check survey and policy numbers|సర్వే, పాలసీ సంఖ్యలు చూడండి|खसरा और पॉलिसी नंबर जाँचें
Report directly to the insurer|బీమా సంస్థకు నేరుగా తెలియజేయండి|बीमा कंपनी को सीधे सूचित करें
Check local warnings and stay away from flooded fields.|స్థానిక హెచ్చరికలు చూసి మునిగిన పొలాలకు దూరంగా ఉండండి.|स्थानीय चेतावनी देखें और बाढ़ वाले खेतों से दूर रहें।
Preliminary assessment|ప్రాథమిక అంచనా|प्रारंभिक अनुमान
Ask a specialist to confirm the cause before treatment.|చికిత్సకు ముందు నిపుణుడితో కారణం నిర్ధారించండి.|उपचार से पहले विशेषज्ञ से कारण की पुष्टि कराएँ।
Photos are reviewed by people. No image diagnosis is performed.|చిత్రాలు నిపుణుల కోసం. చిత్రంతో స్వయంచాలక నిర్ధారణ జరగదు.|फोटो विशेषज्ञ देखते हैं। फोटो से स्वचालित निदान नहीं होता।
Check dosage, protective equipment and harvest interval on the approved product label with a local specialist.|మోతాదు, రక్షణ పరికరాలు, కోతకు ముందు విరామం గురించి ఉత్పత్తి లేబుల్‌ను నిపుణుడితో తనిఖీ చేయండి.|विशेषज्ञ के साथ लेबल पर मात्रा, सुरक्षा उपकरण और कटाई का अंतराल जाँचें।
Reference|ఆధారం|संदर्भ
Severity|తీవ్రత|गंभीरता
Symptom match|లక్షణాల పోలిక|लक्षण मिलान
Other possibilities|ఇతర అవకాశాలు|अन्य संभावनाएँ
Spreading|వ్యాపిస్తోంది|फैल रहा है
Contained|నియంత్రణలో|सीमित
Illustrative map · Sample villages only|నమూనా పటం · నమూనా గ్రామాలు మాత్రమే|उदाहरण मानचित्र · केवल नमूना गाँव
`;
export function words(lang: LangCode) {
  return (text: string) =>
    (catalog.get(text) ?? catalog.get(text.toLowerCase()))?.[lang === 'te' ? 1 : lang === 'hi' ? 2 : 0] ||
    text;
}
export function useWords() {
  return words(useContext(Language));
}
for (const line of entries.trim().split('\n')) {
  const parts = line.trim().split('|');
  catalog.set(parts[0], parts);
}
