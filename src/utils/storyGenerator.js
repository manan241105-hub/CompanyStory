import { displayDate, money, parseDate, shortMoney } from './format.js';

export function storyParagraphs(model) {
  const { series, incorporation, processed } = model;
  const reliable = series.filter(p => !p.suspicious && Number.isFinite(p.profit));
  const first = reliable[0];
  const firstProfit = reliable.find(p => p.profit > 0);
  const loss = reliable.filter(p => firstProfit && p.year > firstProfit.year && p.profit < 0).at(-1);
  const recovery = loss && reliable.find(p => p.year > loss.year && p.profit > 0);
  const latest = [...series].reverse().find(p => Number.isFinite(p.revenue) && Number.isFinite(p.profit));
  const funding = processed.filter(r => r.raw.form === 'Share allotment' && r.status === 'Included' && r.date && Number.isFinite(r.raw.raised_inr));
  const opening = [];
  const date = parseDate(incorporation?.filed);
  if (date) opening.push(model.company + ' started in ' + date.slice(0,4) + (Number.isFinite(incorporation.capital_inr) ? ' with ' + money(incorporation.capital_inr) + ' in initial capital' : '') + '.');
  if (first) opening.push('Its first reported year, FY ' + first.label + ', recorded ' + (first.profit < 0 ? 'a loss of ' + money(-first.profit) : first.profit > 0 ? 'a profit of ' + money(first.profit) : 'a break-even result') + '.');
  if (firstProfit && firstProfit !== first) opening.push('It first reported a profit in FY ' + firstProfit.label + '.');
  for (const r of funding.slice(0, 2)) opening.push('A ' + r.date.slice(0,4) + ' filing reported ' + money(r.raw.raised_inr) + ' raised through a share allotment.');
  const performance = [];
  if (loss) performance.push('After a reported loss of ' + money(-loss.profit) + ' in FY ' + loss.label + (recovery ? ', it returned to reported profitability in FY ' + recovery.label : '') + '.');
  if (latest) performance.push('For FY ' + latest.label + ', reported revenue was ' + shortMoney(latest.revenue) + ' and ' + (latest.profit < 0 ? 'the loss was ' + shortMoney(-latest.profit) : 'net profit was ' + shortMoney(latest.profit)) + (latest.suspicious ? ', subject to verification' : '') + '.');
  const cautions = [];
  const missing = series.filter(p => !p.id).map(p => p.label);
  const unusual = series.filter(p => p.suspicious).map(p => p.label);
  if (missing.length) cautions.push('Accounts for FY ' + missing.join(', ') + ' are unavailable.');
  if (unusual.length) cautions.push('Unusually low figures in FY ' + unusual.join(', ') + ' require verification.');
  return [opening.join(' '), performance.join(' '), cautions.join(' ')].filter(Boolean);
}
export function makeStory(model) {
  return storyParagraphs(model).join(' ');
}

export function timelineWarnings(records) {
  return records.filter(r => r.raw.form?.startsWith('Loan')).flatMap(r =>
    r.warnings.filter(w => w.status === 'Needs Verification').map(w => ({
      key:w.key, index:r.index,
      text:money(r.raw.amount_inr) + ' loan ' + (r.raw.form === 'Loan repaid' ? 'repayment' : r.raw.form === 'Loan registered' ? 'registration' : 'filing') + ' reported'
    }))
  );
}

// Milestones use filing dates for grouping and financial years for results.
export function timelineMilestones(records, model) {
  const entries = [];
  const firstProfit = model.series.find(p => p.profit > 0 && !p.suspicious);
  const priorPeak = year => Math.max(0, ...model.series.filter(p => p.year < year && !p.suspicious && Number.isFinite(p.revenue)).map(p => p.revenue));
  for (const r of records) {
    const f = r.raw, p = model.series.find(s => s.id === f.id && s.year === r.year);
    let text, priority = 0;
    if (f.form === 'Incorporation') { text = 'Company incorporation filed'; priority = 5; }
    else if (f.form === 'Share allotment') { text = money(f.raised_inr) + ' raised through share allotment'; priority = 5; }
    else if (f.form === 'Director joined' || f.form === 'Director left') { text = (f.name || 'Director') + (f.form === 'Director joined' ? ' joined the board' : ' left the board'); priority = 4; }
    else if (f.form?.startsWith('Loan')) {
      if (timelineWarnings([r]).length) continue;
      text = f.form + ' · ' + money(f.amount_inr); priority = 3;
    }
    else if (f.form === 'Accounts' && r.status !== 'Superseded' && p) {
      if (p.suspicious) { text = 'Unusual figures reported for FY ' + p.label; priority = 6; }
      else if (r.status === 'Revised') { text = 'Revised accounts filed for FY ' + p.label; priority = 5; }
      else if (firstProfit?.id === f.id) { text = 'First reported profit · FY ' + p.label; priority = 5; }
      else if (p.profit < 0) { text = 'Reported loss of ' + money(-p.profit) + ' · FY ' + p.label; priority = 4; }
      else if (p.revenue > priorPeak(p.year)) { text = 'Reported revenue of ' + shortMoney(p.revenue) + ' · FY ' + p.label; priority = 3; }
      else { text = 'Accounts filed for FY ' + p.label; priority = 1; }
    } else if (f.form === 'Annual return') { text = 'Annual return · FY ' + (f.financial_year || 'unavailable'); }
    if (text) entries.push({ text, priority, index:r.index });
  }
  const meaningful = entries.filter(e => e.priority > 0);
  return (meaningful.length ? meaningful : entries).sort((a,b) => b.priority-a.priority || a.index-b.index).slice(0, 3).map(e => e.text);
}
