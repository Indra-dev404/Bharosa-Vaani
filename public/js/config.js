// Bharosa Vaani - configuration.
// Everything a non-programmer might want to change lives in this one file:
// the languages, the question list, every sentence the app says, the words it
// understands, and the "tell the doctor first" keyword list.
//
// NOTE: the Bengali and Hindi wording was written by the developer and still
// needs a check by a native speaker before real use.

/**
 * THE PRODUCT NAME lives here and nowhere else in the app code. The header,
 * the page title, the welcome screen and the printed slip all read it from
 * this object, and no recorded audio clip says the name, so a rename is a
 * change to these few lines (plus README.md and the static <title> and
 * <noscript> text in index.html).
 */
export const BRAND = {
  name: { en: 'Bharosa Vaani', hi: 'भरोसा वाणी', bn: 'ভরসা বাণী' },
  tagline: {
    en: 'You speak, we write it down.',
    hi: 'आप बोलिए, हम लिखेंगे',
    bn: 'আপনি বলুন, আমরা লিখে নেব',
  },
  taglineLatin: 'Aap boliye, hum likhenge',
  descriptor: {
    en: 'OPD registration by voice',
    hi: 'बोलकर ओपीडी पंजीकरण',
    bn: 'কথা বলে ওপিডি নিবন্ধন',
  },
  prototype: {
    en: 'Prototype, not an official government service',
    hi: 'प्रोटोटाइप, कोई आधिकारिक सरकारी सेवा नहीं',
    bn: 'প্রোটোটাইপ, কোনো সরকারি পরিষেবা নয়',
  },
};

/** Languages the app can ask in. `code` is the Web Speech API language tag. */
export const LANGS = {
  bn: { code: 'bn-IN', name: 'বাংলা', english: 'Bengali' },
  hi: { code: 'hi-IN', name: 'हिंदी', english: 'Hindi' },
  en: { code: 'en-IN', name: 'English', english: 'English' },
};

/** Order in which the three languages are shown and greeted. */
export const LANG_ORDER = ['bn', 'hi', 'en'];

/** Tunable numbers. */
export const LIMITS = {
  // A recognition result below this confidence is treated as "not heard".
  // Some browsers always report 0; 0 is treated as "unknown" and the spoken
  // read-back is then the only safety net.
  minConfidence: 0.45,
  maxFailuresPerField: 3, // third failure -> "to be filled at the counter"
  maxRejectionsPerField: 3, // patient said "no" this many times -> counter
  silenceMs: 8000, // how long to wait for the patient to start speaking
  ageMin: 0,
  ageMax: 120,
  daysMax: 36500,
};

/**
 * THE QUESTION LIST. One entry per line on the slip, asked in this order.
 *   id       - key used in the answers object
 *   type     - 'text' (anything), 'age' (0-120) or 'days' (a length of time)
 *   label    - short name printed on the slip and shown on the review screen
 *   sayLabel - (optional) how the label is SPOKEN, when the printed one has a slash or brackets
 *   ask      - the full question
 *   askSlow  - a shorter, simpler version used after two failed attempts
 *   words    - words that pick this field on the review screen ("change the age")
 */
