/* finance-prep · gestion/moteur/univers.js
   Les titres du simulateur. Les actions portent le nom de vraies sociétés, mais leurs cours, leurs résultats
   et leurs événements sont simulés : rien ici ne décrit leur parcours réel ni ne prévoit leur avenir.
   Obligations et fonds sont génériques.
   Actions : beta (marché mondial), value et size (styles), idio (volatilité propre annuelle), choisis à la main ;
   cap (capitalisation, en milliards de dollars, ordre de grandeur de décembre 2026) : poids dans l'indice et tri ;
   listing (place et code de cotation réels). Chaque action part de 100 (10 000 yens) en janvier 2017.
   half : demi-écart achat-vente. */

export const CLASSES = { actions: "Actions", obligations: "Obligations", or: "Or", liquidites: "Liquidités" };
export const REGIONS = { EUR: "Zone euro", USD: "Amérique du Nord", GBP: "Royaume-Uni", JPY: "Japon", AUTRE: "Autres pays" };
export const SECTORS = {
  technologie: "Technologie", communication: "Médias et télécoms", sante: "Santé", finance: "Finance", energie: "Énergie", industrie: "Industrie",
  consommation: "Consommation", "services-publics": "Services publics", materiaux: "Matériaux",
  etat: "États", entreprises: "Entreprises", "haut-rendement": "Haut rendement",
  "fonds-actions": "Fonds actions", "fonds-obligations": "Fonds obligataires", or: "Or physique"
};

const stock = (id, name, sector, ccy, beta, value, size, idio, cap, listing, zone = ccy) =>
  ({ id, name, kind: "stock", cls: "actions", sector, ccy, beta, value, size, idio, price: ccy === "JPY" ? 10000 : 100, cap, listing, zone, half: cap > 150 ? 0.0003 : 0.0005 });
const bond = (id, name, sector, ccy, coupon, year, spread, half) =>
  ({ id, name, kind: "bond", cls: "obligations", sector, ccy, coupon, maturity: Date.UTC(year, id.charCodeAt(0) % 12, 15), spread, half });
const fund = (id, name, cls, ccy, index, fee, price, half = 0.0003) =>
  ({ id, name, kind: "fund", cls, sector: `fonds-${cls}`, ccy, index, fee, price, half });

