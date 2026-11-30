export const aiActMap = [
  {
    article: "Articles 1–3",
    function:
      "Purpose, scope, definitions, and the roles of provider, deployer, and risk.",
  },
  {
    article: "Article 4",
    function: "AI literacy measures for providers and deployers.",
  },
  {
    article: "Article 5",
    function:
      "Prohibited practices, including the 2026 additions in points (ba) and (bb).",
  },
  {
    article: "Article 6 + Annexes I / III",
    function:
      "High-risk classification; Article 6(3) contains a limited Annex III exception.",
  },
  {
    article: "Articles 9–15",
    function:
      "High-risk lifecycle duties: risk management, data governance, documentation, logs, transparency, oversight, and robustness.",
  },
  {
    article: "Articles 16 / 26",
    function: "High-risk provider duties / high-risk deployer duties.",
  },
  {
    article: "Article 27",
    function:
      "Fundamental-rights impact assessment for specified deployers and systems.",
  },
  {
    article: "Article 50",
    function:
      "Disclosure of AI interaction and marking or disclosure for specified synthetic, biometric, and deepfake content.",
  },
  {
    article: "Articles 51–52",
    function: "GPAI models with systemic risk: presumption and designation.",
  },
  {
    article: "Article 53",
    function:
      "Baseline GPAI-model documentation, copyright policy, and training-content summary.",
  },
  {
    article: "Articles 55–56",
    function:
      "Additional systemic-risk model evaluation and mitigation, including codes of practice.",
  },
  {
    article: "Articles 75 / 75a–75d",
    function:
      "AI Office system-level jurisdiction and investigation powers, alongside national authority roles.",
  },
  {
    article: "Articles 85 / 86",
    function:
      "Complaint to an authority / limited explanation right for qualifying individual decisions.",
  },
  {
    article: "Articles 99 / 101",
    function: "Administrative penalties and model-provider sanctions.",
  },
  {
    article: "Articles 111–113",
    function: "Transition rules, application dates, and entry into force.",
  },
];

export const gdprMap = [
  {
    article: "TFEU Article 288",
    function:
      "Regulations are directly applicable; directives generally require national transposition.",
  },
  {
    article: "EU Charter Articles 7–8",
    function:
      "Respect for private and family life / protection of personal data.",
  },
  {
    article: "GDPR Articles 3–4",
    function:
      "Territorial scope and definitions, including personal data, controller, processor, and profiling.",
  },
  {
    article: "GDPR Article 5",
    function: "Processing principles and the accountability obligation.",
  },
  {
    article: "GDPR Articles 6–7",
    function: "Lawful bases and conditions for consent.",
  },
  {
    article: "GDPR Articles 9–10",
    function:
      "Special-category data / personal data relating to criminal convictions and offences.",
  },
  {
    article: "GDPR Articles 12–22",
    function:
      "Transparency and individual rights, including access, rectification, erasure, portability, objection, and automated decisions.",
  },
  {
    article: "GDPR Articles 33–35",
    function:
      "Personal-data breach notification and data-protection impact assessments.",
  },
  {
    article: "GDPR Article 85",
    function:
      "Reconciliation of freedom of expression and information with data protection.",
  },
];

export const applicationDates = [
  { date: "1 August 2024", event: "The original AI Act enters into force." },
  {
    date: "2 February 2025",
    event:
      "Original Article 5 prohibitions and Chapter I measures begin to apply.",
  },
  {
    date: "2 August 2025",
    event:
      "Chapter V GPAI-model rules and specified institutional rules begin to apply.",
  },
  { date: "27 July 2026", event: "The 2026 amendment enters into force." },
  {
    date: "2 August 2026",
    event: "General application, including Article 50 transparency.",
  },
  {
    date: "2 December 2026",
    event:
      "New Article 5(1)(ba)/(bb) prohibitions and transitional marking obligations.",
  },
  {
    date: "2 December 2027",
    event:
      "Annex III standalone high-risk provisions of Chapter III, Sections 1–3.",
  },
  {
    date: "2 August 2028",
    event: "Annex I product-related high-risk provisions of those sections.",
  },
  {
    date: "2030",
    event:
      "Specific grandfathering transitions only; not a universal application date.",
  },
];

