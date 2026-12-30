import React, { useState } from 'react';
import { BarChart3, ClipboardList, Users, Landmark, Wallet, Building2, Clock3, ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react';
import { displayDate } from '../utils/format.js';
import { category, explain } from '../utils/process.js';
import { timelineMilestones, timelineWarnings } from '../utils/storyGenerator.js';
import { displayStatus } from './status.js';

function WarningLink({ issue, onIssue }) {
  return <button className="badge warning warning-link" onClick={() => onIssue(issue.key)}><AlertTriangle size={13}/> Needs Verification</button>;
}

function eventIcon(form) {
  return form === 'Accounts' ? BarChart3 : form === 'Annual return' ? ClipboardList : form?.startsWith('Director') ? Users : form?.startsWith('Loan') ? Landmark : form === 'Share allotment' ? Wallet : Building2;
}
export function Timeline({ model, onSelect, onIssue }) {
  const [filter,setFilter] = useState('All Events');
  const [order,setOrder] = useState('newest');
  const [expanded,setExpanded] = useState(null);
  const filtered = model.processed.filter(r => filter === 'All Events' || category(r.raw.form) === filter);
  const groups = new Map();
  for (const r of filtered) {
    const year = r.date?.slice(0,4) || 'Undated';
    if (!groups.has(year)) groups.set(year, []);
    groups.get(year).push(r);
  }
  const years = [...groups.keys()].sort((a,b) => a === 'Undated' ? 1 : b === 'Undated' ? -1 : order === 'newest' ? b.localeCompare(a) : a.localeCompare(b));
  const isOpen = year => expanded ? expanded.has(year) : year === years[0];
  const toggle = year => {
    const next = new Set(years.filter(isOpen));
    if (next.has(year)) next.delete(year); else next.add(year);
    setExpanded(next);
  };
  return <section id="timeline" className="content-section">
    <div className="section-heading"><div><div className="small-label">FILING CHRONOLOGY</div><h2>Company journey</h2><p>Explore milestones by filing year.</p></div>
      <div className="timeline-controls"><button className="outline-button" onClick={() => setExpanded(new Set(years))}>Expand all</button>
        <button className="outline-button" onClick={() => setExpanded(new Set())}>Collapse all</button>
        <select aria-label="Timeline order" value={order} onChange={e => { setOrder(e.target.value); setExpanded(null); }}><option value="newest">Newest first</option><option value="oldest">Oldest first</option></select></div></div>
    <div className="filter-chips" aria-label="Timeline filters">{['All Events','Financial','Management','Funding and Loans','Annual Returns'].map(f => <button className={filter === f ? 'chip selected' : 'chip'} aria-pressed={filter === f} key={f} onClick={() => { setFilter(f); setExpanded(null); }}>{f}</button>)}</div>
    <div className="timeline-list surface">{years.map(year => {
      const events = groups.get(year), milestones = timelineMilestones(events, model);
      const warnings = timelineWarnings(events);
      return <div className="year-group" key={year}>
        <button className="year-toggle" aria-expanded={isOpen(year)} onClick={() => toggle(year)}>
          <span className="year-label"><Clock3 size={17}/> {year}</span>
          <span className="year-milestones">{milestones.join(' · ') || 'Filings submitted'}</span>
          <span className="year-count">{events.length} {events.length === 1 ? 'filing' : 'filings'} <ChevronDown size={16}/></span>
        </button>
        {!isOpen(year) && warnings.length > 0 && <div className="timeline-warnings">{warnings.map(w =>
          <div className="timeline-warning-row" key={w.index + '|' + w.key}><span>{w.text}</span><WarningLink issue={w} onIssue={onIssue}/></div>
        )}</div>}
        {isOpen(year) && <div className="event-list">{events.map(r => {
          const Icon = eventIcon(r.raw.form);
          const loanWarnings = timelineWarnings([r]);
          return <div className="event" key={r.index}><span className="event-icon"><Icon size={16}/></span>
            <button className="event-content event-open" onClick={() => onSelect(r)}>
              <span className="event-title">{loanWarnings[0]?.text || (r.status === 'Revised' ? 'Revised accounts' : r.raw.form || 'Filing')} {r.status === 'Superseded' && <span className="badge revised">{displayStatus(r)}</span>}</span>
              <span className="event-meta">Filed {displayDate(r.date)}{r.raw.financial_year && ' · FY ' + r.raw.financial_year} · {r.raw.id}</span>
              <span className="event-description">{loanWarnings.length ? 'The filing chronology needs verification.' : explain(r)}</span>
            </button>
            <div className="event-actions">{r.warnings.filter(w => w.status === 'Needs Verification').map(w =>
              <WarningLink key={w.key} issue={w} onIssue={onIssue}/>)}
              <button className="icon-button" onClick={() => onSelect(r)} aria-label={'View filing ' + r.raw.id}><ChevronRight size={18}/></button>
            </div></div>;
        })}</div>}
      </div>;
    })}
    {!years.length && <p className="empty">No filings match this category.</p>}</div>
  </section>;
}
