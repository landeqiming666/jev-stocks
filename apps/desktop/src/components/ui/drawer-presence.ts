import { useCallback, useEffect, useRef, useState } from "react";

export type DrawerPhase = "closed" | "open" | "closing";

interface DrawerPresenceState {
  requestedId: string | null;
  renderedId: string | null;
  phase: DrawerPhase;
  epoch: number;
}

export interface DrawerPresence {
  renderedId: string | null;
  phase: DrawerPhase;
  epoch: number;
  finishExit: (epoch: number) => void;
}

const initial: DrawerPresenceState = { requestedId: null, renderedId: null, phase: "closed", epoch: 0 };

function transition(state: DrawerPresenceState, requestedId: string | null, reducedMotion: boolean): DrawerPresenceState {
  if (state.requestedId === requestedId) return state;
  const epoch = state.epoch + 1;
  if (requestedId) return { requestedId, renderedId: requestedId, phase: "open", epoch };
  if (!state.renderedId || reducedMotion) return { requestedId: null, renderedId: null, phase: "closed", epoch };
  return { requestedId: null, renderedId: state.renderedId, phase: "closing", epoch };
}

function usePresenceState(
  requestedId: string | null,
  reducedMotion: boolean,
  exitMs: number,
): { state: DrawerPresenceState; finishExit: (epoch: number) => void } {
  const [state, setState] = useState(initial);
  const stateRef = useRef(state);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const viewState = state.requestedId === requestedId ? state : transition(state, requestedId, reducedMotion);
  stateRef.current = viewState;

  useEffect(() => {
    if (state.requestedId === requestedId) return;
    const next = viewState;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    stateRef.current = next;
    setState(next);
  }, [state.requestedId, requestedId, reducedMotion, viewState]);

  const finishExit = useCallback((epoch: number) => {
    const current = stateRef.current;
    if (current.phase !== "closing" || current.epoch !== epoch) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    const next: DrawerPresenceState = { requestedId: null, renderedId: null, phase: "closed", epoch };
    stateRef.current = next;
    setState(next);
  }, []);

  useEffect(() => {
    if (viewState.phase !== "closing") return;
    if (reducedMotion) {
      finishExit(viewState.epoch);
      return;
    }
    const epoch = viewState.epoch;
    timer.current = setTimeout(() => finishExit(epoch), Math.max(0, exitMs) + 40);
    return () => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = null;
    };
  }, [viewState.phase, viewState.epoch, reducedMotion, exitMs, finishExit]);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);

  return { state: viewState, finishExit };
}

export function useDrawerPresence(
  requestedId: string | null,
  reducedMotion: boolean,
  exitMs: number,
): DrawerPresence {
  const { state, finishExit } = usePresenceState(requestedId, reducedMotion, exitMs);
  return { renderedId: state.renderedId, phase: state.phase, epoch: state.epoch, finishExit };
}