export const QUESTIONS = [
  {
    id: 'name',
    type: 'text',
    label: { en: 'Name', hi: 'नाम', bn: 'নাম' },
    ask: {
      en: "What is the patient's name?",
      hi: 'मरीज़ का नाम क्या है?',
      bn: 'রোগীর নাম কী?',
    },
    askSlow: {
      en: 'Please say only the name, slowly.',
      hi: 'कृपया सिर्फ़ नाम बोलिए, धीरे-धीरे।',
      bn: 'শুধু নামটা বলুন, ধীরে ধীরে।',
    },
    words: ['name', 'नाम', 'নাম'],
  },
  {
    id: 'age',
    type: 'age',
    label: { en: 'Age', hi: 'उम्र', bn: 'বয়স' },
    ask: {
      en: 'How old is the patient? Say the age in years.',
      hi: 'मरीज़ की उम्र कितनी है? साल में बताइए।',
      bn: 'রোগীর বয়স কত? বছরে বলুন।',
    },
    askSlow: {
      en: 'Please say only the number of years.',
      hi: 'कृपया सिर्फ़ साल की संख्या बोलिए।',
      bn: 'শুধু বছরের সংখ্যাটা বলুন।',
    },
    words: ['age', 'उम्र', 'বয়স'],
  },
  {
    id: 'gender',
    type: 'text',
    label: { en: 'Gender', hi: 'लिंग', bn: 'লিঙ্গ' },
    ask: {
      en: 'Is the patient male, female, or other?',
      hi: 'मरीज़ पुरुष है, महिला है, या अन्य?',
      bn: 'রোগী পুরুষ, মহিলা, না অন্য?',
    },
    askSlow: {
      en: 'Please say: male, female, or other.',
      hi: 'कृपया बोलिए: पुरुष, महिला, या अन्य।',
      bn: 'বলুন: পুরুষ, মহিলা, বা অন্য।',
    },
    words: ['gender', 'लिंग', 'লিঙ্গ'],
  },
  {
    id: 'area',
    type: 'text',
    label: { en: 'Village / area', hi: 'गाँव / इलाका', bn: 'গ্রাম / এলাকা' },
    sayLabel: { en: 'Village or area', hi: 'गाँव या इलाका', bn: 'গ্রাম বা এলাকা' },
    ask: {
      en: "What is the name of the patient's village or area?",
      hi: 'मरीज़ का गाँव या इलाका कौन सा है?',
      bn: 'রোগীর গ্রাম বা এলাকার নাম কী?',
    },
    askSlow: {
      en: 'Please say only the village or area name.',
      hi: 'कृपया सिर्फ़ गाँव या इलाके का नाम बोलिए।',
      bn: 'শুধু গ্রাম বা এলাকার নামটা বলুন।',
    },
    words: ['village', 'area', 'address', 'गाँव', 'इलाका', 'पता', 'গ্রাম', 'এলাকা', 'ঠিকানা'],
  },
  {
    id: 'problem',
    type: 'text',
    label: {
      en: "Main problem (patient's words)",
      hi: 'मुख्य तकलीफ़ (मरीज़ के शब्दों में)',
      bn: 'প্রধান সমস্যা (রোগীর কথায়)',
    },
    sayLabel: { en: 'Main problem', hi: 'मुख्य तकलीफ़', bn: 'প্রধান সমস্যা' },
    ask: {
      en: 'What is the main problem today? Say it in your own words.',
      hi: 'आज मुख्य तकलीफ़ क्या है? अपने शब्दों में बताइए।',
      bn: 'আজ প্রধান সমস্যা কী? নিজের ভাষায় বলুন।',
    },
    askSlow: {
      en: 'Please say the problem in a few words.',
      hi: 'कृपया तकलीफ़ थोड़े शब्दों में बताइए।',
      bn: 'সমস্যাটা অল্প কথায় বলুন।',
    },
    words: ['problem', 'तकलीफ़', 'समस्या', 'परेशानी', 'সমস্যা', 'অসুবিধা'],
  },
  {
    id: 'days',
    type: 'days',
    label: { en: 'Since how long', hi: 'कब से', bn: 'কত দিন ধরে' },
    ask: {
      en: 'For how many days has this problem been there?',
      hi: 'यह तकलीफ़ कितने दिनों से है?',
      bn: 'এই সমস্যা কত দিন ধরে হচ্ছে?',
    },
    askSlow: {
      en: 'Please say only the number of days.',
      hi: 'कृपया सिर्फ़ दिनों की संख्या बोलिए।',
      bn: 'শুধু কত দিন, সেই সংখ্যাটা বলুন।',
    },
    words: ['days', 'day', 'how long', 'दिन', 'কত দিন', 'দিন'],
  },
  {
    id: 'medicines',
    type: 'text',
    label: { en: 'Medicines being taken now', hi: 'अभी चल रही दवाएँ', bn: 'এখন যে ওষুধ চলছে' },
    ask: {
      en: 'Is the patient taking any medicines now? If yes, say their names. If not, say none.',
      hi: 'क्या अभी कोई दवा चल रही है? अगर हाँ, तो दवा का नाम बताइए। अगर नहीं, तो बोलिए: कोई नहीं।',
      bn: 'এখন কি কোনো ওষুধ চলছে? চললে ওষুধের নাম বলুন। না চললে বলুন: নেই।',
    },
    askSlow: {
      en: 'Please say the medicine names, or say none.',
      hi: 'कृपया दवा का नाम बोलिए, या बोलिए: कोई नहीं।',
      bn: 'ওষুধের নাম বলুন, অথবা বলুন: নেই।',
    },
    words: ['medicine', 'medicines', 'दवा', 'दवाई', 'ওষুধ'],
  },
  {
    id: 'allergy',
    type: 'text',
    label: { en: 'Known allergy', hi: 'एलर्जी', bn: 'অ্যালার্জি' },
    ask: {
      en: 'Does the patient have any known allergy? If yes, say to what. If not, say none.',
      hi: 'क्या मरीज़ को किसी चीज़ से एलर्जी है? अगर हाँ, तो बताइए किस चीज़ से। अगर नहीं, तो बोलिए: कोई नहीं।',
      bn: 'রোগীর কি কোনো কিছুতে অ্যালার্জি আছে? থাকলে বলুন কীসে। না থাকলে বলুন: নেই।',
    },
    askSlow: {
      en: 'Please say what the allergy is to, or say none.',
      hi: 'कृपया बताइए किस चीज़ से एलर्जी है, या बोलिए: कोई नहीं।',
      bn: 'কীসে অ্যালার্জি তা বলুন, অথবা বলুন: নেই।',
    },
    words: ['allergy', 'एलर्जी', 'অ্যালার্জি'],
  },
];

