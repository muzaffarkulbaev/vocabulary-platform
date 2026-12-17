import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { GameBackButton, GameDone } from './GameUtils';

function renderGameUtility(component: React.ReactNode) {
  return render(
    <MemoryRouter initialEntries={['/w/workspace-1/games/round-1/memory']}>
      <Routes>
        <Route path="/w/:workspaceId/games/:roundId/memory" element={component} />
        <Route path="/w/:workspaceId/train/:sessionId" element={<h1>Выбор игры</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('game navigation', () => {
  it('returns to the current training session after completing a game', async () => {
    renderGameUtility(<GameDone title="Игра завершена" text="Все пары найдены." sessionId="session-1" />);

    await userEvent.click(screen.getByRole('button', { name: 'К тренировкам' }));

    expect(screen.getByRole('heading', { name: 'Выбор игры' })).toBeInTheDocument();
  });

  it('returns to the current training session from the game header', async () => {
    renderGameUtility(<GameBackButton sessionId="session-1" />);

    await userEvent.click(screen.getByRole('button', { name: 'Назад' }));

    expect(screen.getByRole('heading', { name: 'Выбор игры' })).toBeInTheDocument();
  });
});
