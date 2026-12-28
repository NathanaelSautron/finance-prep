/* finance-prep · gestion/moteur/univers.js
   Les 48 instruments fictifs. Tous les noms sont inventés.
   Actions : beta (marché mondial), value et size (styles), idio (volatilité propre annuelle),
   price (cours de départ, en devise), cap (capitalisation de départ, en milliards d'euros).
   half : demi-écart achat-vente. */

export const CLASSES = { actions: "Actions", obligations: "Obligations", or: "Or", liquidites: "Liquidités" };
export const REGIONS = { EUR: "Zone euro", USD: "Amérique du Nord", GBP: "Royaume-Uni", JPY: "Japon" };
export const SECTORS = {
  technologie: "Technologie", sante: "Santé", finance: "Finance", energie: "Énergie", industrie: "Industrie",
  consommation: "Consommation", "services-publics": "Services publics", materiaux: "Matériaux",
  etat: "États", entreprises: "Entreprises", "haut-rendement": "Haut rendement",
  "fonds-actions": "Fonds actions", "fonds-obligations": "Fonds obligataires", or: "Or physique"
};

const stock = (id, name, sector, ccy, beta, value, size, idio, price, cap, half = 0.0004) =>
  ({ id, name, kind: "stock", cls: "actions", sector, ccy, beta, value, size, idio, price, cap, half });
const bond = (id, name, sector, ccy, coupon, year, spread, half) =>
  ({ id, name, kind: "bond", cls: "obligations", sector, ccy, coupon, maturity: Date.UTC(year, id.charCodeAt(0) % 12, 15), spread, half });
const fund = (id, name, cls, ccy, index, fee, price, half = 0.0003) =>
  ({ id, name, kind: "fund", cls, sector: `fonds-${cls}`, ccy, index, fee, price, half });

