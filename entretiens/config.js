/* finance-prep · entretiens/config.js : configuration de l'onglet Entretiens */

export const ENTRETIENS_CONFIG = {
  id: "entretiens",
  storageKey: "fp_entretiens_v1",
  canonicalUrl: "https://nathanaelsautron.github.io/finance-prep/entretiens/",
  // Un fichier par thème ; l'ordre ne compte pas, la progression suit l'identifiant de chaque question.
  questionFiles: ["portefeuille.json", "actions.json", "taux.json", "change.json", "derives.json", "risques.json", "macro.json", "comptabilite.json", "conformite.json", "metier.json"],
  brand: { title: "Entretiens", subtitle: "Finance de marché et gestion", shortCode: "?", progressLabel: "Questions travaillées" },
  searchSuggestions: ["Sharpe", "Tracking error", "Attribution", "Duration", "Stock pitch", "Facteurs", "Options", "VaR", "WACC"]
};
