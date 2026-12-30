/* ============================================================
   finance-prep · frm/config.js
   Section FRM® Part I (programme 2027)
   ============================================================ */

export const FRM_CONFIG = {
  id: "frm",
  // « v2 » : la clé fp_frm_v1 appartient à une ancienne section retirée ; elle n'est ni lue ni effacée.
  storageKey: "fp_frm_v2",
  canonicalUrl: "https://nathanaelsautron.github.io/finance-prep/frm/",
  dataBasePath: "./data",
  // Ajoute un domaine À LA FIN : les scores par domaine sont enregistrés selon cette position.
  // L'ordre d'affichage suit le champ `number` de chaque domaine.
  moduleFiles: ["vrm.json", "fnd.json", "qua.json", "fmp.json"],
  brand: {
    title: "FRM® Part I",
    subtitle: "Programme 2027",
    shortCode: "FRM",
    progressLabel: "Avancement global"
  },
  tabLabels: {
    synthesis: "Synthèses",
    map: "Carte mentale",
    calc: "Calculs pas à pas",
    formulas: "Formules",
    flashcards: "Flashcards",
    qcm: "QCM du domaine"
  },
  searchSuggestions: ["VaR", "Expected Shortfall", "EWMA", "GARCH", "Stress test", "PD, LGD, EAD", "DV01", "KR01", "Convexité", "Arbre binomial", "Delta", "Vega", "Merton", "Risque pays", "RAROC", "CAPM", "Fama-French", "Bâle III", "CDS", "LTCM", "Bayes", "Régression", "ADF", "Bootstrap", "LASSO", "Parité put-call", "Margin call", "Forward", "Contango", "Duration", "CPR", "OAS", "CTD", "SOFR", "Swap"]
};
