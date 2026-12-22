// Run at build time (needs internet): saves each institution's website icon into app/logos.
// A site is used only if its home page mentions the expected word, to avoid wrong logos.
const fs = require('fs');
const SITES = `semc|semc.cm|SEMC
saf|safacam.com|SAFACAM
socap|socapalm.com|SOCAPALM
reg|laregionale.cm|gionale
siat|siatgabon.com|SIAT
scgre|scg-re.com|SCG
bange|bange.gq|BANGE
bhc|groupebgfibank.com|BGFI
elitecapitalsecurities|elitecapitalsecurities.com|Elite
larchercapital|larchercapital.com|Archer
afrilandbourseinvestissement|afrilandbourse.com|Afriland
digicapital|digicapital.cm|Digi
asca|ascabourse.com|ASCA
cbcbourse|cbcbourse.com|CBC
bgfibourse|bgfibourse.com|BGFI
afrilandfirstbank|afrilandfirstbank.com|Afriland
bicec|bicec.com|BICEC
scbcameroun|scbcameroun.com|SCB
societegeneralecameroun|societegenerale.cm|rale
ubacameroon|ubacameroon.com|UBA
ecobankcameroun|ecobank.com|Ecobank
ccabank|cca-bank.com|CCA
bgfibankcameroun|groupebgfibank.com|BGFI
standardchartered|sc.com|Standard
citibankcameroon|citigroup.com|Citi
nfcbank|nfcbankcm.com|NFC
unionbankofcameroon|unionbankcameroon.com|Union
bcpme|bc-pme.cm|PME
banqueatlantique|banqueatlantique.net|Atlantique
commercialbankcameroun|cbc-bank.com|Commercial
accessbankcameroon|accessbankplc.com|Access
laregionalebank|laregionale.cm|gionale
bangebankcameroun|bange.cm|BANGE`;

const get = url => fetch(url, { signal: AbortSignal.timeout(10000), headers: { 'User-Agent': 'Mozilla/5.0' } });

(async () => {
  const failed = [];
  for (const [key, domain, word] of SITES.split('\n').map(l => l.split('|'))) {
    try {
      const page = await (await get('https://' + domain)).text();
      if (!page.toLowerCase().includes(word.toLowerCase())) throw new Error('name not found');
      const icon = await get(`https://www.google.com/s2/favicons?domain=${domain}&sz=128`);
      if (!icon.ok) throw new Error('no icon');
      fs.writeFileSync(`app/logos/${key}.png`, Buffer.from(await icon.arrayBuffer()));
      console.log('OK     ', key);
    } catch (e) { failed.push(key); console.log('MISSING', key, e.message); }
  }
  console.log(`${failed.length} logos missing (initials will show): ${failed.join(', ')}`);
})();
