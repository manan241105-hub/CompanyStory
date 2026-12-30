import React, { useEffect, useRef, useState } from 'react';
import { Activity, AlertTriangle, BarChart3, ClipboardList, ChevronDown, Download, Percent, Sparkles } from 'lucide-react';
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Line, LineChart, ReferenceDot, ReferenceLine, Tooltip, XAxis, YAxis } from 'recharts';
import { CRORE, LAKH, money, percent, number } from '../utils/format.js';
import { chartInsight, financialStatus, csvFor, chartYearLabel, chartVerificationIssue, chartValue } from '../utils/financialInsights.js';

const chartColors = { revenue:'#2563eb', profit:'#16a34a', margin:'#7c3aed' };
function ChartTooltip({ active, payload, unit }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return <div className="chart-tooltip"><strong>FY {p.label}</strong>
    <span>Revenue {money(p.revenue, unit)}</span><span>Net profit / loss {money(p.profit, unit)}</span>
    <span>Margin {percent(p.margin)}</span><span>{financialStatus(p)}</span>
    {p.filingStatus === 'Revised' && <span>Revised filing · {p.id}</span>}
    {(p.verificationIssue || p.suspicious) && <span className="warning-text">Reported figures need verification. Select the warning to review.</span>}
  </div>;
}
function RevenueDot({ cx, cy, payload }) {
  if (cx == null || cy == null) return null;
  return <circle cx={cx} cy={cy} r={payload.latest ? 5 : 3.5} fill={payload.latest ? '#2563eb' : 'white'} stroke="#2563eb" strokeWidth={2}/>;
}
function VerificationMarker({ cx, cy, point, onIssue }) {
  if (cx == null || cy == null) return null;
  const open = event => { event.stopPropagation(); onIssue(point.verificationIssue.key); };
  return <g className="verification-marker" role="button" tabIndex={0}
    aria-label={'View verification issue for FY ' + point.label} onClick={open}
    onKeyDown={event => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); open(event); } }}>
    <title>FY {point.label} needs verification</title>
    <rect x={cx-13} y={cy-13} width={26} height={26} fill="transparent"/>
    <path d={`M ${cx} ${cy-8} L ${cx+8} ${cy+6} L ${cx-8} ${cy+6} Z`} fill="#fef3c7" stroke="#b45309" strokeWidth={1.8} strokeLinejoin="round"/>
    <text x={cx} y={cy+3} textAnchor="middle" fontSize={10} fontWeight="bold" fill="#92400e">!</text>
  </g>;
}
function FinancialChart({ kind, data, unit, onIssue }) {
  const canvas = useRef(null);
  const [size, setSize] = useState(null);
  useEffect(() => {
    const element = canvas.current;
    const measure = () => {
      const { width, height } = element.getBoundingClientRect();
      if (width > 0 && height > 0) setSize({ width:Math.floor(width), height:Math.floor(height) });
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const scale = unit === 'crore' ? CRORE : LAKH;
  const plotted = data.map(p => ({ ...p, value:chartValue(p, kind, scale) }));
  const flagged = plotted.filter(p => p.verificationIssue);
  const markers = flagged.map(p => <ReferenceDot key={p.year} x={p.label} y={p.value ?? 0} ifOverflow="visible"
    shape={props => <VerificationMarker {...props} point={p} onIssue={onIssue}/>}/>);
  const titles = { revenue:'Revenue growth', profit:'Profit & loss', margin:'Profit margin' };
  const icons = { revenue:Activity, profit:BarChart3, margin:Percent };
  const Icon = icons[kind];
  const insight = chartInsight(kind, data);
  const compact = (size?.width || 0) < 520;
  const spacing = Math.max(1, ((size?.width || 0) - 56) / Math.max(1, data.length - 1));
  const rows = compact ? Math.min(3, Math.max(1, Math.ceil(34 / spacing))) : 1;
  const yearTick = ({ x, y, payload }) => {
    const index = data.findIndex(p => p.label === payload.value);
    return <text x={x} y={y + 12 + (Math.max(0, index) % rows) * 13} textAnchor="middle" fill="#64748b" fontSize={compact ? 10 : 11}>
      {chartYearLabel(payload.value, compact)}
    </text>;
  };
  const axis = <><CartesianGrid stroke="#e2e8f0" strokeDasharray="3 4" vertical={false}/>
    <XAxis dataKey="label" tick={yearTick} tickLine={false} axisLine={false} interval={compact ? 0 : 'preserveEnd'} minTickGap={12} height={22 + (rows - 1) * 13}/>
    <YAxis tick={{ fontSize:11, fill:'#64748b' }} tickLine={false} axisLine={false} width={compact ? 40 : 48} tickFormatter={v => number(v, 1)}/>
    <Tooltip content={<ChartTooltip unit={unit}/>} filterNull={false} allowEscapeViewBox={{ x:false, y:false }} wrapperStyle={{ maxWidth:'calc(100% - 12px)', outline:'none' }} cursor={{ stroke:'#94a3b8', strokeDasharray:'3 3' }}/></>;
  const chartProps = { ...size, data:plotted, margin:{ top:15, right:14, bottom:4, left:0 }, accessibilityLayer:true };
  // Plot the scaled value while keeping original rupees in the tooltip payload.
  return <article className={'chart-card surface chart-' + kind}>
    <div className="chart-heading"><span className={'icon-tile ' + (kind === 'revenue' ? 'blue' : kind === 'profit' ? 'green' : 'purple')}><Icon size={18}/></span>
      <div><h3>{titles[kind]}</h3><span>{kind === 'margin' ? 'Percentage of revenue' : '₹ in ' + unit + 's'}</span></div></div>
    <div ref={canvas} className="chart-canvas" role="img" aria-label={titles[kind] + '. Exact values are available in the financial data table.'}>
        {size && (kind === 'revenue' ? <AreaChart {...chartProps}>
          <defs><linearGradient id="revenueFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2563eb" stopOpacity={0.18}/><stop offset="100%" stopColor="#2563eb" stopOpacity={0.015}/></linearGradient></defs>
          {axis}<Area type="linear" dataKey="value" stroke={chartColors[kind]} strokeWidth={2.5} fill="url(#revenueFill)" dot={<RevenueDot/>} connectNulls={false} isAnimationActive={false}/>{markers}
        </AreaChart> : kind === 'profit' ? <BarChart {...chartProps}>
          {axis}<ReferenceLine y={0} stroke="#64748b" strokeWidth={1.3}/>
          <Bar dataKey="value" maxBarSize={32} radius={[4,4,0,0]} isAnimationActive={false}>
            {plotted.map(p => <Cell key={p.year} fill={p.profit < 0 ? '#dc2626' : '#16a34a'} stroke={p.verificationIssue ? '#b45309' : 'none'} strokeWidth={p.verificationIssue ? 2 : 0}/>)}
          </Bar>
          {markers}
        </BarChart> : <LineChart {...chartProps}>
          {axis}<ReferenceLine y={0} stroke="#94a3b8"/><Line type="linear" dataKey="value" stroke={chartColors[kind]} strokeWidth={2.5} dot={props => props.cx == null || props.cy == null ? null : <circle cx={props.cx} cy={props.cy} r={3} fill="#7c3aed"/>} connectNulls={false} isAnimationActive={false}/>{markers}
        </LineChart>)}
    </div>
    {!!flagged.length && <div className="chart-verification-links">{flagged.map(p =>
      <button key={p.year} className="chart-verification-link" onClick={() => onIssue(p.verificationIssue.key)}>
        <AlertTriangle size={15}/> FY {p.label} · Needs verification
      </button>
    )}</div>}
    <div className="chart-insight"><Sparkles size={15}/><span>{insight}</span></div>
  </article>;
}

export function Financials({ model, onIssue }) {
  const [range,setRange] = useState('all');
  const [unit,setUnit] = useState('lakh');
  const [table,setTable] = useState(false);
  const latest = model.series.at(-1)?.year;
  const singleYear = range.startsWith('year:');
  const data = model.series.filter(p => singleYear ? range === 'year:' + p.year : range === 'all' || p.year > latest - Number(range)).map(p => ({
    ...p, latest:p.year === latest, verificationIssue:chartVerificationIssue(p, model.issues)
  }));
  const download = () => {
    const url = URL.createObjectURL(new Blob([csvFor(data)], { type:'text/csv;charset=utf-8' }));
    const a = document.createElement('a'); a.href = url; a.download = 'company-financials.csv'; a.click(); URL.revokeObjectURL(url);
  };
  return <section id="financials" className="content-section">
    <div className="section-heading"><div><div className="small-label">PERFORMANCE</div><h2>Financial performance</h2><p>Explore reported results across financial years.</p></div>
      <div className="chart-controls"><div className="segmented" aria-label="Financial year range">{[['all','All years'],['5','Last 5'],['3','Last 3']].map(([v,l]) => <button key={v} aria-pressed={range === v} className={range === v ? 'selected' : ''} onClick={() => setRange(v)}>{l}</button>)}</div>
        <select aria-label="Select a single financial year" value={singleYear ? range : ''} onChange={e => setRange(e.target.value)} disabled={!model.series.length}>
          <option value="" disabled>Single year</option>
          {[...model.series].reverse().map(p => <option key={p.year} value={'year:' + p.year}>FY {p.label}{!p.id ? ' · No data' : ''}</option>)}
        </select>
        <select value={unit} onChange={e => setUnit(e.target.value)} aria-label="Currency display unit"><option value="lakh">₹ Lakhs</option><option value="crore">₹ Crores</option></select></div></div>
    <div className="chart-legend" aria-label="Chart legend">{[['#2563eb','Revenue'],['#16a34a','Profit'],['#dc2626','Loss'],['#d97706','Requires verification'],['#94a3b8','Gap · data unavailable']].map(([color,label]) => <span key={label}><i style={{ background:color }}/>{label}</span>)}</div>
    <div className="charts-grid"><FinancialChart kind="revenue" data={data} unit={unit} onIssue={onIssue}/><FinancialChart kind="profit" data={data} unit={unit} onIssue={onIssue}/><FinancialChart kind="margin" data={data} unit={unit} onIssue={onIssue}/></div>
    <div className="table-actions"><button className="text-button" onClick={() => setTable(!table)} aria-expanded={table}><ClipboardList size={16}/> {table ? 'Hide financial data table' : 'View financial data table'} <ChevronDown size={15}/></button>
      <button className="text-button" onClick={download}><Download size={16}/> Download CSV</button></div>
    {table && <div className="table-wrap surface"><table><caption>Reported financial data in {unit}s</caption><thead><tr><th>Financial year</th><th>Revenue</th><th>Profit</th><th>Margin</th><th>Filing</th><th>Filing status</th><th>Data quality</th></tr></thead><tbody>
      {data.map(p => <tr key={p.year}><td>{p.label}</td><td>{money(p.revenue,unit)}</td><td>{money(p.profit,unit)}</td><td>{percent(p.margin)}</td><td>{p.id || '—'}</td><td>{p.filingStatus}</td><td>{financialStatus(p)}</td></tr>)}
    </tbody></table></div>}
  </section>;
}
