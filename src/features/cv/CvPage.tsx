import { useEffect, useMemo, useRef, useState } from 'react';
import type { CvMode, Profile, Project } from '../../types/profile';
import type { JdKeyword } from '../../types/jd';
import { CvDocument } from './CvDocument';
import { CvList } from './CvList';
import { MODE_LABEL } from './buildSelection';
import { JdPanel } from '../jd/JdPanel';
import { analyzeJd } from '../jd/analyzeJd';
import { fetchAiInfo, fetchAiKeywords, mergeKeywords } from '../jd/aiKeywords';
import type { AiInfo, AiState } from '../jd/aiKeywords';
import { selectForJob } from '../jd/selectContent';
import { computeMatch } from '../jd/matchProfile';
import { SaveToTracker } from './SaveToTracker';
import type { SaveForm } from './SaveToTracker';
import type { NewApplication } from '../../types/application';
import { addDays, todayISO } from '../../lib/dates';
import { printAsPdf } from '../../lib/printPdf';
import { isDemo } from '../../lib/mode';
import { SAMPLE_JD } from '../../data/sampleJd';
import { FOLLOW_UP_DAYS } from '../tracker/logic';
import type { CvStore } from './useCvs';

const A4_HEIGHT_PX = (297 * 96) / 25.4;

interface Props {
  profile: Profile;
  cvs: CvStore;
  onSaveApplication: (a: NewApplication) => void;
  onOpenTracker: () => void;
}

export function CvPage({ profile, cvs, onSaveApplication, onOpenTracker }: Props) {
  const active = cvs.active;
  const jdText = active?.jdText ?? '';
  const keywords = active?.keywords ?? null;
  const reason = active?.reason ?? '';
  const mode = active?.mode ?? 'tech';

  const [pages, setPages] = useState(1);
  const [hoverId, setHoverId] = useState<string | null>(null);
  const [ai, setAi] = useState<AiState>({ status: 'idle' });
  const [aiInfo, setAiInfo] = useState<AiInfo | null>(null);
  const paperRef = useRef<HTMLElement>(null);

  // The default pick for the current mode and keywords. A saved CV that has never been
  // customized (null bulletIds) falls back to this, so a fresh CV is never empty.
  const defaults = useMemo(() => selectForJob(profile, mode, keywords ?? []), [profile, mode, keywords]);
  const bulletIds = active?.bulletIds ?? defaults.bulletIds;
  const skillOrder = active?.skillOrder ?? defaults.skillOrder;
  const projectOrder = active?.projectOrder ?? defaults.projectOrder;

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

  const setJdText = (text: string) => cvs.updateActive({ jdText: text });

  const tailor = () => {
    const a = analyzeJd(jdText);
    const s = selectForJob(profile, a.mode, a.keywords);
    cvs.updateActive({ keywords: a.keywords, reason: a.reason, mode: a.mode, bulletIds: s.bulletIds, skillOrder: s.skillOrder, projectOrder: s.projectOrder });
  };

  const improveWithAi = async () => {
    setAi({ status: 'loading' });
    try {
      const result = await fetchAiKeywords(jdText);
      const merged = mergeKeywords(result.keywords, keywords ?? analyzeJd(jdText).keywords);
      const s = selectForJob(profile, result.mode, merged);
      cvs.updateActive({
        keywords: merged,
        mode: result.mode,
        reason: result.cached ? 'AI (saved earlier result) read the job ad.' : 'AI read the job ad.',
        bulletIds: s.bulletIds,
        skillOrder: s.skillOrder,
        projectOrder: s.projectOrder,
      });
      setAi({ status: 'done' });
      fetchAiInfo().then(setAiInfo).catch(() => undefined);
    } catch (e) {
      setAi({ status: 'error', message: e instanceof Error ? e.message : 'Something went wrong.' });
    }
  };

  const changeKeywords = (next: JdKeyword[]) => {
    const s = selectForJob(profile, mode, next);
    cvs.updateActive({ keywords: next, bulletIds: s.bulletIds, skillOrder: s.skillOrder, projectOrder: s.projectOrder });
  };

  const changeMode = (m: CvMode) => {
    const s = selectForJob(profile, m, keywords ?? []);
    cvs.updateActive({ mode: m, bulletIds: s.bulletIds, skillOrder: s.skillOrder, projectOrder: s.projectOrder });
  };

  const toggleBullet = (id: string) =>
    cvs.updateActive({ bulletIds: bulletIds.includes(id) ? bulletIds.filter((x) => x !== id) : [...bulletIds, id] });

  const toggleProject = (p: Project) => {
    const all = p.bullets.map((b) => b.id);
    const on = all.some((id) => bulletIds.includes(id));
    cvs.updateActive({ bulletIds: on ? bulletIds.filter((id) => !all.includes(id)) : [...bulletIds, ...all] });
  };

  const resetSelection = () =>
    cvs.updateActive({ bulletIds: defaults.bulletIds, skillOrder: defaults.skillOrder, projectOrder: defaults.projectOrder });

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
      cv: { profile: structuredClone(profile), selection: { mode, bulletIds, skillOrder, projectOrder } },
    });
  };

  const hasPlaceholders = JSON.stringify(profile).includes('[edit:');

  return (
    <div className="cv-layout">
      <aside className="card cv-controls no-print">
        {!isDemo() && (
          <CvList
            list={cvs.list}
            activeId={active?.id ?? null}
            onSelect={cvs.select}
            onCreate={cvs.create}
            onRename={cvs.rename}
            onDuplicate={cvs.duplicate}
            onDelete={cvs.remove}
          />
        )}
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
          In the print window choose "Save as PDF", paper A4, margins "Default" and turn off "Headers and footers".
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
                <input type="checkbox" checked={p.bullets.some((b) => bulletIds.includes(b.id))} onChange={() => toggleProject(p)} />
                {p.name}
              </label>
              {p.bullets.map((b) => (
                <label className="pick bullet" key={b.id} onMouseEnter={() => setHoverId(b.id)} onMouseLeave={() => setHoverId(null)}>
                  <input
                    type="checkbox"
                    checked={bulletIds.includes(b.id)}
                    onChange={() => toggleBullet(b.id)}
                    onFocus={() => setHoverId(b.id)}
                    onBlur={() => setHoverId(null)}
                  />
                  <span>
                    {b.text.length > 70 ? `${b.text.slice(0, 70)}…` : b.text}
                    {defaults.why[b.id] && <small className="why">Matches: {defaults.why[b.id].join(', ')}</small>}
                  </span>
                </label>
              ))}
            </div>
          ))}
        </fieldset>
        <button className="btn ghost" style={{ marginTop: 12 }} onClick={resetSelection}>
          Reset selection
        </button>
      </aside>

      <div className="cv-stage">
        <CvDocument
          ref={paperRef}
          profile={profile}
          selection={{ mode, bulletIds, skillOrder, projectOrder }}
          highlightId={hoverId}
          onBulletClick={toggleBullet}
        />
      </div>
    </div>
  );
}
