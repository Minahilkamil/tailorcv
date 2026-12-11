import { useState } from 'react';
import type { JdKeyword } from '../../types/jd';
import type { MatchResult } from './matchProfile';
import { canonicalName } from './matching';
import type { AiInfo, AiState } from './aiKeywords';

interface Props {
  text: string;
  onText: (t: string) => void;
  onTailor: () => void;
  keywords: JdKeyword[] | null;
  onKeywords: (k: JdKeyword[]) => void;
  match: MatchResult;
  reason: string;
  onAi: () => void;
  ai: AiState;
  aiInfo: AiInfo | null;
}

export function JdPanel({ text, onText, onTailor, keywords, onKeywords, match, reason, onAi, ai, aiInfo }: Props) {
  const [draft, setDraft] = useState('');
  const list = keywords ?? [];

  const evidenceOf = (name: string) => match.items.find((i) => i.keyword.name === name)?.evidence ?? 'none';
  const toggle = (name: string) => onKeywords(list.map((k) => (k.name === name ? { ...k, importance: k.importance === 'must' ? 'nice' : 'must' } : k)));
  const remove = (name: string) => onKeywords(list.filter((k) => k.name !== name));
  const add = () => {
    const name = canonicalName(draft);
    setDraft('');
    if (!name || list.some((k) => k.name.toLowerCase() === name.toLowerCase())) return;
    onKeywords([...list, { name, importance: 'must', soft: false, custom: true }]);
  };

  const group = (importance: JdKeyword['importance'], title: string) => {
    const items = list.filter((k) => k.importance === importance);
    if (items.length === 0) return null;
    return (
      <div className="kwgroup">
        <h3>{title}</h3>
        <div className="kws">
          {items.map((k) => {
            const ev = evidenceOf(k.name);
            const cls = ev === 'none' ? 'gap' : ev === 'skills' ? 'weak' : 'ok';
            return (
              <span key={k.name} className={`kw ${cls}`}>
                <button type="button" className="kw-name" title="Click to switch between must-have and nice-to-have" onClick={() => toggle(k.name)}>
                  {ev === 'none' ? '✗' : ev === 'skills' ? '~' : '✓'} {k.name}
                </button>
                <button type="button" className="kw-x" aria-label={`Remove ${k.name}`} onClick={() => remove(k.name)}>
                  ×
                </button>
              </span>
            );
          })}
        </div>
      </div>
    );
  };

  const gaps = match.items.filter((i) => i.evidence === 'none').map((i) => i.keyword.name);

  return (
    <div>
      <label className="field">
        <span className="field-label">Job description</span>
        <textarea rows={7} value={text} placeholder="Paste the job ad here…" onChange={(e) => onText(e.target.value)} />
      </label>
      <div className="row">
        <button className="btn" onClick={onTailor} disabled={!text.trim()}>
          Tailor my CV
        </button>
        <button
          className="btn ghost"
          onClick={onAi}
          disabled={!text.trim() || ai.status === 'loading' || !aiInfo?.enabled || aiInfo.used_today >= aiInfo.daily_limit}
          title="Reads the job ad with AI to find skills the built-in list misses"
        >
          {ai.status === 'loading' ? 'Reading the ad…' : 'Improve with AI'}
        </button>
      </div>
      <p className="hint" style={{ marginTop: 6 }}>
        {aiInfo === null
          ? ''
          : !aiInfo.enabled
            ? 'AI is not set up on the server, so the built-in analyzer is used (see backend/README.md).'
            : `Only the job ad text is sent to the AI, never your profile. ${Math.max(0, aiInfo.daily_limit - aiInfo.used_today)} of ${aiInfo.daily_limit} AI requests left today.`}
      </p>
      {ai.status === 'error' && (
        <p className="gapnote" role="alert">
          AI did not run: {ai.message} The built-in analyzer result is still shown.
        </p>
      )}

      {keywords && (
        <div className="analysis">
          <div className="scoreline">
            <span className="score">{match.score === null ? '—' : `${match.score}%`}</span>
            <span className="hint">match with your profile</span>
          </div>
          <p className="hint">Suggested mode: {reason}</p>

          {list.length === 0 ? (
            <p className="warnbox">No known skills found in this ad. Add keywords below, or pick the mode yourself.</p>
          ) : (
            <>
              {group('must', 'Must-have')}
              {group('nice', 'Nice-to-have')}
              <p className="legend">✓ backed by your profile &nbsp; ~ listed in skills, no project shows it &nbsp; ✗ not in your profile</p>
            </>
          )}

          {gaps.length > 0 && (
            <p className="gapnote">
              Not in your profile: <strong>{gaps.join(', ')}</strong>. Only apply if you can cover these, and never add a skill you do not have.
            </p>
          )}

          <div className="row">
            <input
              value={draft}
              placeholder="Add a keyword the ad needs"
              aria-label="Add keyword"
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  add();
                }
              }}
            />
            <button type="button" className="btn ghost" onClick={add}>
              Add
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
