import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { initializeTheme } from "../../theme/controller";
import { AppearanceSection } from "./AppearanceSection";

let dispose: (() => void) | undefined;

beforeEach(() => {
  localStorage.clear();
  Object.defineProperty(window, "matchMedia", { configurable: true, value: () => ({
    matches: false, addEventListener() {}, removeEventListener() {},
  }) });
  dispose = initializeTheme();
});

afterEach(() => { cleanup(); dispose?.(); dispose = undefined; vi.restoreAllMocks(); });

it("appearance_choices_update_theme_without_rpc_controls", () => {
  render(<AppearanceSection />);
  fireEvent.click(screen.getByRole("radio", { name: "深色" }));
  expect(document.documentElement.dataset.theme).toBe("dark");
  expect(localStorage.getItem("sentinel.ui.theme.v1")).toBe("dark");
  fireEvent.click(screen.getByRole("radio", { name: "跟随系统" }));
  expect(document.documentElement.dataset.themePreference).toBe("system");
});

it("appearance_storage_failure_explains_session_only_behavior", () => {
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => { throw new DOMException("denied"); });
  dispose?.();
  dispose = initializeTheme();
  render(<AppearanceSection />);
  expect(screen.getByText("当前外观仅在本次使用中生效。")).toBeTruthy();
});
