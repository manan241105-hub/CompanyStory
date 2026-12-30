import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { processFilings } from '../utils/process.js';
import { storyParagraphs, timelineMilestones } from '../utils/storyGenerator.js';

const source = JSON.parse(readFileSync(new URL('../../public/filings.json', import.meta.url), 'utf8'));
const model = processFilings(source);
describe('business storytelling', () => {
  it('connects initial capital, losses, recovery, funding and latest results', () => {
    const story = storyParagraphs(model).join(' ');
    for (const phrase of [model.company, '₹1 lakh', '₹3.1 lakh', '2017-18', '₹45 lakh', '2019-20', '2021-22', '₹11.25 Cr', '₹1.02 Cr', '2020-21', '2023-24']) expect(story).toContain(phrase);
    expect(storyParagraphs(model).length).toBeGreaterThan(1);
  });
  it('changes when the source changes', () => {
    const changed = structuredClone(source);
    changed.company = 'Example Company';
    changed.filings.find(f => f.id === 'S1266').revenue = 1500;
    const story = storyParagraphs(processFilings(changed)).join(' ');
    expect(story).toContain('Example Company');
    expect(story).toContain('₹15 Cr');
    expect(story).not.toContain('₹11.25 Cr');
  });
  it('uses selected accounts for filing-year milestones', () => {
    const records = model.processed.filter(r => r.date?.startsWith('2022'));
    const milestones = timelineMilestones(records, model).join(' ');
    expect(milestones).toContain('Revised accounts');
    expect(milestones).not.toContain('₹4.029');
    expect(timelineMilestones(model.processed.filter(r => r.date?.startsWith('2018')), model).join(' ')).toContain('First reported profit');
  });
  it('handles an empty dataset without inventing a story', () => {
    expect(storyParagraphs(processFilings({ company:'Example', filings:[] }))).toEqual([]);
  });
});
