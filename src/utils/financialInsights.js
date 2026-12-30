import { money, percent, shortMoney, yearLabel, yearStart } from './format.js';

export function chartYearLabel(label, compact = false) {
  const start = yearStart(label);
  return compact && start !== null ? 'FY' + String((start + 1) % 100).padStart(2, '0') : label;
}

export function chartVerificationIssue(point, issues) {
  return issues.find(issue => issue.year === point.label && issue.status === 'Needs Verification'
    && (point.id ? issue.ids.includes(point.id) : issue.title === 'Conflicting annual accounts')) || null;
}

// Verification changes the annotation, while the reported value stays visible.
export function chartValue(point, kind, scale) {
  const value = point[kind];
  return Number.isFinite(value) ? (kind === 'margin' ? value : value / scale) : null;
}

export function financialStatus(point) {
  if (!point?.id) return 'Missing Data';
  if (point.suspicious) return 'Needs Verification';
  if (!Number.isFinite(point.revenue) || !Number.isFinite(point.profit)) return 'Needs Verification';
  return point.filingStatus === 'Revised' ? 'Revised' : 'Reported';
}

export function comparisonReason(series, current, field, issues = []) {
  if (!current) return { message:'Current financial data is unavailable.' };
  const previous = series.find(p => p.year === current.year - 1);
  const issueFor = year => issues.find(i => i.year === yearLabel(year) && ['Needs Verification','Missing Data'].includes(i.status))?.key;
  if (current.suspicious) return { message:'The current year’s figures (FY ' + current.label + ') need verification.', issueKey:issueFor(current.year) };
  if (!previous?.id) return { message:'FY ' + yearLabel(current.year - 1) + ' accounts are unavailable.', issueKey:issueFor(current.year - 1) };
  if (previous.suspicious) return { message:"The previous year’s figures (FY " + previous.label + ') need verification.', issueKey:issueFor(previous.year) };
  if (!Number.isFinite(current[field]) || !Number.isFinite(previous[field])) return { message:'A reported amount is invalid or unavailable.', issueKey:issueFor(!Number.isFinite(current[field]) ? current.year : previous.year) };
  if (previous[field] === 0) return { message:'The previous reported value is zero.' };
  if (previous[field] < 0) return { message:'The previous reported value is negative.' };
  return null;
}

// Group only comparisons with the same cause and issue.
export function comparisonWarnings(series, current, issues) {
  const groups = new Map();
  for (const field of ['revenue', 'profit']) {
    if (Number.isFinite(current?.[field + 'Growth'])) continue;
    const reason = comparisonReason(series, current, field, issues);
    if (!reason) continue;
    const key = JSON.stringify([reason.issueKey || '', reason.message]);
    if (!groups.has(key)) groups.set(key, { ...reason, fields:[] });
    groups.get(key).fields.push(field);
  }
  return [...groups.values()];
}

export function chartInsight(kind, data) {
  const reliable = data.filter(p => !p.suspicious && !p.verificationIssue && Number.isFinite(p[kind]));
  const flagged = data.some(p => p.suspicious || p.verificationIssue);
  if (!reliable.length) return 'No unflagged financial data is available for this range.';
  if (kind === 'revenue') {
    const peak = reliable.reduce((a,b) => a.revenue >= b.revenue ? a : b);
    return 'Highest revenue among years without warnings was ' + shortMoney(peak.revenue) + ' in FY ' + peak.label + '.' + (flagged ? ' Flagged figures are excluded from this comparison.' : '');
  }
  if (kind === 'profit') {
    const loss = reliable.filter(p => p.profit < 0).sort((a,b) => a.profit-b.profit)[0];
    return loss ? 'The largest reported loss in this range was ' + money(-loss.profit) + ' in FY ' + loss.label + '.' : 'No losses were reported in the available, unflagged years in this range.' + (flagged ? ' Some figures require verification.' : '');
  }
  const latest = reliable.at(-1);
  return 'The reported margin in FY ' + latest.label + ' was ' + percent(latest.margin) + ', or approximately ₹' + Math.abs(latest.margin).toFixed(2) + ' ' + (latest.margin < 0 ? 'loss' : 'profit') + ' per ₹100 of revenue.' + (flagged ? ' Flagged years are excluded from this insight.' : '');
}

export function csvFor(data) {
  const escape = value => '"' + String(value ?? '').replaceAll('"', '""') + '"';
  const rows = [
    ['Financial year','Revenue in INR','Profit or loss in INR','Profit margin percentage','Filing ID','Filing status','Data quality status'],
    ...data.map(p => [p.label,p.revenue,p.profit,p.margin,p.id,p.filingStatus,financialStatus(p)])
  ];
  return rows.map(row => row.map(escape).join(',')).join('\r\n');
}
