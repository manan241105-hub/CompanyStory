import React, { useState } from 'react';
import { ChevronRight, Search } from 'lucide-react';
import { displayDate } from '../utils/format.js';
import { explain } from '../utils/process.js';
import { displayStatus } from './status.js';

export function FilingTable({ model, onSelect }) {
  const [query,setQuery] = useState(''), [form,setForm] = useState('all'), [year,setYear] = useState('all'), [order,setOrder] = useState('desc'), [view,setView] = useState('processed');
  const forms = [...new Set(model.records.map(r => r.raw.form).filter(Boolean))].sort();
  const years = [...new Set(model.records.map(r => r.raw.financial_year).filter(Boolean))].sort().reverse();
  const rows = (view === 'raw' ? model.records : model.processed).filter(r => {
    const text = (JSON.stringify(r.raw) + ' ' + explain(r)).toLowerCase();
    return text.includes(query.toLowerCase().trim()) && (form === 'all' || r.raw.form === form) && (year === 'all' || r.raw.financial_year === year);
  }).sort((a,b) => {
    if (!a.date) return b.date ? 1 : a.index-b.index;
    if (!b.date) return -1;
    return (order === 'asc' ? 1 : -1) * a.date.localeCompare(b.date) || a.index-b.index;
  });
  const clear = () => { setQuery(''); setForm('all'); setYear('all'); setOrder('desc'); };
  return <section id="filings" className="content-section">
    <div className="section-heading"><div><div className="small-label">SOURCE RECORDS</div><h2>Filing history</h2><p>Search the source documents and inspect original records.</p></div>
      <div className="segmented" aria-label="Record view">{[['processed','Processed'],['raw','Raw records']].map(([v,l]) => <button key={v} aria-pressed={view === v} className={view === v ? 'selected' : ''} onClick={() => setView(v)}>{l}</button>)}</div></div>
    <div className="filings-panel surface">
      <div className="filing-filters">
        <label className="search-field"><Search size={17}/><input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search filings" aria-label="Search filings"/></label>
        <select value={form} onChange={e => setForm(e.target.value)} aria-label="Filter filing type"><option value="all">All filing types</option>{forms.map(f => <option key={f}>{f}</option>)}</select>
        <select value={year} onChange={e => setYear(e.target.value)} aria-label="Filter financial year"><option value="all">All financial years</option>{years.map(y => <option key={y}>{y}</option>)}</select>
        <select value={order} onChange={e => setOrder(e.target.value)} aria-label="Sort by filing date"><option value="desc">Newest first</option><option value="asc">Oldest first</option></select>
        <button className="text-button" onClick={clear}>Clear filters</button>
      </div>
      <div className="result-count" aria-live="polite">{rows.length} {rows.length === 1 ? 'record' : 'records'} found</div>
      <div className="table-wrap"><table className="filing-table"><thead><tr><th>Filing ID</th><th>Filing type</th><th>Filed on</th><th>Financial year</th><th>Key information</th><th>Status</th><th>Details</th></tr></thead>
        <tbody>{rows.map(r => <tr key={r.index}><td className="id-cell">{r.raw.id || 'Unavailable'}</td><td>{r.raw.form || 'Unknown'}</td><td>{displayDate(r.date)}</td><td>{r.raw.financial_year || '—'}</td><td className="info-cell">{explain(r)}</td><td><span className={'badge ' + (displayStatus(r) === 'Needs Verification' ? 'warning' : r.status === 'Included' ? 'resolved' : 'revised')}>{displayStatus(r)}</span></td>
          <td><button className="icon-button" onClick={() => onSelect(r)} aria-label={'View filing ' + r.raw.id}><ChevronRight size={17}/></button></td></tr>)}</tbody></table></div>
      {!rows.length && <p className="empty">No filings match your filters. Try clearing them.</p>}
    </div>
  </section>;
}
