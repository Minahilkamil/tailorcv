import { useEffect, useState } from 'react';
import { answerRepo as repo } from '../../lib/repositories';
import { createStarterAnswers } from './answers';
import type { AnswerEntry } from './answers';

export function useAnswers() {
  const [answers, setAnswers] = useState<AnswerEntry[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    let alive = true;
    repo.load().then((list) => {
      if (!alive) return;
      setAnswers(list ?? createStarterAnswers());
      setLoaded(true);
    }).catch(() => alive && setLoadError(true));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => void repo.save(answers), 300);
    return () => clearTimeout(t);
  }, [answers, loaded]);

  return { answers, loaded, loadError, setAnswers };
}
