import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useAnswerGame, useCompleteGame, useGameRound } from '../../api/client/hooks';
import type { QuizPayload } from '../../api/types';
import { ErrorState, PageLoading } from '../../components/shared/AsyncState';
import { Button } from '../../components/ui/Button';
import { GameBackButton, GameDone } from './GameUtils';

export function QuizPage() {
  const { workspaceId = '', roundId = '' } = useParams();
  const round = useGameRound<QuizPayload>(workspaceId, roundId);
  const answer = useAnswerGame(workspaceId, roundId);
  const { mutate: completeGame } = useCompleteGame(workspaceId, roundId);
  const [index, setIndex] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [feedback, setFeedback] = useState<Record<string, unknown> | null>(null);
  const questions = round.data?.payload.questions ?? [];
  const question = questions[index];
  const done = questions.length > 0 && index >= questions.length;

  useEffect(() => {
    if (done && round.data?.status === 'ACTIVE') completeGame();
  }, [completeGame, done, round.data?.status]);

  if (round.isLoading) return <PageLoading />;
  if (round.isError) return <ErrorState error={round.error} onRetry={() => void round.refetch()} />;
  if (done) {
    return <GameDone title="Quiz завершён" text={`Правильных ответов: ${correctCount} из ${questions.length}.`} sessionId={round.data?.sessionId} />;
  }
  if (!question) return <GameDone title="Quiz недоступен" text="Для Quiz нужны слова с определением." sessionId={round.data?.sessionId} />;

  async function choose(optionId: string) {
    if (feedback) return;
    const result = await answer.mutateAsync({ questionId: question.questionId, optionId });
    if (result.correct === true) setCorrectCount((value) => value + 1);
    setFeedback(result);
  }

  return (
    <section className="mx-auto grid max-w-3xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <GameBackButton sessionId={round.data?.sessionId} />
          <h1 className="text-xl font-bold">Quiz</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <p className="rounded-md border border-slate-600 bg-slate-800 px-3 py-2 text-sm font-semibold text-slate-200">
            Вопрос {index + 1} / {questions.length}
          </p>
          <p className="rounded-md border border-emerald-300/60 bg-emerald-950/60 px-3 py-2 text-sm font-bold text-emerald-100">
            Правильных: {correctCount}
          </p>
        </div>
      </div>
      <div className="surface rounded-md p-5">
        <p className="text-sm text-slate-400">Выберите определение</p>
        <h2 className="mt-2 text-wrap-safe text-3xl font-bold">{question.term}</h2>
      </div>
      <div className="grid gap-2">
        {question.options.map((option) => {
          const correctOption = feedback?.correctOption as { optionId?: string; value?: string } | undefined;
          const selected = feedback?.selectedOptionId === option.optionId;
          const correct = correctOption?.optionId === option.optionId;
          return (
            <button
              key={option.optionId}
              type="button"
              disabled={Boolean(feedback) || answer.isPending}
              className={`rounded-md border p-4 text-left text-wrap-safe ${feedback ? (correct ? 'border-emerald-300 bg-emerald-950/30' : selected ? 'border-rose-300 bg-rose-950/30' : 'border-slate-700 bg-slate-900') : 'border-slate-700 bg-slate-900 hover:border-cyan-300'}`}
              onClick={() => void choose(option.optionId)}
            >
              {option.value}
            </button>
          );
        })}
      </div>
      {feedback ? (
        <div className="surface rounded-md p-4" aria-live="polite">
          <p className="font-semibold">{feedback.correct ? 'Верно' : 'Неверно'}</p>
          <Button className="mt-3" onClick={() => { setFeedback(null); setIndex((value) => value + 1); }}>
            Далее
          </Button>
        </div>
      ) : null}
    </section>
  );
}
