import React from 'react';
import { Building2, ChevronRight, FileText, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { displayDate, money, number } from '../utils/format.js';
import { storyParagraphs } from '../utils/storyGenerator.js';
import { FinancialCards } from './FinancialCards.jsx';

function ProfileDetails({ model }) {
  const { incorporation, founders, directors, series } = model;
  const coverage = series.length ? series[0].label + ' to ' + series.at(-1).label : 'Unavailable';
  return <>
    <div className="profile-grid">
      <div><span>Incorporated</span><strong>{displayDate(incorporation?.filed)}</strong></div>
      <div><span>Initial capital</span><strong>{money(incorporation?.capital_inr)}</strong></div>
      <div><span>Financial coverage</span><strong>{coverage}</strong></div>
      <div><span>Raw filings</span><strong>{number(model.counts.raw, 0)} records</strong></div>
    </div>
    <div className="director-row"><Users size={16}/><div><span>Founding directors</span><strong>{founders.join(', ') || 'Unavailable'}</strong></div></div>
    <div className="director-row"><Users size={16}/><div><span>Latest known directors</span><strong>{directors.join(', ') || 'Unavailable'}</strong></div></div>
  </>;
}
function StoryText({ text }) {
  return <p>{text.split(/(₹[\d,.]+(?: (?:lakh|crore|Cr|L))?)/g).map((part,i) => part.startsWith('₹') ? <strong key={i}>{part}</strong> : part)}</p>;
}
export function Overview({ model }) {
  return <section id="overview" className="overview-section">
    <div className="page-heading company-intro">
      <div><div className="eyebrow"><span className="eyebrow-line"/> COMPANY OVERVIEW</div>
        <h1>{model.company}</h1>
        <p className="subheading">A clear view of the company’s financial filing journey.</p>
        <div className="fiction-note"><ShieldCheck size={14}/> This dashboard uses fictional company and financial data.</div></div>
      <a className="outline-button heading-link" href="#filings"><FileText size={16}/> Browse filings <ChevronRight size={15}/></a>
    </div>
    <div className="section-heading compact"><div><div className="small-label">AT A GLANCE</div><h2>Financial snapshot</h2></div></div>
    <FinancialCards model={model}/>
    <div className="overview-grid">
      <article className="company-card desktop-profile surface">
        <div className="company-heading"><span className="company-icon"><Building2 size={26}/></span>
          <div><div className="small-label">COMPANY DETAILS</div><h2>Company profile</h2></div></div>
        <ProfileDetails model={model}/>
      </article>
      <article className="story-card">
        <div className="story-label"><span className="story-icon"><Sparkles size={18}/></span><span>THE COMPANY STORY</span></div>
        <h2>In one minute</h2>
        {storyParagraphs(model).map((text,i) => <StoryText key={i} text={text}/>)}
        <a href="#timeline" className="story-link">Explore the journey <ChevronRight size={16}/></a>
      </article>
    </div>
    <details className="mobile-profile surface"><summary>Company profile details</summary>
      <ProfileDetails model={model}/>
      <div className="fiction-note"><ShieldCheck size={14}/> This dashboard uses fictional company and financial data.</div>
    </details>
  </section>;
}
