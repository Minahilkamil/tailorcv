import { useEffect, useMemo, useRef, useState } from 'react';
import type { CvMode, Profile, Project } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { CvDocument } from './CvDocument';
import { MODE_LABEL } from './buildSelection';
import { JdPanel } from '../jd/JdPanel';
import { analyzeJd } from '../jd/analyzeJd';
import { fetchAiInfo, fetchAiKeywords, mergeKeywords } from '../jd/aiKeywords';
import type { AiInfo, AiState } from '../jd/aiKeywords';
import { selectForJob } from '../jd/selectContent';
import type { Selection } from '../jd/selectContent';
import { computeMatch } from '../jd/matchProfile';
import { SaveToTracker } from './SaveToTracker';
import type { SaveForm } from './SaveToTracker';
import type { NewApplication } from '../../types/application';
import { addDays, todayISO } from '../../lib/dates';
import { printAsPdf } from '../../lib/printPdf';
import { isDemo } from '../../lib/mode';
import { SAMPLE_JD } from '../../data/sampleJd';
import { FOLLOW_UP_DAYS } from '../tracker/logic';

const A4_HEIGHT_PX = (297 * 96) / 25.4;

interface Props {
  profile: Profile;
  onSaveApplication: (a: NewApplication) => void;
  onOpenTracker: () => void;
}

