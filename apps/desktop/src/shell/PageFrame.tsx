import type { ReactNode } from "react";

export function PageFrame({ children, aside, asideOpen = false, asideLabel, closing = false }: {
  children: ReactNode; aside?: ReactNode; asideOpen?: boolean; asideLabel?: string; closing?: boolean;
}) {
  return <div className={`l-content${asideOpen ? " has-drawer" : ""}${closing ? " is-drawer-closing" : ""}`}>
    <main className="l-main" id="main"><div className="l-main__inner">{children}</div></main>
    {asideOpen && <>
      <aside className="l-drawer" aria-label={asideLabel}>{aside}</aside>
      <div className="l-scrim" aria-hidden="true" />
    </>}
  </div>;
}
