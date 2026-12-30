import React, { useEffect, useState } from 'react';
import { AlertTriangle, ShieldCheck, ChevronDown, ChevronRight } from 'lucide-react';
import { displayDate } from '../utils/format.js';
import { issueTitle } from './status.js';

const priority = ['Needs Verification','Missing Data','Revised','Resolved','Normalised'];
const quantity = (n, singular, plural) => n + ' ' + (n === 1 ? singular : plural);

export function Quality({ model, onSelect, focusedIssue }) {
  const [highlight, setHighlight] = useState(null);
  useEffect(() => {
    if (!focusedIssue) return;
    const issue = document.getElementById('quality-' + model.issues.findIndex(i => i.key === focusedIssue.key));
    if (!issue) return;
    issue.open = true;
    setHighlight(focusedIssue.key);
    issue.scrollIntoView({ behavior:matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block:'start' });
    issue.querySelector('summary')?.focus({ preventScroll:true });
    const timer = setTimeout(() => setHighlight(null), 3000);
    return () => clearTimeout(timer);
  }, [focusedIssue, model]);
  const c = model.counts;
  const stats = [['Raw filings',c.raw],['Unique IDs',c.unique],['Duplicates excluded',c.duplicates],['Revised accounts',c.revised],['Missing years',c.missing],['To verify',c.verify]];
  const issues = [...model.issues].sort((a,b) => priority.indexOf(a.status) - priority.indexOf(b.status));
  return <section id="quality" className="content-section">
    <div className="section-heading"><div><div className="small-label">DATA INTEGRITY</div><h2>Data quality & transparency</h2><p>How incomplete, revised and unusual records were handled.</p></div></div>
    <p className="quality-summary">{quantity(c.raw,'filing','filings')} reviewed. {quantity(c.duplicates,'duplicate excluded','duplicates excluded')}, {quantity(c.missing,'financial year missing','financial years missing')}, and {quantity(c.verify,'issue requires','issues require')} verification.</p>
    <div className="quality-stats surface">{stats.map(([label,value]) => <div key={label}><strong>{value}</strong><span>{label}</span></div>)}</div>
    <div className="issue-list">{issues.map(issue => <details id={'quality-' + model.issues.indexOf(issue)} className={'issue surface ' + (issue.status === 'Needs Verification' ? 'issue-warning ' : '') + (highlight === issue.key ? 'issue-highlight' : '')} key={issue.key}>
      <summary><span className={'issue-icon ' + (issue.status === 'Needs Verification' ? 'amber' : 'blue')}>{issue.status === 'Needs Verification' ? <AlertTriangle size={18}/> : <ShieldCheck size={18}/>}</span>
        <span className="issue-title">{issueTitle(issue.title)}<small>{issue.year ? 'FY ' + issue.year : 'Filing level'}{issue.ids.length > 0 && ' · ' + issue.ids.join(', ')}</small></span>
        <span className={'badge ' + (issue.status === 'Needs Verification' ? 'warning' : 'resolved')}>{issue.status}</span><ChevronDown className="details-chevron" size={17}/></summary>
      <div className="issue-body"><p><strong>Why it matters</strong> {issue.explanation}</p><p><strong>What was found</strong> {issue.original || 'Unavailable'}</p><p><strong>How it was handled</strong> {issue.action}</p>
        {!!issue.recordIndexes.length && <div className="related">Original filings {issue.recordIndexes.map(index => {
          const r = model.records[index];
          return <button key={index} className="text-button" onClick={() => onSelect(r)}>{r.raw.id} · {r.raw.filed} {r.status === 'Duplicate' && '(duplicate)'} <ChevronRight size={13}/></button>;
        })}</div>}</div>
    </details>)}</div>
  </section>;
}
