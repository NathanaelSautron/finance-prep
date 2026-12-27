/* ============================================================
   finance-prep · quant/config.js
   Section Finance quantitative : guide académique en 14 modules
   ============================================================ */

export const QUANT_CONFIG = {
  id: "quant",
  storageKey: "fp_quant_v1",
  canonicalUrl: "https://nathanaelsautron.github.io/finance-prep/quant/",
  dataBasePath: "./data",
  programmeFile: "programme.json",
  brand: {
    title: "Finance quantitative",
    subtitle: "Guide académique · 14 modules",
    shortCode: "QF",
    progressLabel: "Avancement"
  },
  tabLabels: {
    course: "Cours",
    lab: "Labo",
    python: "Python",
    calc: "Calculs pas à pas",
    formulas: "Formules",
    flashcards: "Flashcards",
    qcm: "QCM",
    interview: "Entretien",
    reading: "Pour aller plus loin"
  },
  levelBadge: { "Socle": "fp-badge-success", "Intermédiaire": "fp-badge-primary", "Avancé": "fp-badge-accent" },
  searchSuggestions: ["Pointeur", "Vectorisation", "MCO", "Newey-West", "White", "Variables instrumentales", "Effets fixes", "Biais de variable omise", "Fama-MacBeth"]
};
