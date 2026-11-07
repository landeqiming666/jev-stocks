import { afterEach, expect, it, vi } from "vitest";
import { act, cleanup, renderHook } from "@testing-library/react";
import { useDrawerPresence } from "./drawer-presence";

afterEach(() => { cleanup(); vi.useRealTimers(); });

it("drawer_presence_retains_id_until_exit_duration", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ id }: { id: string | null }) => useDrawerPresence(id, false, 160), { initialProps: { id: "A" as string | null } });
  expect(result.current).toMatchObject({ renderedId: "A", phase: "open" });
  rerender({ id: null });
  expect(result.current).toMatchObject({ renderedId: "A", phase: "closing" });
  act(() => vi.advanceTimersByTime(159));
  expect(result.current.renderedId).toBe("A");
  act(() => vi.advanceTimersByTime(41));
  expect(result.current).toMatchObject({ renderedId: null, phase: "closed" });
});

it("drawer_presence_reopen_invalidates_old_exit_timer", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ id }: { id: string | null }) => useDrawerPresence(id, false, 160), { initialProps: { id: "A" as string | null } });
  rerender({ id: null });
  act(() => vi.advanceTimersByTime(80));
  rerender({ id: "B" });
  const epoch = result.current.epoch;
  act(() => vi.advanceTimersByTime(160));
  expect(result.current).toMatchObject({ renderedId: "B", phase: "open", epoch });
});

it("drawer_presence_reduced_motion_exits_immediately", () => {
  const { result, rerender } = renderHook(({ id }: { id: string | null }) => useDrawerPresence(id, true, 160), { initialProps: { id: "A" as string | null } });
  rerender({ id: null });
  expect(result.current).toMatchObject({ renderedId: null, phase: "closed" });
});

it("drawer_presence_finish_is_idempotent_and_epoch_guarded", () => {
  const { result, rerender } = renderHook(({ id }: { id: string | null }) => useDrawerPresence(id, false, 160), { initialProps: { id: "A" as string | null } });
  rerender({ id: null });
  const epoch = result.current.epoch;
  act(() => result.current.finishExit(epoch - 1));
  expect(result.current.phase).toBe("closing");
  act(() => result.current.finishExit(epoch));
  act(() => result.current.finishExit(epoch));
  expect(result.current).toMatchObject({ renderedId: null, phase: "closed" });
});

it("drawer_reduced_motion_change_finishes_pending_exit", () => {
  vi.useFakeTimers();
  const { result, rerender } = renderHook(({ id, reduced }: { id: string | null; reduced: boolean }) => useDrawerPresence(id, reduced, 160),
    { initialProps: { id: "A" as string | null, reduced: false } });
  rerender({ id: null, reduced: false });
  expect(result.current.phase).toBe("closing");
  rerender({ id: null, reduced: true });
  expect(result.current.phase).toBe("closed");
  expect(vi.getTimerCount()).toBe(0);
});

it("drawer_route_unmount_cleans_exit_timer", () => {
  vi.useFakeTimers();
  const { rerender, unmount } = renderHook(({ id }: { id: string | null }) => useDrawerPresence(id, false, 160), { initialProps: { id: "A" as string | null } });
  rerender({ id: null });
  expect(vi.getTimerCount()).toBe(1);
  unmount();
  expect(vi.getTimerCount()).toBe(0);
});
