import { ArrowLeft } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/ui/Button';

export function GameBackButton({ sessionId }: { sessionId?: string }) {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <Button type="button" variant="ghost" onClick={() => navigate(trainingRoute(workspaceId, sessionId))}>
      <ArrowLeft aria-hidden className="h-4 w-4" />
      Назад
    </Button>
  );
}

export function GameDone({ title, text, sessionId }: { title: string; text: string; sessionId?: string }) {
  const { workspaceId = '' } = useParams();
  const navigate = useNavigate();
  return (
    <div className="surface mx-auto grid max-w-xl gap-4 rounded-lg p-6 text-center">
      <h1 className="text-2xl font-bold">{title}</h1>
      <p className="text-slate-300">{text}</p>
      <Button onClick={() => navigate(trainingRoute(workspaceId, sessionId))}>К тренировкам</Button>
    </div>
  );
}

function trainingRoute(workspaceId: string, sessionId?: string): string {
  return sessionId ? `/w/${workspaceId}/train/${sessionId}` : `/w/${workspaceId}/train`;
}

export const ratings = [
  ['AGAIN', 'Не помню'],
  ['HARD', 'Сложно'],
  ['GOOD', 'Помню'],
  ['EASY', 'Легко']
] as const;