export const rapidDistinctions = [
  {
    left: "EU regulation",
    right: "EU directive",
    takeaway:
      "Direct applicability / national transposition generally required.",
  },
  {
    left: "Article 5(1)(a)",
    right: "Article 5(1)(b)",
    takeaway:
      "Manipulative or deceptive technique / exploitation of a protected vulnerability.",
  },
  {
    left: "Article 5(1)(c)",
    right: "Article 5(1)(d)",
    takeaway:
      "Social scoring / crime-risk assessment based solely on profiling or personality traits.",
  },
  {
    left: "Article 5(1)(e)",
    right: "Article 5(1)(h)",
    takeaway:
      "Untargeted facial-image scraping / real-time law-enforcement remote biometric identification.",
  },
  {
    left: "Biometric categorisation",
    right: "Remote biometric identification",
    takeaway: "Assigning a category / determining who a person is.",
  },
  {
    left: "Emotion inference",
    right: "Physical observation",
    takeaway:
      "Inferring emotional state from biometrics / observing a smile or fatigue.",
  },
  {
    left: "Article 13",
    right: "Article 50",
    takeaway:
      "High-risk system information / specified disclosure and marking duties.",
  },
  {
    left: "Article 53",
    right: "Article 55",
    takeaway:
      "Baseline GPAI duties / additional duties for systemic-risk models.",
  },
  {
    left: "Article 85",
    right: "Article 86",
    takeaway:
      "Complaint to an authority / limited explanation for a qualifying decision.",
  },
  {
    left: "Anonymisation",
    right: "Pseudonymisation",
    takeaway:
      "Effectively anonymous data may fall outside GDPR / linkable pseudonymised data generally remain personal data.",
  },
  {
    left: "Data minimisation",
    right: "Storage limitation",
    takeaway: "How much data are necessary / how long data are retained.",
  },
  {
    left: "Outer alignment",
    right: "Inner alignment",
    takeaway:
      "Specified objective differs from intended goal / learned objective differs from intended goal.",
  },
];

export const examChecklist = [
  "Identify Articles 3, 5(a)–(h), the new 5(ba)/(bb), 6(3), 9, 13, 14, 27, 50, 53, 55, 85, and 86 by legal function.",
  "Explain two distinct meanings of transparency and identify the responsible operator.",
  "Recite GDPR Article 5 principles; distinguish minimisation, purpose, accuracy, storage, and accountability.",
  "Apply Article 5 prohibitions by checking technique, person, context, and outcome; test words such as “solely,” “significant harm,” and “unfavourable treatment.”",
  "Distinguish Annex I from Annex III, the limited Article 6(3) exception, and the profiling override.",
  "Recall the December 2026, December 2027, and August 2028 application dates in the amended course timeline.",
  "Distinguish a GPAI model from an AI system, baseline GPAI duties from systemic-risk duties, and the rebuttable 10²⁵ FLOPs presumption.",
  "Keep the AI Act complaint and explanation provisions separate from GDPR Article 22.",
  "Prepare a two-minute argument for non-consensual image editing, social scoring, admissions decisions, and the risk-framework critique.",
];

export const mockExams = {
  A: [
    "Q001",
    "Q010",
    "Q150",
    "Q139",
    "Q034",
    "Q037",
    "Q052",
    "Q059",
    "Q070",
    "Q075",
    "Q092",
    "Q096",
    "Q030",
    "Q103",
    "Q119",
    "Q121",
    "Q127",
    "Q131",
    "Q171",
    "Q143",
  ],
  B: [
    "Q002",
    "Q157",
    "Q160",
    "Q035",
    "Q048",
    "Q055",
    "Q060",
    "Q067",
    "Q076",
    "Q079",
    "Q091",
    "Q097",
    "Q031",
    "Q105",
    "Q116",
    "Q124",
    "Q128",
    "Q136",
    "Q173",
    "Q015",
  ],
};
