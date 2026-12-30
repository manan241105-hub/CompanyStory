import { toRupees, parseDate, yearStart, yearLabel, margin, growth, money, number, displayDate } from './format.js';
export { makeStory } from './storyGenerator.js';

export const CHANGE_THRESHOLD = 10;
const canonical = value => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') return Object.fromEntries(Object.keys(value).sort().map(k => [k, canonical(value[k])]));
  return value;
};
function fingerprint(record) {
  return JSON.stringify(canonical({ ...record, filed: parseDate(record.filed) || record.filed }));
}
export function sortRecords(a, b) {
  return (a.date || '9999').localeCompare(b.date || '9999') || a.index - b.index;
}
export function category(form) {
  if (form === 'Accounts') return 'Financial';
  if (form === 'Annual return') return 'Annual Returns';
  if (form === 'Incorporation' || form === 'Director joined' || form === 'Director left') return 'Management';
  if (['Share allotment', 'Loan registered', 'Loan repaid'].includes(form)) return 'Funding and Loans';
  return 'Other';
}
export function explain(record) {
  const r = record.raw || record;
  const amount = key => money(toRupees(r[key], r.unit || null));
  switch (r.form) {
    case 'Incorporation': return 'The company was incorporated with ' + money(r.capital_inr) + ' in initial capital. Founding directors: ' + (Array.isArray(r.directors) ? r.directors.join(' and ') : 'unavailable') + '.';
    case 'Accounts': return 'Reported revenue of ' + amount('revenue') + ' and ' + (r.profit < 0 ? 'a loss of ' + money(toRupees(Math.abs(r.profit), r.unit || null)) : 'profit of ' + amount('profit')) + ' for FY ' + (r.financial_year || 'unavailable') + '.';
    case 'Annual return': return 'Reported ' + number(r.shareholders, 0) + ' shareholders for FY ' + (r.financial_year || 'unavailable') + '.';
    case 'Share allotment': return 'The company raised ' + money(r.raised_inr) + ' by issuing ' + number(r.shares, 0) + ' shares.';
    case 'Director joined': return (r.name || 'A director') + ' joined the board.';
    case 'Director left': return (r.name || 'A director') + ' left the board.';
    case 'Loan registered': return 'A loan of ' + money(r.amount_inr) + ' with ' + (r.lender || 'an unspecified lender') + ' was registered.';
    case 'Loan repaid': return 'A repayment of ' + money(r.amount_inr) + ' to ' + (r.lender || 'an unspecified lender') + ' was reported.';
    default: return 'A ' + (r.form || 'filing') + ' record was supplied.';
  }
}

