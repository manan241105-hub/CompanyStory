import React from 'react';
import { ArrowDownRight, ArrowUpRight, IndianRupee, Percent, TrendingUp, Users } from 'lucide-react';
import { money, number, percent, shortMoney } from '../utils/format.js';

function Sparkline({ values, color }) {
  const valid = values.filter(Number.isFinite);
  if (valid.length < 2) return null;
  const min = Math.min(...valid), max = Math.max(...valid);
  const points = values.map((v,i) => Number.isFinite(v) ? [i * 100 / Math.max(1, values.length-1), 27 - (v-min) / (max-min || 1) * 23] : null);
  let path = '', drawing = false;
  for (const p of points) {
    if (!p) { drawing = false; continue; }
    path += (drawing ? ' L' : ' M') + p.join(','); drawing = true;
  }
  return <svg className="sparkline" viewBox="0 0 100 32" aria-hidden="true"><path d={path} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}

export function FinancialCards({ model }) {
  const latest = [...model.series].reverse().find(p => p.id);
  const s = model.shareholder;
  const cards = [
    { label:'Latest revenue', value:shortMoney(latest?.revenue), icon:IndianRupee, color:'blue', field:'revenue', change:latest?.revenueGrowth },
    { label:'Latest net profit', value:shortMoney(latest?.profit), icon:TrendingUp, color:'green', field:'profit', change:latest?.profitGrowth },
    { label:'Profit margin', value:percent(latest?.margin), icon:Percent, color:'purple', field:'margin' },
    { label:'Reported shareholders', value:s ? number(s.count, 0) : 'Unavailable', icon:Users, color:'amber', year:s?.year }
  ];
  const colors = { blue:'#2563eb', green:'#16a34a', purple:'#7c3aed' };
  return <div className="kpi-grid">{cards.map(({label,value,icon:Icon,color,field,change,year}) => {
    return (
    <article className="kpi-card surface" key={label}>
      <div className="kpi-top"><span className={'icon-tile ' + color}><Icon size={19}/></span>{field && <Sparkline values={model.series.map(p => p.suspicious ? null : p[field])} color={colors[color]}/>}</div>
      <div className="kpi-label">{label}</div><div className="kpi-value">{value}</div>
      <div className="kpi-foot"><span>{field ? 'FY ' + (latest?.label || 'unavailable') : 'Last reported in FY ' + (year || 'unavailable')}</span>
        {field && field !== 'margin' && (Number.isFinite(change)
          ? <span className={'change ' + (change < 0 ? 'negative' : 'positive')}>{change < 0 ? <ArrowDownRight size={13}/> : <ArrowUpRight size={13}/>} {number(Math.abs(change), 1)}%</span>
          : null)}
        {field === 'margin' && <span className="muted-status">Profit / revenue</span>}
      </div>
      {(field === 'revenue' || field === 'profit') && Number.isFinite(latest?.[field]) && <details className="exact-value"><summary>Exact amount</summary>{money(latest[field], 'rupees')}</details>}
    </article>);
  })}</div>;
}