/**
 * "TELL THE DOCTOR FIRST" KEYWORD LIST.
 *
 * This is a SIMPLE KEYWORD MATCH for the prototype. It is NOT medical triage.
 * It only checks whether the patient's own main-problem sentence contains one
 * of these phrases, and if so prints the phrase in a box at the top of the
 * slip so the counter can show it to the doctor first. It never names a
 * disease and never decides how urgent anything is.
 * THIS LIST MUST BE REVIEWED AND CORRECTED BY A DOCTOR BEFORE ANY REAL USE.
 */
export const RED_FLAGS = [
  {
    id: 'chest-pain',
    label: { en: 'chest pain', hi: 'छाती में दर्द', bn: 'বুকে ব্যথা' },
    phrases: [
      'chest pain', 'pain in chest', 'pain in my chest', 'pain in the chest',
      'छाती में दर्द', 'सीने में दर्द',
      'বুকে ব্যথা', 'বুকে ব্যাথা', 'বুকে যন্ত্রণা',
    ],
  },
  {
    id: 'breathing',
    label: { en: 'trouble breathing', hi: 'साँस लेने में तकलीफ़', bn: 'শ্বাসকষ্ট' },
    phrases: [
      'trouble breathing', 'difficulty breathing', 'cannot breathe', 'cant breathe',
      'can not breathe', 'breathless', 'shortness of breath', 'short of breath',
      'साँस लेने में', 'साँस नहीं', 'साँस फूल', 'साँस की तकलीफ़',
      'শ্বাসকষ্ট', 'শ্বাস কষ্ট', 'শ্বাস নিতে', 'নিঃশ্বাস নিতে', 'দম বন্ধ',
    ],
  },
  {
    id: 'bleeding',
    label: { en: 'heavy bleeding', hi: 'ज़्यादा खून बहना', bn: 'বেশি রক্তপাত' },
    phrases: [
      'heavy bleeding', 'bleeding a lot', 'lot of blood', 'lots of blood', 'bleeding heavily',
      'बहुत खून', 'ज़्यादा खून', 'खून बह',
      'অনেক রক্ত', 'খুব রক্ত', 'রক্ত পড়ছে', 'রক্তপাত',
    ],
  },
  {
    id: 'fainting',
    label: { en: 'fainting or unconscious', hi: 'बेहोशी', bn: 'অজ্ঞান হওয়া' },
    phrases: [
      'fainted', 'fainting', 'unconscious', 'passed out',
      'बेहोश',
      'অজ্ঞান', 'জ্ঞান হারি',
    ],
  },
  {
    id: 'fits',
    label: { en: 'fits', hi: 'दौरे', bn: 'খিঁচুনি' },
    phrases: [
      'fits', 'seizure', 'seizures', 'convulsion', 'convulsions',
      'दौरा', 'दौरे', 'झटके',
      'খিঁচুনি',
    ],
  },
];

/**
 * Words the app understands as "yes" and "no". All three languages are
 * accepted whatever language was chosen, because people mix them.
 * A "no" word anywhere in the reply wins over a "yes" word ("not right").
 */
export const YES_WORDS = [
  'yes', 'yeah', 'yep', 'yup', 'ya', 'correct', 'right', 'ok', 'okay', 'sure',
  'हाँ', 'हा', 'जी', 'जी हाँ', 'सही', 'ठीक', 'ठीक है', 'बिल्कुल', 'बिलकुल',
  'haan', 'han', 'haa', 'ha', 'ji', 'sahi', 'theek', 'thik',
  'হ্যাঁ', 'হাঁ', 'হ্যা', 'হা', 'জি', 'জী', 'ঠিক', 'ঠিক আছে', 'সঠিক', 'একদম', 'আচ্ছা',
  'hyan', 'hya',
];
export const NO_WORDS = [
  'no', 'nope', 'not', 'wrong', 'incorrect',
  'नहीं', 'नही', 'ना', 'गलत',
  'nahi', 'nahin', 'nai', 'galat',
  'না', 'নাহ', 'ভুল',
  'na', 'bhul',
];

/**
 * Spoken commands that work at any step. The WHOLE reply must be one of these
 * phrases, so a complaint such as "back pain" never triggers "go back".
 */
export const COMMANDS = {
  repeat: [
    'repeat', 'again', 'say again', 'say that again', 'say it again', 'repeat please', 'please repeat',
    'दोबारा', 'दोबारा बोलो', 'दोबारा बोलिए', 'फिर से', 'फिर से बोलो', 'फिर से बोलिए', 'दोहराइए',
    'আবার', 'আবার বলো', 'আবার বলুন', 'আরেকবার', 'আর একবার বলুন',
  ],
  back: [
    'go back', 'previous', 'previous question', 'back please',
    'पीछे', 'पीछे जाओ', 'पीछे जाइए', 'वापस', 'वापस जाओ', 'वापस जाइए', 'पिछला सवाल',
    'পিছনে', 'পিছনে যাও', 'পিছনে যান', 'ফিরে যাও', 'ফিরে যান', 'আগের প্রশ্ন',
  ],
  restart: [
    'start again', 'start over', 'restart', 'begin again',
    'फिर से शुरू', 'फिर से शुरू करो', 'फिर से शुरू कीजिए', 'शुरू से', 'दोबारा शुरू',
    'আবার শুরু', 'আবার শুরু করো', 'আবার শুরু করুন', 'নতুন করে শুরু', 'প্রথম থেকে',
  ],
};

