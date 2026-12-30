import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Navbar, Overview, Financials, Timeline, Quality, FilingTable, FilingDetails, Footer } from './components.jsx';
import { processFilings } from './utils/process.js';
import './index.css';

function App() {
  const [model, setModel] = useState(null);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);
  const [focusedIssue, setFocusedIssue] = useState(null);
  useEffect(() => {
    const controller = new AbortController();
    fetch(import.meta.env.BASE_URL + 'filings.json', { signal: controller.signal })
      .then(response => { if (!response.ok) throw new Error('Unable to load filings (' + response.status + ').'); return response.json(); })
      .then(data => setModel(processFilings(data)))
      .catch(err => { if (err.name !== 'AbortError') setError(err.message || 'Unable to load filings.'); });
    return () => controller.abort();
  }, []);
  return <><Navbar ready={Boolean(model)}/><main className="main-container">
    {error ? <div className="surface state" role="alert"><h1>Unable to load company filings</h1><p>{error}</p><button className="outline-button" onClick={() => location.reload()}>Try again</button></div>
      : !model ? <div className="surface state" role="status">Loading company filings…</div>
      : <><Overview model={model}/><Financials model={model} onIssue={key => setFocusedIssue({ key })}/><Timeline model={model} onSelect={setSelected} onIssue={key => setFocusedIssue({ key })}/><Quality model={model} onSelect={setSelected} focusedIssue={focusedIssue}/><FilingTable model={model} onSelect={setSelected}/><Footer/></>}
  </main>{selected && <FilingDetails record={selected} onClose={() => setSelected(null)}/>}</>;
}
const root = import.meta.hot?.data.root || createRoot(document.getElementById('root'));
if (import.meta.hot) import.meta.hot.data.root = root;
root.render(<App/>);
