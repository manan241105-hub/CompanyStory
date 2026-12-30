import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { toRupees, parseDate, yearStart, margin, growth, money } from '../utils/format.js';
import { processFilings, sortRecords, makeStory } from '../utils/process.js';

const source = JSON.parse(readFileSync(new URL('../../public/filings.json', import.meta.url), 'utf8'));
const model = processFilings(source);

describe('units and dates', () => {
  it('converts each unit once and retains negative values', () => {
    expect(toRupees(1840000, 'rupees')).toBe(1840000);
    expect(toRupees(96.4, 'lakhs')).toBe(9640000);
    expect(toRupees(6.38, 'crores')).toBe(63800000);
    expect(toRupees(-3.1, 'lakhs')).toBe(-310000);
    expect(toRupees(null, 'lakhs')).toBeNull();
    expect(toRupees(2, 'unknown')).toBeNull();
    expect(toRupees(0.001, 'rupees')).toBe(0.001);
    expect(money(-310000)).toBe('−₹3.1 lakh');
    expect(money(891000, 'crore')).toBe('₹0.0891 crore');
  });
  it('validates dates and normalises equivalent formats', () => {
    expect(parseDate('29/10/2019')).toBe('2019-10-29');
    expect(parseDate('2019-10-29')).toBe('2019-10-29');
    expect(parseDate('31/02/2020')).toBeNull();
    expect(parseDate('2021-02-29')).toBeNull();
    expect(parseDate(null)).toBeNull();
    expect(yearStart('2020-22')).toBeNull();
    expect(yearStart('1999-00')).toBe(1999);
  });
  it('sorts by validated date, with undated records last', () => {
    const sorted = [...model.processed].sort(sortRecords);
    expect(sorted[0].raw.id).toBe('S1001');
    expect(sorted.at(-1).raw.id).toBe('S1266');
    expect([{date:null,index:0},{date:'2019-01-01',index:1}].sort(sortRecords)[0].date).toBe('2019-01-01');
  });
});

describe('filing processing', () => {
  it('preserves raw records and excludes the equivalent duplicate', () => {
    expect(model.counts).toMatchObject({raw:19,unique:18,duplicates:1});
    expect(model.records).toHaveLength(19);
    expect(model.processed).toHaveLength(18);
    expect(model.records.filter(r => r.raw.id === 'S1081')).toHaveLength(2);
    expect(model.records.filter(r => r.status === 'Duplicate')).toHaveLength(1);
    expect(source.filings).toHaveLength(19);
    expect(source.filings[6].filed).toBe('29/10/2019');
  });
  it('uses the revision and preserves the superseded accounts', () => {
    expect(model.series.find(p => p.year === 2021)).toMatchObject({id:'S1171',revenue:41290000,profit:2980000});
    expect(model.records.find(r => r.raw.id === 'S1166').status).toBe('Superseded');
    expect(model.counts.revised).toBe(1);
  });
  it('keeps missing years null and flags the reported anomaly without correcting it', () => {
    expect(model.series.find(p => p.year === 2020)).toMatchObject({revenue:null,profit:null,margin:null});
    expect(model.series.find(p => p.year === 2021).revenueGrowth).toBeNull();
    expect(model.series.find(p => p.year === 2023)).toMatchObject({revenue:891000,profit:77000,suspicious:true});
    expect(model.series.at(-1).revenueGrowth).toBeNull();
    expect(model.counts.missing).toBe(1);
  });
  it('flags loan chronology without inventing a balance', () => {
    expect(model.issues.find(i => i.title === 'Loan dates need verification').ids).toEqual(['S1190','S1102']);
    expect(model.counts.verify).toBe(2);
  });
  it('checks all reported annual values', () => {
    const expected = [[18.4,-3.1],[96.4,4.1],[214.7,18.2],[198.3,-22.6],[null,null],[412.9,29.8],[638,54],[8.91,0.77],[1124.6,102.3]];
    model.series.forEach((p,i) => {
      const [revenue,profit] = expected[i];
      if (revenue === null) { expect(p.revenue).toBeNull(); expect(p.profit).toBeNull(); }
      else { expect(p.revenue / 100000).toBeCloseTo(revenue); expect(p.profit / 100000).toBeCloseTo(profit); }
    });
    expect(model.series.at(-1).margin).toBeCloseTo(9.09657, 4);
  });
  it('derives directors, shareholders, capital and funding story', () => {
    expect(model.directors).toEqual(['Meera Joshi','Farah Khan']);
    expect(model.shareholder).toEqual({count:5,year:'2022-23'});
    expect(model.incorporation.capital_inr).toBe(100000);
    expect(makeStory(model)).toContain('₹45 lakh');
  });
  it('flags conflicting IDs and handles malformed data', () => {
    const result = processFilings({filings:[
      {id:'X',form:'Accounts',filed:'2020-01-01',financial_year:'2018-19',unit:'lakhs',revenue:2,profit:1},
      {id:'X',form:'Accounts',filed:'2020-01-01',financial_year:'2018-19',unit:'lakhs',revenue:3,profit:1},
      {id:'Y',form:'Director joined',filed:'bad',financial_year:null}
    ]});
    expect(result.records[0].status).toBe('Conflicting ID');
    expect(result.series).toHaveLength(0);
    expect(result.issues.some(i => i.title === 'Invalid filing date')).toBe(true);
    expect(() => processFilings({})).toThrow();
  });
});

describe('financial calculations', () => {
  it('calculates margins and growth only with valid denominators', () => {
    expect(margin(-10,100)).toBe(-10);
    expect(margin(1,0)).toBeNull();
    expect(margin(null,100)).toBeNull();
    expect(growth(120,100)).toBe(20);
    expect(growth(120,0)).toBeNull();
    expect(growth(120,null)).toBeNull();
    expect(growth(120,-10)).toBeNull();
  });
});