/** Words that name a language on the first screen. */
export const LANGUAGE_WORDS = {
  bn: ['bengali', 'bangla', 'bangali', 'বাংলা', 'बांग्ला', 'बंगाली'],
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'হিন্দি'],
  en: ['english', 'इंग्लिश', 'अंग्रेज़ी', 'ইংরেজি', 'ইংলিশ'],
};

/**
 * Number words for small numbers. Speech recognition usually returns digits,
 * so this only covers what people commonly say: 0-31, the round tens and 100.
 * English is handled separately (it can be composed: "twenty five").
 */
export const NUMBER_WORDS = {
  hi: {
    'शून्य': 0, 'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पाँच': 5, 'छह': 6, 'छः': 6, 'छे': 6,
    'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14,
    'पंद्रह': 15, 'पन्द्रह': 15, 'सोलह': 16, 'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20,
    'इक्कीस': 21, 'बाईस': 22, 'तेईस': 23, 'चौबीस': 24, 'पच्चीस': 25, 'छब्बीस': 26,
    'सत्ताईस': 27, 'अट्ठाईस': 28, 'उनतीस': 29, 'तीस': 30, 'इकतीस': 31,
    'चालीस': 40, 'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100,
  },
  bn: {
    'শূন্য': 0, 'এক': 1, 'দুই': 2, 'দু': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7,
    'আট': 8, 'নয়': 9, 'দশ': 10, 'এগারো': 11, 'বারো': 12, 'তেরো': 13, 'চৌদ্দ': 14,
    'পনেরো': 15, 'ষোলো': 16, 'সতেরো': 17, 'আঠারো': 18, 'উনিশ': 19, 'কুড়ি': 20, 'বিশ': 20,
    'একুশ': 21, 'বাইশ': 22, 'তেইশ': 23, 'চব্বিশ': 24, 'পঁচিশ': 25, 'ছাব্বিশ': 26,
    'সাতাশ': 27, 'আঠাশ': 28, 'ঊনত্রিশ': 29, 'উনত্রিশ': 29, 'ত্রিশ': 30, 'একত্রিশ': 31,
    'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90,
    'একশ': 100, 'একশো': 100,
  },
};

/** Time words used when the patient answers "since how many days". */
export const TIME_WORDS = {
  // these mean "less than a day" (counted as 0 days)
  today: ['today', 'this morning', 'morning', 'just now', 'आज', 'सुबह', 'अभी', 'আজ', 'সকাল', 'এখন'],
  hour: ['hour', 'hours', 'घंटा', 'घंटे', 'घंटों', 'ঘণ্টা', 'ঘন্টা'],
  yesterday: ['yesterday', 'last night', 'कल', 'कल रात', 'গতকাল', 'কাল', 'কাল রাত'],
  week: ['week', 'weeks', 'हफ़्ता', 'हफ़्ते', 'हफ़्तों', 'सप्ताह', 'সপ্তাহ', 'হপ্তা'],
  month: ['month', 'months', 'महीना', 'महीने', 'महीनों', 'মাস'],
  year: ['year', 'years', 'साल', 'सालों', 'বছর'],
};

/**
 * Every sentence the app speaks or shows, in all three languages.
 * {answer}, {list} and {n} are filled in by the code.
 */