export const INSTRUMENTS = [
  stock("NVDA", "Nvidia", "technologie", "USD", 1.45, -0.5, -0.3, 0.27, 3400, "Nasdaq : NVDA"),
  stock("AAPL", "Apple", "technologie", "USD", 1.15, -0.3, -0.5, 0.17, 5000, "Nasdaq : AAPL"),
  stock("MSFT", "Microsoft", "technologie", "USD", 1.05, -0.4, -0.5, 0.16, 3450, "Nasdaq : MSFT"),
  stock("ANT", "Anthropic", "technologie", "USD", 1.4, -0.6, -0.1, 0.33, 2100, "Nasdaq : ANT"),
  stock("AVGO", "Broadcom", "technologie", "USD", 1.3, -0.4, -0.3, 0.25, 1900, "Nasdaq : AVGO"),
  stock("MU", "Micron", "technologie", "USD", 1.4, 0, 0, 0.31, 850, "Nasdaq : MU"),
  stock("AMD", "AMD", "technologie", "USD", 1.45, -0.5, 0, 0.3, 780, "Nasdaq : AMD"),
  stock("PLTR", "Palantir", "technologie", "USD", 1.45, -0.7, 0.1, 0.36, 500, "Nasdaq : PLTR"),
  stock("ORCL", "Oracle", "technologie", "USD", 1.1, -0.2, -0.2, 0.24, 370, "NYSE : ORCL"),
  stock("INTC", "Intel", "technologie", "USD", 1.2, 0.3, 0, 0.29, 300, "Nasdaq : INTC"),
  stock("ASML", "ASML", "technologie", "EUR", 1.3, -0.5, -0.3, 0.24, 525, "Euronext Amsterdam : ASML"),
  stock("SAP", "SAP", "technologie", "EUR", 1.1, -0.4, -0.2, 0.19, 236, "Xetra : SAP"),
  stock("IFX", "Infineon", "technologie", "EUR", 1.35, 0, 0.1, 0.24, 68, "Xetra : IFX"),
  stock("TEL", "Tokyo Electron", "technologie", "JPY", 1.3, -0.3, 0, 0.25, 112, "Tokyo : 8035"),
  stock("TSM", "TSMC", "technologie", "USD", 1.25, -0.3, -0.3, 0.22, 1700, "NYSE : TSM", "AUTRE"),
  stock("GOOGL", "Alphabet (Google)", "communication", "USD", 1.1, -0.3, -0.5, 0.18, 3550, "Nasdaq : GOOGL"),
  stock("META", "Meta", "communication", "USD", 1.2, -0.4, -0.4, 0.24, 1870, "Nasdaq : META"),
  stock("NFLX", "Netflix", "communication", "USD", 1.15, -0.5, 0, 0.27, 265, "Nasdaq : NFLX"),
  stock("DIS", "Walt Disney", "communication", "USD", 1.05, 0.2, 0, 0.19, 232, "NYSE : DIS"),
  stock("DTE", "Deutsche Telekom", "communication", "EUR", 0.65, 0.3, -0.2, 0.14, 150, "Xetra : DTE"),
  stock("ORA", "Orange", "communication", "EUR", 0.45, 0.5, 0, 0.13, 49, "Euronext Paris : ORA"),
  stock("SOFT", "SoftBank Group", "communication", "JPY", 1.4, 0, 0.1, 0.3, 153, "Tokyo : 9984"),
  stock("NTDO", "Nintendo", "communication", "JPY", 0.75, -0.3, 0, 0.22, 67, "Tokyo : 7974"),
  stock("AMZN", "Amazon", "consommation", "USD", 1.2, -0.4, -0.5, 0.19, 2950, "Nasdaq : AMZN"),
  stock("TSLA", "Tesla", "consommation", "USD", 1.5, -0.6, -0.1, 0.36, 1530, "Nasdaq : TSLA"),
  stock("WMT", "Walmart", "consommation", "USD", 0.6, 0, -0.4, 0.14, 990, "Nasdaq : WMT"),
  stock("COST", "Costco", "consommation", "USD", 0.75, -0.3, -0.3, 0.15, 468, "Nasdaq : COST"),
  stock("PG", "Procter & Gamble", "consommation", "USD", 0.5, 0.1, -0.3, 0.13, 409, "NYSE : PG"),
  stock("KO", "Coca-Cola", "consommation", "USD", 0.5, 0.2, -0.3, 0.12, 406, "NYSE : KO"),
  stock("MCD", "McDonald's", "consommation", "USD", 0.6, 0, -0.2, 0.14, 203, "NYSE : MCD"),
  stock("OREAL", "L'Oréal", "consommation", "EUR", 0.85, -0.3, -0.2, 0.16, 260, "Euronext Paris : OR"),
  stock("ITX", "Inditex (Zara)", "consommation", "EUR", 0.95, -0.1, -0.1, 0.17, 199, "Madrid : ITX"),
  stock("MC", "LVMH", "consommation", "EUR", 1.15, -0.3, -0.2, 0.2, 197, "Euronext Paris : MC"),
  stock("RMS", "Hermès", "consommation", "EUR", 0.95, -0.6, -0.1, 0.19, 135, "Euronext Paris : RMS"),
  stock("RACE", "Ferrari", "consommation", "EUR", 0.95, -0.5, 0, 0.18, 72, "Euronext Milan : RACE"),
  stock("BN", "Danone", "consommation", "EUR", 0.5, 0.2, -0.1, 0.13, 46, "Euronext Paris : BN"),
  stock("ULVR", "Unilever", "consommation", "GBP", 0.5, 0.2, -0.2, 0.13, 143, "Londres : ULVR"),
  stock("TOYO", "Toyota", "consommation", "JPY", 0.95, 0.6, -0.2, 0.17, 258, "Tokyo : 7203"),
  stock("SONY", "Sony", "consommation", "JPY", 1.1, -0.1, -0.1, 0.2, 152, "Tokyo : 6758"),
  stock("FAST", "Fast Retailing (Uniqlo)", "consommation", "JPY", 0.95, -0.3, 0, 0.21, 143, "Tokyo : 9983"),
  stock("BABA", "Alibaba", "consommation", "USD", 1.1, 0.2, 0, 0.31, 209, "NYSE : BABA", "AUTRE"),
  stock("LLY", "Eli Lilly", "sante", "USD", 0.75, -0.5, -0.3, 0.25, 1230, "NYSE : LLY"),
  stock("JNJ", "Johnson & Johnson", "sante", "USD", 0.55, 0.2, -0.4, 0.13, 621, "NYSE : JNJ"),
  stock("UNH", "UnitedHealth", "sante", "USD", 0.65, 0.2, -0.2, 0.23, 314, "NYSE : UNH"),
  stock("SANOFI", "Sanofi", "sante", "EUR", 0.6, 0.3, -0.2, 0.16, 130, "Euronext Paris : SAN"),
  stock("EL", "EssilorLuxottica", "sante", "EUR", 0.95, -0.3, 0, 0.18, 77, "Euronext Paris : EL"),
  stock("AZN", "AstraZeneca", "sante", "GBP", 0.6, -0.1, -0.3, 0.17, 276, "Londres : AZN"),
  stock("GSK", "GSK", "sante", "GBP", 0.55, 0.4, -0.1, 0.17, 104, "Londres : GSK"),
  stock("NVO", "Novo Nordisk", "sante", "USD", 0.7, -0.2, -0.1, 0.27, 176, "NYSE : NVO", "AUTRE"),
  stock("BRK", "Berkshire Hathaway", "finance", "USD", 0.8, 0.4, -0.5, 0.11, 1255, "NYSE : BRK.B"),
  stock("V", "Visa", "finance", "USD", 0.9, -0.2, -0.4, 0.14, 834, "NYSE : V"),
  stock("JPM", "JPMorgan Chase", "finance", "USD", 1.1, 0.5, -0.4, 0.16, 827, "NYSE : JPM"),
  stock("MA", "Mastercard", "finance", "USD", 0.95, -0.3, -0.3, 0.15, 597, "NYSE : MA"),
  stock("GS", "Goldman Sachs", "finance", "USD", 1.25, 0.5, -0.1, 0.18, 235, "NYSE : GS"),
  stock("BLK", "BlackRock", "finance", "USD", 1.2, 0.1, 0, 0.17, 176, "NYSE : BLK"),
  stock("ALV", "Allianz", "finance", "EUR", 0.9, 0.5, -0.2, 0.14, 193, "Xetra : ALV"),
  stock("SANTANDER", "Banco Santander", "finance", "EUR", 1.25, 0.8, 0, 0.2, 164, "Madrid : SAN"),
  stock("BNP", "BNP Paribas", "finance", "EUR", 1.2, 0.8, 0, 0.19, 113, "Euronext Paris : BNP"),
  stock("AXA", "AXA", "finance", "EUR", 1, 0.6, -0.1, 0.15, 106, "Euronext Paris : CS"),
  stock("HSBA", "HSBC", "finance", "GBP", 0.9, 0.7, -0.2, 0.16, 268, "Londres : HSBA"),
  stock("BARC", "Barclays", "finance", "GBP", 1.25, 0.8, 0.1, 0.22, 71, "Londres : BARC"),
  stock("MUFG", "Mitsubishi UFJ", "finance", "JPY", 1.05, 0.8, -0.1, 0.19, 214, "Tokyo : 8306"),
  stock("XOM", "ExxonMobil", "energie", "USD", 0.8, 0.7, -0.3, 0.17, 655, "NYSE : XOM"),
  stock("CVX", "Chevron", "energie", "USD", 0.85, 0.7, -0.2, 0.17, 411, "NYSE : CVX"),
  stock("TTE", "TotalEnergies", "energie", "EUR", 0.85, 0.7, -0.2, 0.16, 187, "Euronext Paris : TTE"),
  stock("ENR", "Siemens Energy", "energie", "EUR", 1.35, -0.1, 0.3, 0.3, 124, "Xetra : ENR"),
  stock("SHEL", "Shell", "energie", "GBP", 0.8, 0.7, -0.3, 0.16, 275, "Londres : SHEL"),
  stock("BP", "BP", "energie", "GBP", 0.9, 0.8, 0, 0.19, 114, "Londres : BP"),
  stock("SPCX", "SpaceX", "industrie", "USD", 1.35, -0.6, -0.1, 0.33, 2100, "Nasdaq : SPCX"),
  stock("GE", "GE Aerospace", "industrie", "USD", 1.15, -0.2, -0.1, 0.19, 372, "NYSE : GE"),
  stock("CAT", "Caterpillar", "industrie", "USD", 1.15, 0.3, -0.1, 0.19, 268, "NYSE : CAT"),
  stock("SIE", "Siemens", "industrie", "EUR", 1.15, 0.1, -0.2, 0.17, 216, "Xetra : SIE"),
  stock("AIR", "Airbus", "industrie", "EUR", 1.15, 0, -0.1, 0.2, 177, "Euronext Paris : AIR"),
  stock("SU", "Schneider Electric", "industrie", "EUR", 1.15, -0.2, -0.1, 0.17, 148, "Euronext Paris : SU"),
  stock("SAF", "Safran", "industrie", "EUR", 1.1, -0.2, -0.1, 0.18, 146, "Euronext Paris : SAF"),
  stock("DG", "Vinci", "industrie", "EUR", 0.95, 0.4, 0, 0.14, 68, "Euronext Paris : DG"),
  stock("HO", "Thales", "industrie", "EUR", 0.75, 0, 0.1, 0.19, 63, "Euronext Paris : HO"),
  stock("RR", "Rolls-Royce", "industrie", "GBP", 1.2, -0.2, 0.1, 0.25, 150, "Londres : RR."),
  stock("BAE", "BAE Systems", "industrie", "GBP", 0.65, 0.1, 0, 0.18, 76, "Londres : BA."),
  stock("HIT", "Hitachi", "industrie", "JPY", 1.1, 0, -0.1, 0.2, 161, "Tokyo : 6501"),
  stock("MHI", "Mitsubishi Heavy", "industrie", "JPY", 1, 0.3, 0.1, 0.23, 71, "Tokyo : 7011"),
  stock("IBE", "Iberdrola", "services-publics", "EUR", 0.55, 0.2, -0.1, 0.13, 170, "Madrid : IBE"),
  stock("ENEL", "Enel", "services-publics", "EUR", 0.65, 0.4, 0, 0.14, 107, "Euronext Milan : ENEL"),
  stock("ENGI", "Engie", "services-publics", "EUR", 0.6, 0.5, 0, 0.15, 73, "Euronext Paris : ENGI"),
  stock("NEE", "NextEra Energy", "services-publics", "USD", 0.6, 0, -0.1, 0.17, 176, "NYSE : NEE"),
  stock("NG", "National Grid", "services-publics", "GBP", 0.45, 0.4, 0, 0.13, 84, "Londres : NG."),
  stock("LIN", "Linde", "materiaux", "USD", 0.8, -0.1, -0.2, 0.12, 234, "Nasdaq : LIN"),
  stock("AI", "Air Liquide", "materiaux", "EUR", 0.8, -0.1, -0.1, 0.13, 126, "Euronext Paris : AI"),
  stock("RIO", "Rio Tinto", "materiaux", "GBP", 1.1, 0.7, -0.1, 0.21, 137, "Londres : RIO"),
  stock("GLEN", "Glencore", "materiaux", "GBP", 1.3, 0.8, 0.1, 0.25, 74, "Londres : GLEN"),
  stock("SHIN", "Shin-Etsu Chemical", "materiaux", "JPY", 1.15, -0.1, 0, 0.2, 62, "Tokyo : 4063"),
  stock("BAS", "BASF", "materiaux", "EUR", 1.1, 0.6, 0.1, 0.17, 47, "Xetra : BAS"),
  stock("MT", "ArcelorMittal", "materiaux", "EUR", 1.4, 0.9, 0.3, 0.26, 46, "Euronext Amsterdam : MT"),
  stock("SGO", "Saint-Gobain", "materiaux", "EUR", 1.2, 0.4, 0.1, 0.18, 38, "Euronext Paris : SGO"),

  bond("G29", "État euro 2029", "etat", "EUR", 0.02, 2029, 0, 0.0002),
  bond("G32", "État euro 2032", "etat", "EUR", 0.025, 2032, 0, 0.0002),
  bond("G37", "État euro 2037", "etat", "EUR", 0.03, 2037, 0, 0.0003),
  bond("G47", "État euro 2047", "etat", "EUR", 0.0325, 2047, 0, 0.0005),
  bond("G57", "État euro 2057", "etat", "EUR", 0.0325, 2057, 0, 0.0008),
  bond("U34", "État dollar 2034", "etat", "USD", 0.035, 2034, 0, 0.0002),
  bond("E30", "Industrie A 2030", "entreprises", "EUR", 0.0325, 2030, 0.009, 0.0015),
  bond("E33", "Banque A 2033", "entreprises", "EUR", 0.0375, 2033, 0.013, 0.0015),
  bond("E36", "Énergie BBB 2036", "entreprises", "EUR", 0.0375, 2036, 0.012, 0.002),
  bond("H31", "Haut rendement BB 2031", "haut-rendement", "EUR", 0.0625, 2031, 0.038, 0.004),

  fund("FMON", "Fonds Actions monde", "actions", "EUR", "monde", 0.002, 50),
  fund("FEUR", "Fonds Actions zone euro", "actions", "EUR", "EUR", 0.0015, 40),
  fund("FAME", "Fonds Actions Amérique", "actions", "USD", "USD", 0.001, 60),
  fund("FETA", "Fonds États euro", "obligations", "EUR", "etat", 0.0015, 100),
  fund("FENT", "Fonds Entreprises euro", "obligations", "EUR", "entreprises", 0.002, 100, 0.0006),

  { id: "OR", name: "Or physique", kind: "gold", cls: "or", sector: "or", ccy: "USD", price: 120, half: 0.0008 }
];

/** Région affichée : l'or et le fonds monde n'appartiennent à aucune. */
export const regionOf = i => (i.kind === "gold" || i.index === "monde" ? "Monde" : REGIONS[i.zone || i.ccy]);

/** Sociétés entrées en Bourse il y a peu : leur historique est entièrement fictif. */
export const RECENT_LISTING = { ANT: "le 19 novembre 2026", SPCX: "en juin 2026" };

export const BY_ID = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));

/** Poids des obligations dans les indices obligataires (rééquilibrés chaque jour, hors titres échus). */
export const BOND_INDEX = {
  etat: { G29: 0.3, G32: 0.3, G37: 0.25, G47: 0.1, G57: 0.05 },
  entreprises: { E30: 0.35, E33: 0.35, E36: 0.3 }
};
/** L'indice obligataire global : 65 % États, 35 % entreprises. */
export const BOND_MIX = { etat: 0.65, entreprises: 0.35 };
