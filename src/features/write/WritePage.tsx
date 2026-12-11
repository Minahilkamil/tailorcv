import { useState } from 'react';
import type { Application } from '../../types/application';
import { CoverLetter } from './CoverLetter';
import { AnswersBank } from './AnswersBank';
import type { AnswerEntry } from './answers';

interface Props {
  apps: Application[];
  answers: AnswerEntry[];
  setAnswers: (list: AnswerEntry[]) => void;
  updateApp: (id: string, patch: Partial<Application>) => void;
  name: string;
}

type Tab = 'letter' | 'answers';

export function WritePage({ apps, answers, setAnswers, updateApp, name }: Props) {
  const [tab, setTab] = useState<Tab>('letter');
  return (
    <main className="main tracker">
      <header className="topbar">
        <div>
          <h1>Write</h1>
          <p className="hint">Drafts built from your own facts. Nothing is sent for you.</p>
        </div>
        <div className="seg" role="tablist">
          <button role="tab" aria-selected={tab === 'letter'} className={tab === 'letter' ? 'tab active' : 'tab'} onClick={() => setTab('letter')}>
            Cover letter
          </button>
          <button role="tab" aria-selected={tab === 'answers'} className={tab === 'answers' ? 'tab active' : 'tab'} onClick={() => setTab('answers')}>
            Answers bank
          </button>
        </div>
      </header>
      {tab === 'letter' ? <CoverLetter apps={apps} answers={answers} onUpdate={updateApp} /> : <AnswersBank answers={answers} onChange={setAnswers} apps={apps} name={name} />}
    </main>
  );
}