export const STRINGS = {
  greeting: {
    en: 'Welcome. Please say or tap your language.',
    hi: 'नमस्ते। कृपया अपनी भाषा बोलिए या चुनिए।',
    bn: 'নমস্কার। আপনার ভাষা বলুন বা বেছে নিন।',
  },
  languageUnclear: {
    en: 'Please tap your language on the screen.',
    hi: 'कृपया स्क्रीन पर अपनी भाषा चुनिए।',
    bn: 'স্ক্রিনে আপনার ভাষা বেছে নিন।',
  },
  intro: {
    en: 'Thank you. I will ask you eight short questions, one at a time. I only write your slip. I do not give any medical advice.',
    hi: 'धन्यवाद। मैं आपसे आठ छोटे सवाल पूछूँगी, एक-एक करके। मैं सिर्फ़ आपकी पर्ची लिखती हूँ। मैं कोई इलाज या दवा नहीं बताती।',
    bn: 'ধন্যবাদ। আমি আপনাকে আটটি ছোট প্রশ্ন করব, একটা একটা করে। আমি শুধু আপনার স্লিপ লিখি। কোনো চিকিৎসা বা ওষুধের পরামর্শ দিই না।',
  },
  heard: {
    en: 'I heard: {answer}. Is that right? Say yes or no.',
    hi: 'मैंने सुना: {answer}। क्या यह सही है? हाँ या नहीं बोलिए।',
    bn: 'আমি শুনেছি: {answer}। এটা কি ঠিক? হ্যাঁ বা না বলুন।',
  },
  unclear: {
    en: 'Sorry, I could not hear you clearly. Please come a little closer and say it again.',
    hi: 'माफ़ कीजिए, मुझे साफ़ सुनाई नहीं दिया। कृपया थोड़ा पास आकर फिर से बोलिए।',
    bn: 'মাফ করবেন, আমি পরিষ্কার শুনতে পাইনি। একটু কাছে এসে আবার বলুন।',
  },
  slowIntro: {
    en: 'No hurry. Let us go slowly.',
    hi: 'कोई जल्दी नहीं। चलिए, धीरे-धीरे करते हैं।',
    bn: 'কোনো তাড়া নেই। চলুন, ধীরে ধীরে করি।',
  },
  toCounter: {
    en: 'No problem. This one will be filled at the counter. Let us go on.',
    hi: 'कोई बात नहीं। यह काउंटर पर भरा जाएगा। आगे चलते हैं।',
    bn: 'কোনো অসুবিধা নেই। এটা কাউন্টারে লেখা হবে। পরের প্রশ্নে যাই।',
  },
  yesOrNo: {
    en: 'Please say yes or no.',
    hi: 'कृपया हाँ या नहीं बोलिए।',
    bn: 'হ্যাঁ বা না বলুন।',
  },
  tryAgain: {
    en: 'All right. Let us try again.',
    hi: 'ठीक है। फिर से कोशिश करते हैं।',
    bn: 'ঠিক আছে। আবার চেষ্টা করি।',
  },
  badAge: {
    en: 'The age should be a number between 0 and 120.',
    hi: 'उम्र 0 से 120 के बीच की संख्या होनी चाहिए।',
    bn: 'বয়স ০ থেকে ১২০-র মধ্যে একটা সংখ্যা হতে হবে।',
  },
  badDays: {
    en: 'Please say a number of days, like 3 days.',
    hi: 'कृपया दिनों की संख्या बोलिए, जैसे 3 दिन।',
    bn: 'কত দিন তা সংখ্যায় বলুন, যেমন ৩ দিন।',
  },
  silenceRepeat: {
    en: 'I did not hear anything. Here is the question again.',
    hi: 'मुझे कुछ सुनाई नहीं दिया। सवाल फिर से सुनिए।',
    bn: 'আমি কিছু শুনতে পাইনি। প্রশ্নটা আবার শুনুন।',
  },
  reviewIntro: {
    en: 'Here is everything I wrote down.',
    hi: 'मैंने यह सब लिखा है।',
    bn: 'আমি এগুলো লিখেছি।',
  },
  reviewAsk: {
    en: 'Is everything right? Say yes, or say what you want to change, like name or age.',
    hi: 'क्या सब सही है? हाँ बोलिए, या बताइए क्या बदलना है, जैसे नाम या उम्र।',
    bn: 'সব কি ঠিক আছে? হ্যাঁ বলুন, অথবা বলুন কোনটা বদলাতে চান, যেমন নাম বা বয়স।',
  },
  reviewWhich: {
    en: 'Which one do you want to change? Say it, like name, age or problem.',
    hi: 'आप क्या बदलना चाहते हैं? बोलिए, जैसे नाम, उम्र या तकलीफ़।',
    bn: 'কোনটা বদলাতে চান? বলুন, যেমন নাম, বয়স বা সমস্যা।',
  },
  slipReady: {
    en: 'Thank you. Your slip is ready. Please show it at the counter.',
    hi: 'धन्यवाद। आपकी पर्ची तैयार है। कृपया इसे काउंटर पर दिखाइए।',
    bn: 'ধন্যবাদ। আপনার স্লিপ তৈরি। এটা কাউন্টারে দেখান।',
  },

  // ---- on-screen only (not spoken) ----
  intakeOnly: {
    en: 'Intake only. This app does not diagnose and never suggests any medicine or treatment.',
    hi: 'सिर्फ़ पर्ची भरने के लिए। यह ऐप बीमारी नहीं बताता और कोई दवा या इलाज नहीं सुझाता।',
    bn: 'শুধু স্লিপ লেখার জন্য। এই অ্যাপ রোগ নির্ণয় করে না, কোনো ওষুধ বা চিকিৎসার পরামর্শ দেয় না।',
  },
  privacy: {
    en: "This app saves nothing and sends nothing. Answers stay in this page's memory until you close it. To turn speech into text, your browser may send the sound to its own speech service.",
    hi: 'यह ऐप कुछ भी सेव नहीं करता और कहीं नहीं भेजता। जवाब सिर्फ़ इस पेज की मेमोरी में रहते हैं, पेज बंद करते ही मिट जाते हैं। आवाज़ को शब्दों में बदलने के लिए आपका ब्राउज़र आवाज़ अपनी सेवा को भेज सकता है।',
    bn: 'এই অ্যাপ কিছু সেভ করে না, কোথাও পাঠায় না। উত্তর শুধু এই পেজের মেমরিতে থাকে, পেজ বন্ধ করলেই মুছে যায়। কথা লেখায় বদলাতে আপনার ব্রাউজার আওয়াজ তার নিজের পরিষেবায় পাঠাতে পারে।',
  },
  counterMark: {
    en: 'To be filled at the counter',
    hi: 'काउंटर पर भरा जाएगा',
    bn: 'কাউন্টারে লেখা হবে',
  },
  unconfirmedMark: {
    en: 'heard but not confirmed, please check at the counter',
    hi: 'सुना गया पर पक्का नहीं हुआ, काउंटर पर जाँच लें',
    bn: 'শোনা গেছে কিন্তু নিশ্চিত হয়নি, কাউন্টারে মিলিয়ে নিন',
  },
  tokenSay: {
    en: 'Your token number is {n}.',
    hi: 'आपका टोकन नंबर {n} है।',
    bn: 'আপনার টোকেন নম্বর {n}।',
  },
  noVoiceAnswer: {
    en: 'This device has no voice for this language, so your answer is shown on the screen but not read aloud.',
    hi: 'इस डिवाइस में इस भाषा की आवाज़ नहीं है, इसलिए आपका जवाब स्क्रीन पर दिखेगा, पर पढ़कर नहीं सुनाया जाएगा।',
    bn: 'এই ডিভাইসে এই ভাষার কণ্ঠ নেই, তাই আপনার উত্তর স্ক্রিনে দেখানো হবে, কিন্তু পড়ে শোনানো হবে না।',
  },
  btnVoice: { en: 'Voice', hi: 'आवाज़', bn: 'কণ্ঠ' },
  voiceTitle: { en: 'Voice settings', hi: 'आवाज़ की सेटिंग', bn: 'কণ্ঠের সেটিং' },
  voiceRecorded: {
    en: 'Questions are spoken with a recorded voice.',
    hi: 'सवाल रिकॉर्ड की हुई आवाज़ में बोले जाते हैं।',
    bn: 'প্রশ্নগুলো রেকর্ড করা কণ্ঠে বলা হয়।',
  },
  voiceDevice: {
    en: 'Voice that reads your answer back',
    hi: 'आपका जवाब पढ़कर सुनाने वाली आवाज़',
    bn: 'আপনার উত্তর পড়ে শোনানোর কণ্ঠ',
  },
  voiceNone: {
    en: 'No voice for this language on this device',
    hi: 'इस डिवाइस में इस भाषा की आवाज़ नहीं है',
    bn: 'এই ডিভাইসে এই ভাষার কণ্ঠ নেই',
  },
  voiceSampleBtn: { en: 'Play a sample', hi: 'नमूना सुनें', bn: 'নমুনা শুনুন' },
  voiceUseClips: { en: 'Use the recorded voice for questions', hi: 'सवालों के लिए रिकॉर्ड की हुई आवाज़', bn: 'প্রশ্নের জন্য রেকর্ড করা কণ্ঠ' },
  slipDone: { en: 'The slip is ready', hi: 'पर्ची तैयार है', bn: 'স্লিপ তৈরি' },
  welcomeLead: {
    en: 'Choose your language to begin',
    hi: 'शुरू करने के लिए अपनी भाषा चुनिए',
    bn: 'শুরু করতে আপনার ভাষা বেছে নিন',
  },
  tapToContinue: { en: 'Tap to continue', hi: 'जारी रखने के लिए दबाएँ', bn: 'চালিয়ে যেতে টিপুন' },
  listening: { en: 'Listening…', hi: 'सुन रहे हैं…', bn: 'শুনছি…' },
  speaking: { en: 'Speaking…', hi: 'बोल रहे हैं…', bn: 'বলছি…' },
  waitingTyped: { en: 'Type the answer and press OK', hi: 'जवाब लिखकर OK दबाएँ', bn: 'উত্তর লিখে OK টিপুন' },
  tapMic: { en: 'Tap the microphone to answer', hi: 'जवाब देने के लिए माइक दबाएँ', bn: 'উত্তর দিতে মাইক টিপুন' },
  youSaid: { en: 'You said', hi: 'आपने कहा', bn: 'আপনি বলেছেন' },
  btnYes: { en: 'Yes', hi: 'हाँ', bn: 'হ্যাঁ' },
  btnNo: { en: 'No', hi: 'नहीं', bn: 'না' },
  btnRepeat: { en: 'Repeat', hi: 'दोबारा सुनें', bn: 'আবার শুনুন' },
  btnBack: { en: 'Go back', hi: 'पीछे', bn: 'পিছনে' },
  btnRestart: { en: 'Start again', hi: 'फिर से शुरू', bn: 'আবার শুরু' },
  btnChange: { en: 'Change', hi: 'बदलें', bn: 'বদলান' },
  btnAllCorrect: { en: 'All correct, make the slip', hi: 'सब सही है, पर्ची बनाएँ', bn: 'সব ঠিক আছে, স্লিপ বানান' },
  btnPrint: { en: 'Print or save the slip', hi: 'पर्ची प्रिंट या सेव करें', bn: 'স্লিপ প্রিন্ট বা সেভ করুন' },
  btnNext: { en: 'Next patient', hi: 'अगला मरीज़', bn: 'পরের রোগী' },
  btnType: { en: 'Type instead', hi: 'लिखकर जवाब दें', bn: 'লিখে উত্তর দিন' },
  btnMic: { en: 'Use the microphone', hi: 'माइक से बोलें', bn: 'মাইকে বলুন' },
  typedPlaceholder: { en: 'Type the answer here', hi: 'जवाब यहाँ लिखें', bn: 'উত্তর এখানে লিখুন' },
  reviewTitle: { en: 'Please check', hi: 'कृपया जाँच लें', bn: 'মিলিয়ে নিন' },
  isThatRight: { en: 'Is that right? Say yes or no.', hi: 'क्या यह सही है? हाँ या नहीं बोलिए।', bn: 'এটা কি ঠিক? হ্যাঁ বা না বলুন।' },
  questionOf: { en: 'Question {n} of {total}', hi: 'सवाल {n} / {total}', bn: 'প্রশ্ন {n} / {total}' },
  tapLanguage: { en: 'Please tap your language.', hi: 'कृपया अपनी भाषा चुनिए।', bn: 'আপনার ভাষা বেছে নিন।' },

  // ---- problems with the microphone or the voice ----
  noRecognition: {
    en: 'This browser cannot listen. You can type the answers instead. Chrome or Edge can listen.',
    hi: 'यह ब्राउज़र सुन नहीं सकता। आप जवाब लिख सकते हैं। Chrome या Edge में सुनना चलता है।',
    bn: 'এই ব্রাউজার শুনতে পারে না। আপনি উত্তর লিখে দিতে পারেন। Chrome বা Edge শুনতে পারে।',
  },
  notSecure: {
    en: 'The microphone only works on https or on localhost. Open the page that way, or type the answers.',
    hi: 'माइक्रोफ़ोन सिर्फ़ https या localhost पर चलता है। पेज वैसे खोलिए, या जवाब लिखिए।',
    bn: 'মাইক্রোফোন শুধু https বা localhost-এ চলে। পেজটা সেভাবে খুলুন, অথবা উত্তর লিখুন।',
  },
  micDenied: {
    en: 'The microphone is blocked. Allow it in the browser, or type the answers.',
    hi: 'माइक्रोफ़ोन बंद है। ब्राउज़र में अनुमति दीजिए, या जवाब लिखिए।',
    bn: 'মাইক্রোফোন বন্ধ আছে। ব্রাউজারে অনুমতি দিন, অথবা উত্তর লিখুন।',
  },
  micMissing: {
    en: 'No microphone was found. You can type the answers.',
    hi: 'कोई माइक्रोफ़ोन नहीं मिला। आप जवाब लिख सकते हैं।',
    bn: 'কোনো মাইক্রোফোন পাওয়া যায়নি। আপনি উত্তর লিখতে পারেন।',
  },
  micNetwork: {
    en: "The browser's speech service could not be reached. Check the internet, or type the answers.",
    hi: 'ब्राउज़र की आवाज़ पहचानने वाली सेवा नहीं मिली। इंटरनेट जाँचिए, या जवाब लिखिए।',
    bn: 'ব্রাউজারের কথা চেনার পরিষেবা পাওয়া যায়নি। ইন্টারনেট দেখুন, অথবা উত্তর লিখুন।',
  },
  micLanguage: {
    en: 'This browser cannot listen in this language. You can type the answers.',
    hi: 'यह ब्राउज़र इस भाषा में सुन नहीं सकता। आप जवाब लिख सकते हैं।',
    bn: 'এই ব্রাউজার এই ভাষায় শুনতে পারে না। আপনি উত্তর লিখতে পারেন।',
  },
  noVoice: {
    en: 'This device has no voice for this language, so the questions are shown as text only.',
    hi: 'इस डिवाइस में इस भाषा की आवाज़ नहीं है, इसलिए सवाल सिर्फ़ लिखे हुए दिखेंगे।',
    bn: 'এই ডিভাইসে এই ভাষার কণ্ঠ নেই, তাই প্রশ্ন শুধু লেখায় দেখানো হবে।',
  },

  // ---- the printed slip ----
  slipTitle: { en: 'Patient intake slip', hi: 'मरीज़ की पर्ची', bn: 'রোগীর স্লিপ' },
  slipToken: { en: 'Token', hi: 'टोकन', bn: 'টোকেন' },
  slipDate: { en: 'Date and time', hi: 'तारीख़ और समय', bn: 'তারিখ ও সময়' },
  slipLanguage: { en: 'Spoken in', hi: 'भाषा', bn: 'ভাষা' },
  clinicUse: { en: 'For clinic use', hi: 'क्लिनिक के लिए', bn: 'ক্লিনিকের জন্য' },
  tellDoctor: { en: 'Tell the doctor first', hi: 'डॉक्टर को पहले बताएँ', bn: 'ডাক্তারকে আগে জানান' },
  flagNote: {
    en: "The patient's own words mention: {list}. This is a simple word match, not a diagnosis.",
    hi: 'मरीज़ के शब्दों में यह आया है: {list}। यह सिर्फ़ शब्दों का मिलान है, बीमारी की पहचान नहीं।',
    bn: 'রোগীর কথায় এসেছে: {list}। এটা শুধু শব্দ মেলানো, রোগ নির্ণয় নয়।',
  },
  slipFooter: {
    en: "Written from the patient's own spoken words. Not checked by a doctor. Not a diagnosis and not a prescription.",
    hi: 'मरीज़ के बोले हुए शब्दों से लिखा गया। डॉक्टर ने नहीं जाँचा। यह न बीमारी की पहचान है, न दवा की पर्ची।',
    bn: 'রোগীর নিজের বলা কথা থেকে লেখা। ডাক্তার যাচাই করেননি। এটা রোগ নির্ণয় বা প্রেসক্রিপশন নয়।',
  },
  demoMark: {
    en: 'DEMO SAMPLE. Not a real patient.',
    hi: 'डेमो नमूना। असली मरीज़ नहीं।',
    bn: 'ডেমো নমুনা। আসল রোগী নয়।',
  },
  demoPatientSays: { en: 'Sample patient says', hi: 'नमूना मरीज़ बोलता है', bn: 'নমুনা রোগী বলছেন' },
};