export function processFilings(data) {
  if (!data || !Array.isArray(data.filings)) throw new Error('The filing file must contain a filings array.');
  const issues = [];
  const add = (title, status, ids, year, original, explanation, action) => {
    const issue = { title, status, ids, year, original, explanation, action };
    issues.push(issue);
    return issue;
  };
  const records = data.filings.map((raw, index) => ({
    raw: raw && typeof raw === 'object' ? raw : {}, index,
    date: parseDate(raw?.filed), year: yearStart(raw?.financial_year),
    status: 'Included', warnings: [],
  }));
  const ids = new Map();
  let duplicateCount = 0;
  for (const rec of records) {
    const r = rec.raw;
    if (!rec.date) {
      const issue = add('Invalid filing date', 'Needs Verification', [r.id], r.financial_year, String(r.filed), 'The filing date could not be read as a valid calendar date.', 'Excluded from chronological ordering.');
      rec.warnings.push(issue);
    }
    if (typeof r.filed === 'string' && rec.date && r.filed !== rec.date) {
      const issue = add('Date format normalised', 'Normalised', [r.id], r.financial_year, r.filed, 'The filing uses a day/month/year date.', 'Converted to a standard calendar date for sorting.');
      rec.warnings.push(issue);
    }
    if (!r.id) continue;
    if (!ids.has(r.id)) { ids.set(r.id, rec); continue; }
    const first = ids.get(r.id);
    if (fingerprint(first.raw) === fingerprint(r)) {
      rec.status = 'Duplicate';
      duplicateCount++;
      const issue = add('Equivalent duplicate excluded', 'Resolved', [r.id], r.financial_year, String(first.raw.filed) + ' / ' + String(r.filed), 'The records match after normalising their dates.', 'Kept one copy for calculations and preserved both in raw history.');
      rec.warnings.push(issue); first.warnings.push(issue);
    } else {
      rec.status = 'Conflicting ID';
      first.status = 'Conflicting ID';
      const issue = add('Conflicting filing ID', 'Needs Verification', [r.id], r.financial_year, 'Different records share an ID.', 'The fields disagree for the same filing ID.', 'Excluded conflicting records from calculations pending verification.');
      rec.warnings.push(issue); first.warnings.push(issue);
    }
  }
  const usable = records.filter(r => r.status === 'Included').sort(sortRecords);
  const accounts = new Map();
  let revisedCount = 0;
  for (const rec of usable.filter(r => r.raw.form === 'Accounts')) {
    if (rec.year === null) {
      rec.status = 'Invalid year';
      const issue = add('Invalid accounts year', 'Needs Verification', [rec.raw.id], rec.raw.financial_year, String(rec.raw.financial_year), 'An accounts record needs a valid financial year.', 'Excluded from annual calculations.');
      rec.warnings.push(issue);
      continue;
    }
    const previous = accounts.get(rec.year);
    if (!previous) { accounts.set(rec.year, rec); continue; }
    // Prefer an explicitly revised filing. Unmarked conflicts remain visible for review.
    const isRevision = x => /revised/i.test(String(x.raw.note || ''));
    if (isRevision(rec) || isRevision(previous)) {
      const selected = isRevision(rec) ? rec : previous;
      const old = selected === rec ? previous : rec;
      old.status = 'Superseded'; selected.status = 'Revised';
      accounts.set(rec.year, selected);
      revisedCount++;
      const issue = add('Revised accounts selected', 'Revised', [old.raw.id, selected.raw.id], yearLabel(rec.year), explain(old) + ' ' + explain(selected), 'Two accounts filings describe the same year.', 'Used the explicitly revised filing and retained the original as superseded.');
      old.warnings.push(issue); selected.warnings.push(issue);
    } else {
      rec.status = 'Conflicting accounts';
      previous.status = 'Conflicting accounts';
      accounts.delete(rec.year);
      const issue = add('Conflicting annual accounts', 'Needs Verification', [previous.raw.id, rec.raw.id], yearLabel(rec.year), explain(previous) + ' ' + explain(rec), 'Multiple accounts have no explicit revision marker.', 'Excluded both from annual calculations.');
      rec.warnings.push(issue); previous.warnings.push(issue);
    }
  }
  const years = [...accounts.keys()].sort((a,b) => a-b);
  const series = [];
  if (years.length) {
    for (let y = years[0]; y <= years.at(-1); y++) {
      const rec = accounts.get(y);
      const r = rec?.raw;
      const revenue = r ? toRupees(r.revenue, r.unit || null) : null;
      const profit = r ? toRupees(r.profit, r.unit || null) : null;
      series.push({ year: y, label: yearLabel(y), revenue, profit, margin: margin(profit, revenue), id: r?.id, filingStatus: rec?.status === 'Included' ? 'Original' : rec?.status || 'Missing Data', suspicious: false });
      if (!rec) add('Missing annual accounts', 'Missing Data', [], yearLabel(y), 'No accounts filing', 'No annual accounts were supplied for this year.', 'Shown as a gap. Growth is not calculated across missing years.');
      else if (revenue === null || profit === null) {
        const issue = add('Invalid financial amount', 'Needs Verification', [r.id], yearLabel(y), JSON.stringify(r), 'A financial amount or its unit is missing or invalid.', 'Unavailable values are left blank.');
        rec.warnings.push(issue);
      }
    }
  }
  for (let i = 1; i < series.length - 1; i++) {
    const point = series[i], before = series[i-1].revenue, after = series[i+1].revenue;
    // An isolated large fall and rebound may indicate a unit error. This heuristic cannot establish one.
    if (point.revenue > 0 && before > 0 && after > 0 && before / point.revenue >= CHANGE_THRESHOLD && after / point.revenue >= CHANGE_THRESHOLD) {
      point.suspicious = true;
      const issue = add('Unusual revenue movement', 'Needs Verification', [point.id], point.label, money(before) + ' → ' + money(point.revenue) + ' → ' + money(after), 'Revenue decreased from ' + money(before) + ' to ' + money(point.revenue) + ' before increasing to ' + money(after) + ' the following year. This may indicate a unit-entry error.', 'The original values were preserved because the correct unit cannot be confirmed. Growth comparisons involving this year are withheld.');
      accounts.get(point.year)?.warnings.push(issue);
    }
  }
  series.forEach((p, i) => {
    const prev = series[i-1];
    p.revenueGrowth = prev && !p.suspicious && !prev.suspicious ? growth(p.revenue, prev.revenue) : null;
    p.profitGrowth = prev && !p.suspicious && !prev.suspicious ? growth(p.profit, prev.profit) : null;
  });
  for (const repayment of usable.filter(r => r.raw.form === 'Loan repaid')) {
    const match = usable.find(r => r.raw.form === 'Loan registered' && r.raw.lender && r.raw.lender === repayment.raw.lender && Number.isFinite(r.raw.amount_inr) && r.raw.amount_inr === repayment.raw.amount_inr && r.date && repayment.date && repayment.date < r.date);
    if (match) {
      const issue = add('Loan dates need verification', 'Needs Verification', [repayment.raw.id, match.raw.id], null, displayDate(repayment.date) + ' / ' + displayDate(match.date) + ' · ' + money(match.raw.amount_inr), 'A repayment was filed before a registration with the same lender and amount. They may refer to different loans.', 'Kept both filing dates. No outstanding balance was inferred.');
      repayment.warnings.push(issue); match.warnings.push(issue);
    }
  }
  const incorporation = usable.find(r => r.raw.form === 'Incorporation')?.raw;
  const founders = Array.isArray(incorporation?.directors) ? incorporation.directors : [];
  const directors = new Set(founders);
  for (const r of usable) {
    if (r.raw.form === 'Director joined' && r.raw.name) directors.add(r.raw.name);
    if (r.raw.form === 'Director left') directors.delete(r.raw.name);
  }
  const returns = usable.filter(r => r.raw.form === 'Annual return' && r.year !== null && Number.isInteger(r.raw.shareholders) && r.raw.shareholders >= 0).sort((a,b) => b.year-a.year || sortRecords(b,a));
  const shareholder = returns[0];
  const unitRecords = usable.filter(r => r.raw.form === 'Accounts' && ['rupees','lakhs','crores','lakh','crore'].includes(String(r.raw.unit).toLowerCase()));
  if (new Set(unitRecords.map(r => String(r.raw.unit).replace(/s$/, ''))).size > 1) {
    const example = unitRecords.find(r => /crore/i.test(r.raw.unit)) || unitRecords[0];
    const raw = example.raw;
    add('Currency units standardised', 'Normalised', [raw.id], raw.financial_year,
      money(toRupees(raw.revenue, raw.unit), String(raw.unit).replace(/s$/, '')) + ' = ' + money(toRupees(raw.revenue, raw.unit), 'rupees'),
      'Financial records use different currency units, including ' + [...new Set(unitRecords.map(r => r.raw.unit))].join(', ') + '.',
      'Monetary values were converted to Indian rupees before calculations and visualisation. Fields ending in _inr already use rupees.');
  }
  // An issue can refer to multiple raw entries with the same filing ID.
  for (const issue of issues) {
    issue.recordIndexes = records.filter(r => issue.ids.includes(r.raw.id)).map(r => r.index);
    issue.key = [issue.title, issue.year || '', ...issue.ids].join('|');
  }
  return {
    company: data.company || 'Company', records, processed: records.filter(r => r.status !== 'Duplicate').sort(sortRecords),
    series, issues, incorporation, founders, directors: [...directors],
    shareholder: shareholder ? { count: shareholder.raw.shareholders, year: yearLabel(shareholder.year) } : null,
    counts: { raw: records.length, unique: ids.size, duplicates: duplicateCount, revised: revisedCount, missing: series.filter(p => !p.id).length, verify: issues.filter(i => i.status === 'Needs Verification').length },
  };
}
