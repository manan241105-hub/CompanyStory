import React, { useEffect, useRef } from 'react';
import { AlertCircle, X } from 'lucide-react';
import { displayDate, money, toRupees } from '../utils/format.js';
import { explain } from '../utils/process.js';
import { displayStatus } from './status.js';

export function FilingDetails({ record, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus = document.activeElement;
    if (record && !dialog.open) dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus({ preventScroll:true });
    };
  }, [record]);
  if (!record) return null;
  const r = record.raw;
  const financial = r.form === 'Accounts';
  return <dialog ref={ref} className="detail-dialog" onClose={onClose} onClick={e => { if (e.target === e.currentTarget) ref.current.close(); }} aria-labelledby="detail-title">
    <div className="dialog-head"><div><div className="small-label">FILING DETAILS</div><h2 id="detail-title">{r.id || 'Unknown filing'}</h2></div><button className="icon-button" onClick={() => ref.current.close()} aria-label="Close details"><X size={20}/></button></div>
    <div className="dialog-body"><span className={'badge ' + (displayStatus(record) === 'Needs Verification' ? 'warning' : 'revised')}>{displayStatus(record)}</span><p>{explain(record)}</p>
      <dl><div><dt>Filing type</dt><dd>{r.form || 'Unavailable'}</dd></div><div><dt>Filed on</dt><dd>{displayDate(r.filed)}</dd></div><div><dt>Financial year</dt><dd>{r.financial_year || 'Not applicable'}</dd></div>
        {financial && <><div><dt>Original unit</dt><dd>{r.unit || 'Unavailable'}</dd></div><div><dt>Revenue in rupees</dt><dd>{money(toRupees(r.revenue, r.unit || null), 'rupees')}</dd></div><div><dt>Profit in rupees</dt><dd>{money(toRupees(r.profit, r.unit || null), 'rupees')}</dd></div></>}
      </dl>
      {record.warnings.map((w,i) => <div className="detail-warning" key={i}><AlertCircle size={16}/><span><strong>{w.title}</strong><br/>{w.action}</span></div>)}
      <h3>Original JSON</h3><pre>{JSON.stringify(r,null,2)}</pre>
    </div>
  </dialog>;
}
