// REAL reference data: names, codes, websites and public price levels.
// Everything that moves on screen (trades, orders, volumes, history, news) is SIMULATED.
// Sources: BVMAC official bulletins, BVMAC broker list, BEAC (values as of December 2026).

export const REFERENCE_DATE = '2026-12-14';
export const INDEX_REFERENCE = 1113.72; // BVMAC All Share on the reference date

export const BEAC_RATES = { tiao: 4.5, marginalLending: 5.75, deposit: 0, interbank7d: 6.2 };

// price = FCFA on the reference date, shares = number of shares, dividend = last dividend (FCFA)
export const EQUITIES = [
  { id: 'SEMC', name: 'Société des Eaux Minérales du Cameroun', short: 'SEMC', isin: 'CM0000010009', country: 'Cameroon', sector: 'Beverages', price: 53000, shares: 192473, dividend: 800, weight: 0.6, site: '' },
  { id: 'SAFACAM', name: 'Société Africaine Forestière et Agricole du Cameroun', short: 'SAFACAM', isin: 'CM0000010017', country: 'Cameroon', sector: 'Agro-industry', price: 39000, shares: 1242000, dividend: 2200, weight: 1.3, site: 'safacam.com' },
  { id: 'SOCAPALM', name: 'Société Camerounaise de Palmeraies', short: 'SOCAPALM', isin: 'CM0000010025', country: 'Cameroon', sector: 'Agro-industry', price: 48500, shares: 4575789, dividend: 2325, weight: 2.0, site: 'socapalm.com' },
  { id: 'REG', name: "La Régionale d'Épargne et de Crédit", short: 'LA REGIONALE', isin: 'CM0000010041', country: 'Cameroon', sector: 'Finance', price: 33750, shares: 1012536, dividend: 894, weight: 0.8, site: 'laregionalebank.com' },
  { id: 'BANGE', name: 'Banco Nacional de Guinea Ecuatorial', short: 'BANGE', isin: 'GQ0000010050', country: 'Equatorial Guinea', sector: 'Banking', price: 228085, shares: 558960, dividend: 4830, weight: 0.25, site: 'bangecmr.com' },
  { id: 'SCGRE', name: 'Société Commerciale Gabonaise de Réassurance', short: 'SCG-Ré', isin: 'GA0000010066', country: 'Gabon', sector: 'Insurance', price: 19900, shares: 1500000, dividend: 433, weight: 0.9, site: 'scg-re.com' },
  { id: 'BGFI', name: 'BGFI Holding Corporation', short: 'BGFI HC', isin: 'GA0000010074', country: 'Gabon', sector: 'Banking', price: 86000, shares: 14728385, dividend: 2500, weight: 1.6, site: 'groupebgfibank.com' },
  { id: 'RENAP', name: 'Renaprov Finance SA', short: 'RENAPROV', isin: 'CM0000010082', country: 'Cameroon', sector: 'Microfinance', price: 21500, shares: 58919, dividend: null, weight: 1.0, site: 'renaprov.com', listed: '2026-12-01' },
];

// Bond issuers: [id, name, website]
export const ISSUERS = [
  ['ECMR', 'État du Cameroun', 'minfi.gov.cm'],
  ['EOG', 'État du Gabon', 'economie.gouv.ga'],
  ['EOTD', 'État du Tchad', 'finances.gouv.td'],
  ['BDEAC', 'BDEAC', 'bdeac.org'],
  ['ALIOS', 'Alios Finance', 'alios-finance.com'],
  ['ACEP', 'ACEP Cameroun', 'acep-cameroun.com'],
  ['SNPC', 'Société Nationale des Pétroles du Congo', 'snpc-group.com'],
];

