import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { processFilings } from '../utils/process.js';
import { chartVerificationIssue, chartInsight, chartValue } from '../utils/financialInsights.js';
import { LAKH } from '../utils/format.js';

const source = JSON.parse(readFileSync(new URL('../../public/filings.json', import.meta.url), 'utf8'));
const model = processFilings(source);

describe('chart verification links', () => {
  it.each(['revenue','profit','margin'])('plots the reported %s even when flagged', kind => {
    const point = model.series.find(p => p.suspicious);
    const flagged = { ...point, verificationIssue:chartVerificationIssue(point, model.issues) };
    expect(flagged.verificationIssue).toBeTruthy();
    expect(chartValue(flagged, kind, LAKH)).toBe(kind === 'margin' ? point[kind] : point[kind] / LAKH);
  });
  it('keeps genuinely missing values as gaps', () => {
    expect(chartValue({ revenue:null, profit:null, margin:null }, 'revenue', LAKH)).toBeNull();
    expect(chartValue({ profit:0 }, 'profit', LAKH)).toBe(0);
  });
  it('links the flagged financial year to its existing issue', () => {
    const point = model.series.find(p => p.suspicious);
    const issue = chartVerificationIssue(point, model.issues);
    expect(issue.status).toBe('Needs Verification');
    expect(issue.ids).toContain(point.id);
  });
  it('does not flag a different year or an unrelated filing', () => {
    const point = { year:2024, label:'2024-25', id:'accounts' };
    const issues = [{ year:point.label, status:'Needs Verification', ids:['other'] }];
    expect(chartVerificationIssue(point, issues)).toBeNull();
  });
  it('excludes a flagged point from chart insights', () => {
    const data = [
      { label:'2022-23', revenue:100 },
      { label:'2023-24', revenue:9999, verificationIssue:{ key:'issue' } }
    ];
    expect(chartInsight('revenue', data)).toContain('2022-23');
    expect(chartInsight('revenue', data)).not.toContain('2023-24');
  });
});