export const INSTRUMENTS = [
  stock("NORV", "Norvane Technologies", "technologie", "EUR", 1.3, -0.5, -0.1, 0.23, 84, 95),
  stock("ASHQ", "Ashquill Systems", "technologie", "USD", 1.25, -0.6, -0.4, 0.21, 142, 310),
  stock("KELV", "Kelvidor Semiconductors", "technologie", "USD", 1.45, -0.4, 0.1, 0.27, 63, 160),
  stock("HOSH", "Hoshimiro Denki", "technologie", "JPY", 1.1, -0.1, 0, 0.2, 5200, 80),
  stock("SALV", "Salvérine", "sante", "EUR", 0.7, 0, -0.2, 0.17, 91, 105),
  stock("BRIN", "Brindlecott Therapeutics", "sante", "USD", 0.85, -0.4, 0.4, 0.28, 48, 70, 0.0007),
  stock("MEDO", "Medorrin Health", "sante", "USD", 0.75, 0.1, -0.4, 0.16, 118, 220),
  stock("ALDW", "Aldwyche Pharma", "sante", "GBP", 0.65, 0.2, -0.2, 0.17, 37, 85),
  stock("BQVA", "Banque Valmière", "finance", "EUR", 1.2, 0.7, 0, 0.19, 46, 75),
  stock("ASSU", "Orvelle Assurances", "finance", "EUR", 1, 0.6, -0.1, 0.16, 28, 60),
  stock("HART", "Hartsedge Capital", "finance", "USD", 1.15, 0.5, -0.4, 0.18, 96, 240),
  stock("PENH", "Penhallow Bank", "finance", "GBP", 1.1, 0.8, 0, 0.2, 5.4, 55),
  stock("PETR", "Pétralune Énergies", "energie", "EUR", 0.95, 0.7, -0.2, 0.17, 52, 110),
  stock("CALD", "Caldera Ridge Oil", "energie", "USD", 1.05, 0.7, 0, 0.21, 71, 130),
  stock("TIDE", "Tidemarsh Energy", "energie", "GBP", 0.95, 0.8, -0.2, 0.18, 21, 90),
  stock("EOLI", "Éolande Marine", "energie", "EUR", 1.1, -0.2, 0.8, 0.29, 19, 12, 0.0012),
  stock("FERR", "Ferrandier Industries", "industrie", "EUR", 1.1, 0.1, 0, 0.17, 134, 85),
  stock("AERO", "Aéronel", "industrie", "EUR", 1.2, 0, -0.1, 0.21, 102, 90),
  stock("GRAN", "Granite Fork Machines", "industrie", "USD", 1.1, 0.3, -0.1, 0.18, 158, 120),
  stock("TAKE", "Takemizu Heavy", "industrie", "JPY", 1, 0.6, 0, 0.18, 2900, 45),
  stock("MAIS", "Maison Délorée", "consommation", "EUR", 1.15, -0.4, -0.2, 0.2, 340, 190),
  stock("GRNV", "Grainval Foods", "consommation", "EUR", 0.55, 0.1, -0.1, 0.14, 58, 45),
  stock("WICK", "Wickerby Stores", "consommation", "USD", 0.7, 0, -0.4, 0.15, 87, 260),
  stock("MIDO", "Midoriya Motors", "consommation", "JPY", 1, 0.8, -0.2, 0.19, 2100, 140),
  stock("VOLT", "Voltrive Réseaux", "services-publics", "EUR", 0.5, 0.4, 0, 0.13, 17, 50),
  stock("AQUA", "Aquarive", "services-publics", "EUR", 0.55, 0.3, 0.2, 0.14, 24, 20),
  stock("PINE", "Pinehollow Power", "services-publics", "USD", 0.5, 0.4, 0, 0.14, 66, 70),
  stock("SEVR", "Severnlea Water", "services-publics", "GBP", 0.5, 0.3, 0.3, 0.15, 9.8, 12, 0.0007),
  stock("CIME", "Cimentière du Rhône-Sud", "materiaux", "EUR", 1.1, 0.7, 0.2, 0.18, 61, 35),
  stock("CHIM", "Chimarel", "materiaux", "EUR", 1, 0.2, 0, 0.17, 76, 60),
  stock("COPP", "Copperline Mining", "materiaux", "USD", 1.3, 0.6, 0.2, 0.26, 33, 50),
  stock("ISHI", "Ishikura Steel", "materiaux", "JPY", 1.15, 0.9, 0.3, 0.22, 2400, 20),

  bond("G29", "État euro 2029", "etat", "EUR", 0.02, 2029, 0, 0.0002),
  bond("G32", "État euro 2032", "etat", "EUR", 0.025, 2032, 0, 0.0002),
  bond("G37", "État euro 2037", "etat", "EUR", 0.03, 2037, 0, 0.0003),
  bond("G47", "État euro 2047", "etat", "EUR", 0.0325, 2047, 0, 0.0005),
  bond("G57", "État euro 2057", "etat", "EUR", 0.0325, 2057, 0, 0.0008),
  bond("U34", "État dollar 2034", "etat", "USD", 0.035, 2034, 0, 0.0002),
  bond("E30", "Ferrandier 2030", "entreprises", "EUR", 0.0325, 2030, 0.009, 0.0015),
  bond("E33", "Banque Valmière 2033", "entreprises", "EUR", 0.0375, 2033, 0.013, 0.0015),
  bond("E36", "Pétralune 2036", "entreprises", "EUR", 0.0375, 2036, 0.012, 0.002),
  bond("H31", "Éolande 2031", "haut-rendement", "EUR", 0.0625, 2031, 0.038, 0.004),

  fund("FMON", "Fonds Actions monde", "actions", "EUR", "monde", 0.002, 50),
  fund("FEUR", "Fonds Actions zone euro", "actions", "EUR", "EUR", 0.0015, 40),
  fund("FAME", "Fonds Actions Amérique", "actions", "USD", "USD", 0.001, 60),
  fund("FETA", "Fonds États euro", "obligations", "EUR", "etat", 0.0015, 100),
  fund("FENT", "Fonds Entreprises euro", "obligations", "EUR", "entreprises", 0.002, 100, 0.0006),

  { id: "OR", name: "Or physique", kind: "gold", cls: "or", sector: "or", ccy: "USD", price: 120, half: 0.0008 }
];

/** Région affichée : l'or et le fonds monde n'appartiennent à aucune. */
export const regionOf = i => (i.kind === "gold" || i.index === "monde" ? "Monde" : REGIONS[i.ccy]);

export const BY_ID = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));

/** Poids des obligations dans les indices obligataires (rééquilibrés chaque jour, hors titres échus). */
export const BOND_INDEX = {
  etat: { G29: 0.3, G32: 0.3, G37: 0.25, G47: 0.1, G57: 0.05 },
  entreprises: { E30: 0.35, E33: 0.35, E36: 0.3 }
};
/** L'indice obligataire global : 65 % États, 35 % entreprises. */
export const BOND_MIX = { etat: 0.65, entreprises: 0.35 };
