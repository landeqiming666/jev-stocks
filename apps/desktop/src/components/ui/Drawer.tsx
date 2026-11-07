import { forwardRef, type ReactNode, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useFocusLayer, useRootRef } from "./focus-layer";

export interface DrawerProps {
  open: boolean;
  titleId: string;
  overlay: boolean;
  onClose: () => void;
  phase?: "open" | "closing";
  onExited?: () => void;
  sessionKey?: string | number;
  children: ReactNode;
}

export const Drawer = forwardRef<HTMLDivElement, DrawerProps>(function Drawer({
  open, titleId, overlay, onClose, phase = "open", onExited, sessionKey, children,
}, ref) {
  const [root, setRef] = useRootRef(ref);
  const opening = useRef<{ key: string | number | undefined; phase: string }>({ key: undefined, phase: "closed" });
  const origin = useRef<HTMLElement | null>(null);
  if (sessionKey !== undefined && phase === "open" && (opening.current.key !== sessionKey || opening.current.phase !== "open")) {
    const active = document.activeElement;
    // A breakpoint remount must not use the outgoing drawer as its opener.
    origin.current = active instanceof HTMLElement && !active.closest(".c-drawer") ? active : null;
    opening.current.key = sessionKey;
  }
  opening.current.phase = phase;
  const isTop = useFocusLayer(root, { open, trap: overlay, rank: 1, titleId,
    restoreRef: sessionKey !== undefined ? origin : undefined, sessionKey: opening.current.key, onClose: () => {
    if (phase !== "closing") onClose();
  } });
  const exitReported = useRef(false);
  useEffect(() => { exitReported.current = false; }, [phase]);
  if (import.meta.env.DEV && open && !titleId.trim()) throw new Error("Drawer requires titleId");
  if (!open) return null;
  const dialog = <div ref={setRef} className={`c-drawer${overlay ? " c-drawer--overlay" : ""} c-drawer--${phase}`}
    data-drawer-phase={phase} onClickCapture={event => {
      if (phase === "closing") { event.preventDefault(); event.stopPropagation(); }
    }} onAnimationEnd={event => {
      if (event.target === event.currentTarget && phase === "closing" && event.animationName === "ui-drawer-out" && !exitReported.current) {
        exitReported.current = true;
        onExited?.();
      }
    }}
    role="dialog" aria-modal={overlay} aria-labelledby={titleId} tabIndex={-1}>{children}</div>;
  return overlay ? createPortal(<>
    <div className={`l-scrim c-drawer-scrim${phase === "closing" ? " c-drawer-scrim--closing" : ""}`} aria-hidden="true" onClick={() => { if (phase !== "closing" && isTop()) onClose(); }} />
    {dialog}
  </>, document.body) : dialog;
});
