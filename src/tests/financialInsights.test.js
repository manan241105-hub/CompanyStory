import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { processFilings } from '../utils/process.js';
import { shortMoney, percent } from '../utils/format.js';
import { chartInsight, comparisonReason, financialStatus, csvFor } from '../utils/financialInsights.js';
import { activeSection } from '../utils/navigation.js';

const source = JSON.parse(readFileSync(new URL('../../public/filings.json', import.meta.url), 'utf8'));
const model = processFilings(source);
describe('financial presentation', () => {
  it('formats compact amounts without changing the underlying figures', () => {
    expect(shortMoney(112460000)).toBe('₹11.25 Cr');
    expect(shortMoney(-10230000)).toBe('−₹1.02 Cr');
    expect(percent(model.series.at(-1).margin)).toBe('9.10%');
    expect(model.series.at(-1).revenue).toBe(112460000);
  });
  it('reports the revision and preserves gaps and suspicious values in CSV', () => {
    const csv = csvFor(model.series);
    expect(csv).toContain('"S1171","Revised","Revised"');
    expect(csv).toContain('"2020-21","","","","","Missing Data","Missing Data"');
    expect(csv).toContain('"2023-24","891000","77000"');
    expect(csv).toContain('"Needs Verification"');
    expect(csvFor([{ label:'a"b' }])).toContain('"a""b"');
    expect(financialStatus(model.series.find(p => p.year === 2021))).toBe('Revised');
  });
  it('changes insights with the selected range and handles no losses', () => {
    expect(chartInsight('profit', model.series)).toContain('2019-20');
    expect(chartInsight('profit', model.series.slice(-3))).toContain('No losses');
    expect(chartInsight('revenue', model.series.slice(-3))).toContain('2024-25');
    expect(chartInsight('margin', model.series.slice(-3))).toContain('9.10%');
    expect(chartInsight('revenue', [])).toContain('No unflagged');
  });
  it('explains missing, suspicious, zero, negative and invalid comparisons', () => {
    const reason = (current, previous) => comparisonReason([previous,current], current, 'profit', model.issues)?.message;
    const current = { year:2024,label:'2024-25',id:'x',profit:5 };
    const prev = { year:2023,label:'2023-24',id:'y',profit:2 };
    expect(comparisonReason(model.series, model.series.at(-1), 'revenue', model.issues).message).toContain('2023-24');
    expect(reason({...current,suspicious:true},prev)).toContain('verification');
    expect(reason(current,{...prev,id:null})).toContain('unavailable');
    expect(reason(current,{...prev,profit:0})).toContain('zero');
    expect(reason(current,{...prev,profit:-1})).toContain('negative');
    expect(reason(current,{...prev,profit:null})).toContain('invalid');
    expect(reason(current,prev)).toBeUndefined();
  });
  it('explains unit normalisation and references both duplicate entries', () => {
    const normal = model.issues.find(i => i.title === 'Currency units standardised');
    expect(normal.original).toContain('₹6.38 crore = ₹6,38,00,000');
    const duplicate = model.issues.find(i => i.title === 'Equivalent duplicate excluded');
    expect(duplicate.recordIndexes).toHaveLength(2);
    expect(duplicate.recordIndexes.map(i => model.records[i].raw.filed)).toEqual(['29/10/2019','2019-10-29']);
  });
});
describe('navigation positions', () => {
  const positions = [{id:'overview',top:100},{id:'financials',top:900},{id:'timeline',top:1500},{id:'quality',top:2200},{id:'filings',top:3000}];
  it('keeps overview active at the top and during loading', () => {
    expect(activeSection([], 92, 0, 300, 900)).toBe('overview');
    expect(activeSection(positions, 92, 0, 4000, 900)).toBe('overview');
  });
  it('tracks section positions and the bottom of a scrollable page', () => {
    expect(activeSection(positions.map(p => ({...p,top:p.top-850})), 92, 850, 4000, 900)).toBe('financials');
    expect(activeSection(positions, 92, 3100, 4000, 900)).toBe('filings');
  });
});