/**
 * SPEECH-ONLY WORDING. Where the spoken sentence should differ from the one
 * on screen, the spoken version goes here: numbers are written as words so
 * every voice reads them the same way, and a sentence with the patient's
 * answer in the middle is cut into fixed pieces around it. A key that is not
 * listed here is spoken exactly as written in STRINGS.
 * None of these lines says the product name (see BRAND above).
 */
export const SPEECH = {
  heardPrefix: { en: 'I heard,', hi: 'मैंने सुना,', bn: 'আমি শুনেছি,' },
  tokenIs: { en: 'Your token number is', hi: 'आपका टोकन नंबर', bn: 'আপনার টোকেন নম্বর' },
  voiceSample: {
    en: 'Hello. I will ask you a few short questions, one at a time.',
    hi: 'नमस्ते। मैं आपसे कुछ छोटे सवाल पूछूँगी, एक-एक करके।',
    bn: 'নমস্কার। আমি আপনাকে কয়েকটা ছোট প্রশ্ন করব, একটা একটা করে।',
  },
  badAge: {
    en: 'The age should be a number between zero and one hundred and twenty.',
    hi: 'उम्र शून्य से एक सौ बीस के बीच की संख्या होनी चाहिए।',
    bn: 'বয়স শূন্য থেকে একশো কুড়ির মধ্যে একটা সংখ্যা হতে হবে।',
  },
  badDays: {
    en: 'Please say a number of days, like three days.',
    hi: 'कृपया दिनों की संख्या बोलिए, जैसे तीन दिन।',
    bn: 'কত দিন, তা সংখ্যায় বলুন। যেমন, তিন দিন।',
  },
};