export function CvPage({ profile, onSaveApplication, onOpenTracker }: Props) {
  const [jdText, setJdText] = useState('');
  const [keywords, setKeywords] = useState<JdKeyword[] | null>(null);
  const [reason, setReason] = useState('');
  const [mode, setMode] = useState<CvMode>('tech');
  const [sel, setSel] = useState<Selection>(() => selectForJob(profile, 'tech', []));
  const [pages, setPages] = useState(1);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [ai, setAi] = useState<AiState>({ status: 'idle' });
  const [aiInfo, setAiInfo] = useState<AiInfo | null>(null);
  const paperRef = useRef<HTMLElement>(null);

  const match = useMemo(() => computeMatch(profile, keywords ?? []), [profile, keywords]);

  useEffect(() => {
    fetchAiInfo()
      .then(setAiInfo)
      .catch(() => setAiInfo({ enabled: false, daily_limit: 0, used_today: 0 }));
  }, []);

  useEffect(() => {
    const el = paperRef.current;
    if (!el) return;
    const measure = () => setPages(Math.max(1, Math.ceil((el.scrollHeight - 2) / A4_HEIGHT_PX)));
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const tailor = () => {
    const a = analyzeJd(jdText);
    setKeywords(a.keywords);
    setReason(a.reason);
    setMode(a.mode);
    setSel(selectForJob(profile, a.mode, a.keywords));
  };

  const improveWithAi = async () => {
    setAi({ status: 'loading' });
    try {
      const result = await fetchAiKeywords(jdText);
      const merged = mergeKeywords(result.keywords, keywords ?? analyzeJd(jdText).keywords);
      setKeywords(merged);
      setMode(result.mode);
      setReason(result.cached ? 'AI (saved earlier result) read the job ad.' : 'AI read the job ad.');
      setSel(selectForJob(profile, result.mode, merged));
      setAi({ status: 'done' });
      fetchAiInfo().then(setAiInfo).catch(() => undefined);
    } catch (e) {
      setAi({ status: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
    }
  };

  const changeKeywords = (next: JdKeyword[]) => {
    setKeywords(next);
    setSel(selectForJob(profile, mode, next));
  };

  const changeMode = (m: CvMode) => {
    setMode(m);
    setSel(selectForJob(profile, m, keywords ?? []));
  };

  const toggleBullet = (id: string) =>
    setSel((s) => ({ ...s, bulletIds: s.bulletIds.includes(id) ? s.bulletIds.filter((x) => x !== id) : [...s.bulletIds, id] }));

  const toggleProject = (p: Project) => {
    const all = p.bullets.map((b) => b.id);
    setSel((s) => {
      const on = all.some((id) => s.bulletIds.includes(id));
      return { ...s, bulletIds: on ? s.bulletIds.filter((id) => !all.includes(id)) : [...s.bulletIds, ...all] };
    });
  };

  const downloadPdf = () => printAsPdf(profile.personal.fullName);

  const firstLine = jdText.split(/\r?\n/).map((l) => l.trim()).find(Boolean) ?? '';
  const suggestedRole = firstLine.length <= 70 ? firstLine : '';

  const saveApplication = (f: SaveForm) => {
    const today = todayISO();
    const applied = f.status === 'applied';
    onSaveApplication({
      company: f.company,
      role: f.role,
      link: f.link,
      status: f.status,
      appliedAt: applied ? today : '',
      followUpAt: applied ? addDays(today, FOLLOW_UP_DAYS) : null,
      notes: '',
      jdText,
      matchScore: match.score,
      gaps: match.items.filter((i) => i.evidence === 'none').map((i) => i.keyword.name),
      // A frozen copy: later profile edits must not change what was actually sent.
      cv: { profile: structuredClone(profile), selection: { mode, bulletIds: sel.bulletIds, skillOrder: sel.skillOrder, projectOrder: sel.projectOrder } },
    });
  };

  const hasPlaceholders = JSON.stringify(profile).includes('[edit:');

  return (
    <div className="cv-layout">
      <aside className="card cv-controls no-print">
        <h2>Tailor to a job</h2>
        {isDemo() && !jdText && (
          <button className="btn ghost" style={{ marginBottom: 10 }} onClick={() => setJdText(SAMPLE_JD)}>
            Use a sample job ad
          </button>
        )}
        <JdPanel text={jdText} onText={setJdText} onTailor={tailor} keywords={keywords} onKeywords={changeKeywords} match={match} reason={reason} onAi={improveWithAi} ai={ai} aiInfo={aiInfo} />

        <hr className="sep" />
        <h2>CV</h2>
        <button className="btn" onClick={downloadPdf}>
          Download PDF
        </button>
        <p className="hint" style={{ marginTop: 8 }}>
          In the print window choose "Save as PDF", paper A4, margins "None" and turn off "Headers and footers".
        </p>

        <p className={pages === 1 ? 'fit ok' : 'fit warn'} role="status">
          {pages === 1 ? 'Fits on 1 page' : `Runs to ${pages} pages. Remove a bullet or switch mode.`}
        </p>
        {hasPlaceholders && <p className="warnbox">Some profile text still says [edit: …]. Fix it in Profile before you send this CV.</p>}

        <SaveToTracker suggestedRole={suggestedRole} onSave={saveApplication} onOpenTracker={onOpenTracker} />

        <p className="hint">Click any bullet on the CV to remove it. Hover a checkbox below to find its bullet.</p>

        <fieldset>
          <legend>CV mode</legend>
          {(Object.keys(MODE_LABEL) as CvMode[]).map((m) => (
            <label className="mode" key={m}>
              <input type="radio" name="mode" checked={mode === m} onChange={() => changeMode(m)} />
              {MODE_LABEL[m]}
            </label>
          ))}
        </fieldset>

        <fieldset>
          <legend>Projects and bullets to show</legend>
          {profile.projects.map((p) => (
            <div key={p.id}>
              <label className="pick project">
                <input type="checkbox" checked={p.bullets.some((b) => sel.bulletIds.includes(b.id))} onChange={() => toggleProject(p)} />
                {p.name}
              </label>
              {p.bullets.map((b) => (
                <label className="pick bullet" key={b.id} onMouseEnter={() => setHoverId(b.id)} onMouseLeave={() => setHoverId(null)}>
                  <input
                    type="checkbox"
                    checked={sel.bulletIds.includes(b.id)}
                    onChange={() => toggleBullet(b.id)}
                    onFocus={() => setHoverId(b.id)}
                    onBlur={() => setHoverId(null)}
                  />
                  <span>
                    {b.text.length > 70 ? `${b.text.slice(0, 70)}…` : b.text}
                    {sel.why[b.id] && <small className="why">Matches: {sel.why[b.id].join(', ')}</small>}
                  </span>
                </label>
              ))}
            </div>
          ))}
        </fieldset>
        <button className="btn ghost" style={{ marginTop: 12 }} onClick={() => setSel(selectForJob(profile, mode, keywords ?? []))}>
          Reset selection
        </button>
      </aside>

      <div className="cv-stage">
        <CvDocument
          ref={paperRef}
          profile={profile}
          selection={{ mode, bulletIds: sel.bulletIds, skillOrder: sel.skillOrder, projectOrder: sel.projectOrder }}
          highlightId={hoverId}
          onBulletClick={toggleBullet}
        />
      </div>
    </div>
  );
}
