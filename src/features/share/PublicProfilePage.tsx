import { useEffect, useState } from 'react';
import { ApiError } from '../../lib/api';
import { safeUrl } from '../tracker/logic';
import { fetchPublic } from './publishApi';
import type { PublicView } from './publishApi';

type State = { status: 'loading' } | { status: 'missing' } | { status: 'error'; message: string } | { status: 'ready'; view: PublicView };

const looksLikeEmail = (v: string) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v);

function setRobots(noindex: boolean) {
  let tag = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
  if (!tag) {
    tag = document.createElement('meta');
    tag.name = 'robots';
    document.head.appendChild(tag);
  }
  tag.content = noindex ? 'noindex, nofollow' : 'index, follow';
}

export function PublicProfilePage({ slug }: { slug: string }) {
  const [state, setState] = useState<State>({ status: 'loading' });

  useEffect(() => {
    let alive = true;
    setRobots(true); // safe default until we know what the owner chose
    fetchPublic(slug)
      .then((view) => {
        if (!alive) return;
        setState({ status: 'ready', view });
        document.title = view.name ? `${view.name} | Portfolio` : 'Portfolio';
        setRobots(!view.indexable);
      })
      .catch((e) => {
        if (!alive) return;
        setState(e instanceof ApiError && e.status === 404 ? { status: 'missing' } : { status: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
      });
    return () => {
      alive = false;
    };
  }, [slug]);

  if (state.status === 'loading') return <p className="loading" role="status">Loading…</p>;
  if (state.status !== 'ready') {
    return (
      <main className="welcome">
        <div className="card">
          <h2>{state.status === 'missing' ? 'This page is not available' : 'Could not load this page'}</h2>
          <p className="hint">{state.status === 'missing' ? 'The link may be wrong, or the owner has made it private.' : state.message}</p>
          <a className="btn linkbtn" href="/">
            Go to TailorCV
          </a>
        </div>
      </main>
    );
  }

  const v = state.view;
  const linkedin = safeUrl(v.linkedin);
  const github = safeUrl(v.github);

  return (
    <main className="pub">
      <header className="pub-hero">
        <h1>{v.name || 'Portfolio'}</h1>
        {v.location && <p className="pub-loc">{v.location}</p>}
        {v.summary && <p className="pub-summary">{v.summary}</p>}
        <div className="pub-links">
          {v.email && (looksLikeEmail(v.email) ? <a href={`mailto:${v.email}`}>{v.email}</a> : <span>{v.email}</span>)}
          {v.phone && <a href={`tel:${v.phone.replace(/[^+\d]/g, '')}`}>{v.phone}</a>}
          {linkedin && (
            <a href={linkedin} target="_blank" rel="noopener noreferrer">
              LinkedIn
            </a>
          )}
          {github && (
            <a href={github} target="_blank" rel="noopener noreferrer">
              GitHub
            </a>
          )}
          <button className="btn ghost no-print" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
        </div>
      </header>

      {v.skills.length > 0 && (
        <section className="pub-sec">
          <h2>Skills</h2>
          <div className="chips">
            {v.skills.map((s) => (
              <span className="chip" key={s}>
                {s}
              </span>
            ))}
          </div>
        </section>
      )}

      {v.projects.length > 0 && (
        <section className="pub-sec">
          <h2>Projects</h2>
          {v.projects.map((p) => (
            <article className="pub-item" key={p.name}>
              <div className="pub-head">
                <h3>{p.name}</h3>
                {p.stack && <span className="muted">{p.stack}</span>}
              </div>
              <ul>
                {p.bullets.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            </article>
          ))}
        </section>
      )}

      {v.education.length > 0 && (
        <section className="pub-sec">
          <h2>Education</h2>
          {v.education.map((e) => (
            <article className="pub-item" key={`${e.institution}-${e.degree}`}>
              <div className="pub-head">
                <h3>{e.institution}</h3>
                {e.period && <span className="muted">{e.period}</span>}
              </div>
              {e.degree && <p>{e.degree}</p>}
            </article>
          ))}
        </section>
      )}

      {v.certificates.length > 0 && (
        <section className="pub-sec">
          <h2>Training and certifications</h2>
          <p>{v.certificates.join(' • ')}</p>
        </section>
      )}

      <footer className="pub-foot no-print">
        Made with <a href="/">TailorCV</a>, a tool that builds a CV for each job from your own facts.
      </footer>
    </main>
  );
}
