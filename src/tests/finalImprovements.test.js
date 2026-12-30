import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { processFilings } from '../utils/process.js';
import { activeSection, navigationOffset, scrollTarget } from '../utils/navigation.js';
import { timelineWarnings, timelineMilestones } from '../utils/storyGenerator.js';
import { chartYearLabel, comparisonWarnings } from '../utils/financialInsights.js';
import { issueTitle, displayStatus } from '../components/status.js';

const source = JSON.parse(readFileSync(new URL('../../public/filings.json', import.meta.url), 'utf8'));
const model = processFilings(source);

describe('responsive navigation', () => {
  it.each([320,375,390])('selects the requested section with the measured header at %ipx', width => {
    const offset = navigationOffset(width <= 800 ? 61 : 69);
    const positions = ['overview','financials','timeline','quality','filings'].map((id,i) => ({ id, top:100 + i * 500 }));
    for (const section of positions.slice(1)) {
      const top = scrollTarget(section.top, 0, offset, 4000, 700);
      const shifted = positions.map(p => ({ ...p, top:p.top - top + 2 }));
      expect(activeSection(shifted, offset, top, 4000, 700)).toBe(section.id);
    }
  });
  it('clamps short pages and responds to a changed header height', () => {
    expect(scrollTarget(1000, 0, 81, 1200, 500)).toBe(700);
    expect(navigationOffset(68.5)).toBe(89);
    expect(navigationOffset(60)).toBe(80);
  });
});

describe('timeline warnings', () => {
  it('exposes both flagged loan milestones and their existing issue key', () => {
    const warnings = timelineWarnings(model.processed);
    const issue = model.issues.find(i => i.title === 'Loan dates need verification');
    expect(warnings).toHaveLength(2);
    expect(warnings.every(w => w.key === issue.key)).toBe(true);
    expect(warnings.map(w => w.text).join(' ')).toContain('repayment reported');
    expect(warnings.map(w => w.text).join(' ')).toContain('registration reported');
    expect(timelineMilestones(model.processed.filter(r => r.date?.startsWith('2019')), model).join(' ')).not.toContain('Loan repaid');
  });
  it('does not flag a loan without a detected issue', () => {
    expect(timelineWarnings([{ index:1, raw:{ form:'Loan registered', amount_inr:15 }, warnings:[] }])).toEqual([]);
  });
});

describe('shared growth explanations', () => {
  it('groups revenue and profit when the same previous year needs verification', () => {
    const warnings = comparisonWarnings(model.series, model.series.at(-1), model.issues);
    expect(warnings).toHaveLength(1);
    expect(warnings[0].fields).toEqual(['revenue','profit']);
    expect(warnings[0].issueKey).toBeTruthy();
    expect(warnings[0].message).toContain('previous year');
  });
  it('keeps different comparison causes separate', () => {
    const series = [{ year:2022, label:'2022-23', id:'a', revenue:0, profit:-2 }, { year:2023, label:'2023-24', id:'b', revenue:4, profit:1 }];
    const warnings = comparisonWarnings(series, series[1], []);
    expect(warnings.map(w => w.message)).toEqual([expect.stringContaining('zero'),expect.stringContaining('negative')]);
    expect(warnings.map(w => w.fields)).toEqual([['revenue'],['profit']]);
  });
  it('keeps available growth out of the warning', () => {
    const current = { year:2024, label:'2024-25', id:'b', revenue:5, profit:2, revenueGrowth:10, profitGrowth:20 };
    expect(comparisonWarnings([], current, [])).toEqual([]);
  });
});

describe('chart year labels and display wording', () => {
  it.each([['2016-17','FY17'],['2023-24','FY24'],['2099-00','FY00']])('formats %s for compact axes', (label, short) => {
    expect(chartYearLabel(label, true)).toBe(short);
    expect(chartYearLabel(label, false)).toBe(label);
  });
  it('leaves invalid labels unchanged and maps display-only statuses', () => {
    expect(chartYearLabel('unknown', true)).toBe('unknown');
    expect(issueTitle('Equivalent duplicate excluded')).toBe('Duplicate filing removed from calculations');
    expect(displayStatus({ status:'Superseded' })).toBe('Replaced by revised filing');
  });
});