/**
 * Every fixed sentence that has a recorded clip in public/audio/<lang>/.
 * Each question (full and short version) and each spoken label has one too.
 */
export const CLIP_KEYS = [
  'greeting', 'languageUnclear', 'intro', 'heardPrefix', 'isThatRight', 'unclear', 'slowIntro',
  'toCounter', 'yesOrNo', 'tryAgain', 'badAge', 'badDays', 'silenceRepeat', 'reviewIntro',
  'reviewAsk', 'reviewWhich', 'slipReady', 'tokenIs', 'counterMark', 'voiceSample',
];

/**
 * The scripted sample conversation behind the "Watch a demo" button.
 * Each line is what the sample patient says, in order. It includes one "no"
 * so the correction step is shown, and a main problem that triggers the
 * "tell the doctor first" box. The names are invented.
 */
export const DEMO_SCRIPTS = {
  en: [
    'Rina Das', 'yes',
    '34', 'yes',
    'female', 'yes',
    'Rampur', 'yes',
    'I have fever and cough, and chest pain when I breathe', 'yes',
    'three days', 'no', 'four days', 'yes',
    'paracetamol', 'yes',
    'none', 'yes',
    'yes',
  ],
  hi: [
    'रीना दास', 'हाँ',
    '34 साल', 'हाँ',
    'महिला', 'हाँ',
    'रामपुर', 'हाँ',
    'बुखार और खाँसी है, और साँस लेते समय छाती में दर्द होता है', 'हाँ',
    'तीन दिन', 'नहीं', 'चार दिन', 'हाँ',
    'पैरासिटामोल', 'हाँ',
    'कोई नहीं', 'हाँ',
    'हाँ',
  ],
  bn: [
    'রিনা দাস', 'হ্যাঁ',
    '৩৪ বছর', 'হ্যাঁ',
    'মহিলা', 'হ্যাঁ',
    'রামপুর', 'হ্যাঁ',
    'জ্বর আর কাশি হচ্ছে, আর শ্বাস নিলে বুকে ব্যথা করে', 'হ্যাঁ',
    'তিন দিন', 'না', 'চার দিন', 'হ্যাঁ',
    'প্যারাসিটামল', 'হ্যাঁ',
    'নেই', 'হ্যাঁ',
    'হ্যাঁ',
  ],
};
