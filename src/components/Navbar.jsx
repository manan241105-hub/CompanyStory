import React, { useLayoutEffect, useRef, useState } from 'react';
import { Layers3, Menu, X } from 'lucide-react';
import { activeSection, navigationOffset, scrollTarget } from '../utils/navigation.js';

const sections = [['overview','Overview'],['financials','Financials'],['timeline','Timeline'],['quality','Data Quality'],['filings','Filings']];

export function Navbar({ ready }) {
  const [active, setActive] = useState('overview');
  const [open, setOpen] = useState(false);
  const header = useRef(null);
  const pending = useRef(null);
  const go = (id, behavior) => {
    const element = document.getElementById(id);
    if (!element) return;
    const offset = navigationOffset(header.current?.getBoundingClientRect().height || 68);
    const top = id === 'overview' ? 0 : scrollTarget(element.getBoundingClientRect().top, window.scrollY, offset, document.documentElement.scrollHeight, window.innerHeight);
    pending.current = { id, top, started:Date.now() };
    setActive(id);
    window.scrollTo({ top, behavior });
  };
  useLayoutEffect(() => {
    if (!ready) return;
    let frame = 0, settle = 0;
    const measure = () => {
      const offset = navigationOffset(header.current?.getBoundingClientRect().height || 68);
      document.documentElement.style.setProperty('--nav-offset', offset + 'px');
      return offset;
    };
    const update = () => {
      frame = 0;
      const offset = measure();
      const lock = pending.current;
      if (lock) {
        if (Math.abs(window.scrollY - lock.top) <= 4) {
          setActive(lock.id);
          return;
        }
        if (Date.now() - lock.started < 2000) return;
        pending.current = null;
      }
      const positions = sections.map(([id]) => ({ id, top:document.getElementById(id)?.getBoundingClientRect().top ?? Infinity }));
      setActive(activeSection(positions, offset, window.scrollY, document.documentElement.scrollHeight, window.innerHeight));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const onScroll = () => {
      schedule();
      clearTimeout(settle);
      settle = setTimeout(() => { if (pending.current && Math.abs(window.scrollY - pending.current.top) > 4) pending.current = null; schedule(); }, 180);
    };
    const cancel = () => { pending.current = null; schedule(); };
    const key = e => { if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(e.key)) cancel(); };
    const hashChanged = () => {
      const id = location.hash.slice(1);
      if (sections.some(([key]) => key === id)) go(id, 'instant');
      else { pending.current = null; schedule(); }
    };
    measure();
    const observer = new ResizeObserver(() => {
      measure();
      if (pending.current) {
        const id = pending.current.id;
        const element = document.getElementById(id);
        if (element) {
          const top = id === 'overview' ? 0 : scrollTarget(element.getBoundingClientRect().top, window.scrollY, measure(), document.documentElement.scrollHeight, window.innerHeight);
          if (Math.abs(top - pending.current.top) > 4) go(id, 'instant');
        }
      }
      schedule();
    });
    observer.observe(header.current);
    observer.observe(document.querySelector('main'));
    window.addEventListener('scroll', onScroll, { passive:true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', hashChanged);
    window.addEventListener('wheel', cancel, { passive:true });
    window.addEventListener('touchstart', cancel, { passive:true });
    window.addEventListener('keydown', key);
    if (location.hash) hashChanged(); else schedule();
    return () => {
      cancelAnimationFrame(frame); clearTimeout(settle); observer.disconnect();
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', hashChanged); window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel); window.removeEventListener('keydown', key);
    };
  }, [ready]);
  const navigate = (event, id) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault(); setOpen(false); setActive(id);
    if (!ready) return;
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    go(id, matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth');
  };
  return <header className="topbar" ref={header}>
    <div className="nav-inner">
      <a className="brand" href="#overview" onClick={e => navigate(e, 'overview')} aria-label="Company Story home">
        <span className="brand-mark"><Layers3 size={23} strokeWidth={2.3}/></span>
        <span>Company <span className="brand-light">Story</span></span>
      </a>
      <nav className={open ? 'nav-links open' : 'nav-links'} aria-label="Main navigation">
        {sections.map(([id, label]) => <a key={id} href={'#' + id} className={active === id ? 'active' : ''} aria-current={active === id ? 'location' : undefined} onClick={e => navigate(e, id)}>{label}</a>)}
      </nav>
      <div className="workspace-tag"><span className="live-dot"/> Filing workspace</div>
      <button className="menu-toggle" aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22}/> : <Menu size={22}/>}</button>
    </div>
  </header>;
}
