import { useCallback, useEffect, useReducer, useState } from 'react';
import { Game } from '../game/engine';
import type { SuspectId } from '../game/data';

const STORAGE_KEY = 'blackwood-manor-case-v1';

function loadGame() {
  try { return Game.restore(JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null')); }
  catch { return null; }
}

function persist(game: Game) {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(game.serialize())); }
  catch { /* The investigation can still be played when browser storage is unavailable. */ }
}

export function useGame() {
  const [game, setGame] = useState<Game | null>(loadGame);
  const [, redraw] = useReducer((revision: number) => revision + 1, 0);

  const update = useCallback(<T,>(action: (current: Game) => T): T | undefined => {
    if (!game) return undefined;
    const result = action(game);
    persist(game);
    redraw();
    return result;
  }, [game]);

  const start = useCallback((name: string, previousCulprit?: SuspectId) => {
    const next = Game.start(name, previousCulprit);
    persist(next);
    setGame(next);
  }, []);

  useEffect(() => {
    if (!game || game.status !== 'playing') return;
    const interval = window.setInterval(() => {
      game.checkTimeout();
      if (game.isFinished) persist(game);
      redraw();
    }, 250);
    return () => window.clearInterval(interval);
  }, [game, game?.status]);

  return { game, update, start };
}