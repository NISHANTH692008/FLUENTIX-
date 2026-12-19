import type { ExplanationLanguage, GermanLevel } from '../types/curriculum';

export interface ExplanationLanguageOption {
  id: ExplanationLanguage;
  label: string;
  nativeLabel: string;
  shortLabel: string;
  speechLang: string;
  description: string;
}

export const EXPLANATION_LANGUAGE_OPTIONS: ExplanationLanguageOption[] = [
  {
    id: 'tamil',
    label: 'Tamil',
    nativeLabel: 'தமிழ்',
    shortLabel: 'Tamil',
    speechLang: 'ta-IN',
    description: 'Tamil explanations with German audio & meanings',
  },
  {
    id: 'english',
    label: 'English',
    nativeLabel: 'English',
    shortLabel: 'English',
    speechLang: 'en-IN',
    description: 'Clear English explanations with German audio',
  },
  {
    id: 'hindi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    shortLabel: 'Hindi',
    speechLang: 'hi-IN',
    description: 'Hindi teaching guidance with English & Tamil word meanings',
  },
  {
    id: 'telugu',
    label: 'Telugu',
    nativeLabel: 'తెలుగు',
    shortLabel: 'Telugu',
    speechLang: 'te-IN',
    description: 'Telugu teaching guidance with English & Tamil word meanings',
  },
  {
    id: 'malayalam',
    label: 'Malayalam',
    nativeLabel: 'മലയാളം',
    shortLabel: 'Malayalam',
    speechLang: 'ml-IN',
    description: 'Malayalam teaching guidance with English & Tamil word meanings',
  },
  {
    id: 'bilingual',
    label: 'English + Tamil',
    nativeLabel: 'English + தமிழ்',
    shortLabel: 'Bilingual',
    speechLang: 'ta-IN',
    description: 'Side-by-side English and Tamil explanations',
  },
];

export const GERMAN_LEVEL_OPTIONS: Array<{
  id: GermanLevel;
  label: string;
  detail: string;
}> = [
  {
    id: 'Complete Beginner',
    label: 'Complete Beginner',
    detail: 'Starting from Alphabet A, everyday greetings & basic words',
  },
  {
    id: 'Beginner',
    label: 'Beginner',
    detail: 'Know a few words and ready to master letters A–G & tests',
  },
  {
    id: 'Intermediate',
    label: 'Intermediate',
    detail: 'Comfortable with basics and aiming for 90%+ mastery speed',
  },
];

export function isValidExplanationLanguage(value: unknown): value is ExplanationLanguage {
  return (
    value === 'tamil' ||
    value === 'english' ||
    value === 'hindi' ||
    value === 'telugu' ||
    value === 'malayalam' ||
    value === 'bilingual'
  );
}

export function getLanguageDisplayLabel(lang: ExplanationLanguage): string {
  const found = EXPLANATION_LANGUAGE_OPTIONS.find((opt) => opt.id === lang);
  return found ? `${found.label} (${found.nativeLabel})` : 'Tamil (தமிழ்)';
}

export function getShortLanguageLabel(lang: ExplanationLanguage): string {
  const found = EXPLANATION_LANGUAGE_OPTIONS.find((opt) => opt.id === lang);
  return found?.shortLabel ?? 'Tamil';
}

export function getSpeechLangCode(lang: ExplanationLanguage): string {
  const found = EXPLANATION_LANGUAGE_OPTIONS.find((opt) => opt.id === lang);
  return found?.speechLang ?? 'ta-IN';
}