// [code, issuer id, label, ISIN, coupon %, outstanding (million FCFA), maturity]
const BOND_ROWS = [
  ['ECMR6', 'ECMR', 'ECMR 6.25% NET 2022-2029', 'CM0000020305', 6.25, 141000, '2029-05-27'],
  ['ECMR8', 'ECMR', 'ECMR 6.00% NET 2023-2027', 'CM0000020362', 6, 30757, '2027-06-23'],
  ['ECMR9', 'ECMR', 'ECMR 6.75% NET 2023-2029', 'CM0000020370', 6.75, 25053, '2029-06-23'],
  ['ECM10', 'ECMR', 'ECMR 7.25% NET 2023-2031', 'CM0000020388', 7.25, 10922, '2031-06-23'],
  ['EGA07', 'EOG', 'EOG 6.25% NET 2022-2028', 'GA0000020313', 6.25, 105000, '2028-11-01'],
  ['EGA08', 'EOG', 'EOG 6.25% NET 2023-2028', 'GA0000020396', 6.25, 74211, '2028-07-15'],
  ['EGA09', 'EOG', 'EOG 6.00% NET 2024-2027', 'GA0000020487', 6, 109890, '2027-03-29'],
  ['EGA10', 'EOG', 'EOG 6.50% NET 2024-2029', 'GA0000020495', 6.5, 8273, '2029-03-29'],
  ['EGA11', 'EOG', 'EOG 7.50% NET 2024-2031', 'GA0000020503', 7.5, 50945, '2031-03-29'],
  ['EGA12', 'EOG', 'EOG MT 6.60% NET 2024-2027', 'GA0000020511', 6.6, 22849, '2027-07-01'],
  ['EGA13', 'EOG', 'EOG MT 6.75% NET 2024-2028', 'GA0000020529', 6.75, 120, '2028-07-01'],
  ['EGA14', 'EOG', 'EOG MT 7.00% NET 2024-2030', 'GA0000020537', 7, 1691, '2030-07-01'],
  ['EGA15', 'EOG', 'EOG MT 6.60% NET 2024-2027 II', 'GA0000020552', 6.6, 64262, '2027-12-30'],
  ['EGA16', 'EOG', 'EOG MT 6.75% NET 2024-2028 II', 'GA0000020560', 6.75, 346, '2028-12-30'],
  ['EGA17', 'EOG', 'EOG MT 7.00% NET 2024-2030 II', 'GA0000020578', 7, 13460, '2030-12-30'],
  ['EGA18', 'EOG', 'EOG 5.60% NET 2025-2027', 'GA0000020594', 5.6, 63318, '2027-04-05'],
  ['EGA19', 'EOG', 'EOG 6.00% NET 2025-2028', 'GA0000020602', 6, 56593, '2028-04-05'],
  ['EGA20', 'EOG', 'EOG 5.60% NET 2025-2027 II', 'GA0000020636', 5.6, 85216, '2027-10-01'],
  ['EGA21', 'EOG', 'EOG 6.00% NET 2025-2028 II', 'GA0000020644', 6, 21262, '2028-10-01'],
  ['ETD01', 'EOTD', 'EOTD 6.50% NET 2022-2027', 'TD0000020331', 6.5, 50000, '2027-12-30'],
  ['EBD01', 'BDEAC', 'BDEAC 5.45% NET 2020-2027', 'CG0000020220', 5.45, 42717, '2027-12-31'],
  ['EBD02', 'BDEAC', 'BDEAC 5.60% NET 2021-2028', 'CG0000020261', 5.6, 67890, '2028-12-08'],
  ['EBD03', 'BDEAC', 'BDEAC 6.00% NET 2022-2029', 'CG0000020329', 6, 88685, '2029-12-30'],
  ['EBD04', 'BDEAC', 'BDEAC 6.20% NET 2024-2031', 'CG0000020469', 6.2, 23616, '2031-03-22'],
  ['EBD05', 'BDEAC', 'BDEAC 5.95% NET 2024-2029', 'CG0000020436', 5.95, 15487, '2029-03-22'],
  ['EBD06', 'BDEAC', 'BDEAC 4.70% NET 2024-2027', 'CG0000020444', 4.7, 15767, '2027-03-22'],
  ['AFC03', 'ALIOS', 'ALIOS 6.50% BRUT 2023-2028', 'CM0000020412', 6.5, 1737, '2028-08-22'],
  ['AFC05', 'ALIOS', 'ALIOS-05 6.00% BRUT 2025-2028', 'CM0000020610', 6, 2298, '2028-08-07'],
  ['AFC06', 'ALIOS', 'ALIOS-06 7.00% BRUT 2025-2030', 'CM0000020628', 7, 5449, '2030-08-07'],
  ['ACEP1', 'ACEP', 'ACEP 7.00% BRUT 2024-2027', 'CM0000020545', 7, 3000, '2027-12-30'],
  ['SNPC1', 'SNPC', 'SNPC 6.50% NET 2024-2029', 'CG0000020584', 6.5, 25669, '2029-12-31'],
];

export const BONDS = BOND_ROWS.map(([id, issuer, label, isin, coupon, outstanding, maturity]) => ({
  id, issuer, short: id, name: label, isin, coupon, outstanding: outstanding * 1e6, maturity,
  nominal: 10000,
}));