export function getLocalizedGuidance(lang: ExplanationLanguage): {
  studyTip: string;
  mascotCheer: string;
  quizNote: string;
} {
  switch (lang) {
    case 'hindi':
      return {
        studyTip:
          'हिन्दी मार्गदर्शन: पहले जर्मन अक्षर और 10 रोज़मर्रा के शब्द सुनें, फिर वाक्य बोलने का अभ्यास करें और 20 प्रश्नों की परीक्षा में 90% (18/20) अंक प्राप्त करें।',
        mascotCheer: 'शाबाश! हर जर्मन शब्द को साफ़ आवाज़ में सुनकर बोलने का अभ्यास करें।',
        quizNote:
          'इस परीक्षा में केवल इसी अक्षर के 10 सिखाए गए शब्दों और वाक्यों से 20 यादृच्छिक प्रश्न हैं। उत्तीर्ण होने के लिए 18/20 (90%) ज़रूरी हैं।',
      };
    case 'telugu':
      return {
        studyTip:
          'తెలుగు మార్గదర్శకం: ముందుగా జర్మన్ అక్షరం మరియు 10 రోజువారీ పదాలను వినండి, తర్వాత వాక్యాలను చదివి 20 ప్రశ్నల పరీక్షలో 90% (18/20) సాధించండి.',
        mascotCheer: 'శభాష్! ప్రతి జర్మన్ పదాన్ని స్పష్టంగా విని పలకడం సాధన చేయండి.',
        quizNote:
          'ఈ పరీక్షలో ఈ అక్షరంలో నేర్పిన 10 పదాలు మరియు వాక్యాల నుండి మాత్రమే 20 యాదృచ్ఛిక ప్రశ్నలు ఉంటాయి. పాస్ కావడానికి 18/20 (90%) అవసరం.',
      };
    case 'malayalam':
      return {
        studyTip:
          'മലയാളം മാർഗ്ഗനിർദ്ദേശം: ആദ്യം ജർമ്മൻ അക്ഷരവും 10 നിത്യോപയോഗ വാക്കുകളും കേൾക്കുക, തുടർന്ന് വാക്യങ്ങൾ പരിശീലിച്ച് 20 ചോദ്യങ്ങളുടെ പരീക്ഷയിൽ 90% (18/20) നേടുക.',
        mascotCheer: 'മിടുക്കൻ/മിടുക്കി! ഓരോ ജർമ്മൻ വാക്കും ശ്രദ്ധയോടെ കേട്ട് ഉച്ചരിച്ചു പഠിക്കൂ.',
        quizNote:
          'ഈ പരീക്ഷയിൽ ഈ അക്ഷരത്തിൽ പഠിപ്പിച്ച 10 വാക്കുകളിൽ നിന്നും വാക്യങ്ങളിൽ നിന്നും മാത്രം 20 ക്രമരഹിത ചോദ്യങ്ങളാണുള്ളത്. വിജയിക്കാൻ 18/20 (90%) വേണം.',
      };
    case 'tamil':
      return {
        studyTip:
          'தமிழ் வழிகாட்டி: முதலில் ஜெர்மன் எழுத்தையும் 10 அன்றாடச் சொற்களையும் கேளுங்கள்; பின்னர் வாக்கியங்களைப் பயிற்சி செய்து 20 கேள்விகள் கொண்ட தேர்வில் 90% (18/20) மதிப்பெண் பெறுங்கள்.',
        mascotCheer: 'சபாஷ்! ஒவ்வொரு ஜெர்மன் சொல்லையும் தெளிவாகக் கேட்டுப் பேசிப் பழகுங்கள்.',
        quizNote:
          'இந்தத் தேர்வில் இந்தப் பாடத்தில் கற்ற 10 சொற்கள் மற்றும் வாக்கியங்களில் இருந்து மட்டுமே 20 கேள்விகள் கேட்கப்படுகின்றன. தேர்ச்சிக்கு 18/20 (90%) அவசியம்.',
      };
    case 'english':
      return {
        studyTip:
          'Study Guide: Listen to the German letter and its 10 everyday words, practice the example sentences, and score at least 90% (18/20) to unlock the next letter.',
        mascotCheer: 'Great focus! Listen carefully to each German word and repeat it aloud.',
        quizNote:
          'All 20 randomized questions are drawn strictly from the 10 words taught in this lesson. Score 18/20 (90%) or higher to pass.',
      };
    case 'bilingual':
    default:
      return {
        studyTip:
          'Bilingual Guide · இருமொழி வழிகாட்டி: Listen to the letter, master all 10 everyday words & sentences, and score 18/20 (90%+) to unlock the next letter.',
        mascotCheer: 'Super! Listen in clear German and check both English & Tamil meanings.',
        quizNote:
          '20 randomized MCQs strictly from the 10 taught words in this lesson · தேர்ச்சி பெற 18/20 (90%) அவசியம்.',
      };
  }
}