// Approved brokerage firms: [id, name, country, activity weight, website]
const BROKER_ROWS = [
  ['ESS', 'ESS Bourse (Emrald Securities Services)', 'Cameroon', 10, 'essbourse.com'],
  ['SGCS', 'SG Capital Securities Central Africa', 'Cameroon', 9, 'societegenerale.cm'],
  ['ABI', 'Afriland Bourse & Investissement', 'Cameroon', 9, 'afrilandbourse.com'],
  ['BGFIB', 'BGFI Bourse', 'Gabon', 8, 'groupebgfibank.com'],
  ['ASCA', 'Attijari Securities Central Africa', 'Cameroon', 7, ''],
  ['ARCHER', "L'Archer Securities", 'Congo', 7, ''],
  ['EXCA', 'Elite Capital Securities Central Africa', 'Cameroon', 6, 'elitecapitalgroup.com'],
  ['USCA', 'Upline Securities Central Africa', 'Cameroon', 6, ''],
  ['CBCB', 'CBC Bourse', 'Cameroon', 5, 'commercialbank-cm.com'],
  ['FIN', 'Financia Capital', 'Cameroon', 5, ''],
  ['DIGI', 'DigiCapital Bourse', 'Cameroon', 5, ''],
  ['EDC', 'EDC Investment Corporation', 'Cameroon', 4, 'ecobank.com'],
  ['ABS', 'Africa Bright Securities', 'Cameroon', 4, 'africabright.com'],
  ['ACCA', 'AFG Capital Central Africa', 'Cameroon', 4, 'afgbank.cm'],
  ['HIC', 'Horus Investment Capital', 'Cameroon', 3, ''],
  ['BEKO', 'Beko Capital Advisory', 'Cameroon', 3, ''],
  ['CCAB', 'CCA Bourse', 'Cameroon', 3, 'cca-bank.com'],
  ['LCB', 'LCB Capital', 'Congo', 2, ''],
  ['CBT', 'CBT Bourse', 'Chad', 2, ''],
  ['BSV', 'BANGE Sociedad de Valores', 'Equatorial Guinea', 3, 'bangecmr.com'],
  ['FEDHEN', 'Fedhen Capital', 'Cameroon', 2, ''],
  ['CONT', 'Contacturer Capital', 'Cameroon', 1.5, ''],
  ['BEM', 'Building Emerging Markets Securities', 'Cameroon', 1.5, ''],
  ['ALMASI', 'Almasi Capital & Advisory', 'Cameroon', 1.5, ''],
  ['BAMBOO', 'Bamboo Securities', 'Gabon', 1, ''],
  ['BPC', 'BPC Bourse', 'Congo', 1, ''],
  ['MALYA', 'Malya Capital', 'Cameroon', 1, ''],
  ['OMYA', 'Omya Invest', 'Congo', 1, ''],
  ['PURPOSE', 'Purpose Capital', 'Cameroon', 1, ''],
  ['SMART', 'Smart Capital', 'Gabon', 1, ''],
];
export const BROKERS = BROKER_ROWS.map(([id, name, country, weight, site]) => ({ id, name, country, weight, site }));

// The 18 commercial banks of Cameroon: [id, name, short, relative size, website]
const BANK_ROWS = [
  ['AFB', 'Afriland First Bank', 'Afriland', 10, 'afrilandfirstbank.com'],
  ['SGC', 'Société Générale Cameroun', 'SG Cameroun', 9, 'societegenerale.cm'],
  ['BICEC', 'Banque Internationale du Cameroun pour l’Épargne et le Crédit', 'BICEC', 8, 'bicec.com'],
  ['ECO', 'Ecobank Cameroun', 'Ecobank', 7, 'ecobank.com'],
  ['UBA', 'United Bank for Africa Cameroon', 'UBA', 6, 'ubacameroon.com'],
  ['CCA', 'CCA-Bank', 'CCA-Bank', 5, 'cca-bank.com'],
  ['SCB', 'SCB Cameroun', 'SCB', 6, 'scbcameroun.net'],
  ['CBC', 'Commercial Bank of Cameroon', 'CBC', 5, 'commercialbank-cm.com'],
  ['AFG', 'AFG Bank Cameroun (ex Banque Atlantique)', 'AFG Bank', 4, 'afgbank.cm'],
  ['BGFIC', 'BGFIBank Cameroun', 'BGFIBank', 5, 'groupebgfibank.com'],
  ['ABC', 'Access Bank Cameroon', 'Access Bank', 2, 'accessbankplc.com'],
  ['AGB', 'Africa Golden Bank', 'AGB', 1, 'africagoldenbank.com'],
  ['BANGEC', 'BANGE Bank Cameroun', 'BANGE', 2, 'bangecmr.com'],
  ['BCPME', 'Banque Camerounaise des PME', 'BC-PME', 1.5, 'bc-pme.com'],
  ['CITI', 'Citibank Cameroun', 'Citibank', 3, 'citigroup.com'],
  ['NFC', 'National Financial Credit Bank', 'NFC Bank', 2, 'nfcbank.com'],
  ['SCBC', 'Standard Chartered Bank Cameroon', 'StanChart', 3, 'sc.com'],
  ['LRB', 'La Régionale Bank', 'La Régionale', 2, 'laregionalebank.com'],
];
export const BANKS = BANK_ROWS.map(([id, name, short, size, site]) => ({ id, name, short, size, site }));
