// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { isContentLoading, waitForContent } from "./contentReady";

function box(el: HTMLElement, w = 200, h = 40) {
  el.getBoundingClientRect = () => ({ width: w, height: h, top: 10, left: 10, bottom: 10 + h, right: 10 + w, x: 10, y: 10, toJSON: () => ({}) });
  return el;
}

afterEach(() => { document.body.innerHTML = ""; vi.useRealTimers(); });

describe("isContentLoading", () => {
  it("skeleton di layar = masih memuat; spinner di tombol tidak dihitung", () => {
    const root = document.createElement("div");
    const btn = document.createElement("button");
    const spin = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    spin.setAttribute("class", "animate-spin");
    btn.appendChild(spin);
    root.appendChild(btn);
    expect(isContentLoading(root)).toBe(false);
    root.appendChild(box(Object.assign(document.createElement("div"), { className: "animate-pulse" })));
    expect(isContentLoading(root)).toBe(true);
  });
  it("titik pulse kecil dekoratif tidak dihitung, penanda Suspense selalu dihitung", () => {
    const root = document.createElement("div");
    root.appendChild(box(Object.assign(document.createElement("span"), { className: "animate-pulse" }), 8, 8));
    expect(isContentLoading(root)).toBe(false);
    const fallback = document.createElement("div");
    fallback.setAttribute("data-page-loading", "");
    root.appendChild(fallback);
    expect(isContentLoading(root)).toBe(true);
  });
});

describe("dekorasi berkedip", () => {
  it("cahaya blur, ikon berkedip dan [data-decor] tidak menahan layar loading", () => {
    const root = document.createElement("div");
    root.appendChild(box(Object.assign(document.createElement("div"), { className: "blur-2xl animate-pulse" })));
    const dot = box(Object.assign(document.createElement("div"), { className: "animate-pulse" }), 32, 32);
    dot.appendChild(document.createElement("svg"));
    root.appendChild(dot);
    const wrap = document.createElement("div");
    wrap.setAttribute("data-decor", "");
    wrap.appendChild(box(Object.assign(document.createElement("div"), { className: "animate-pulse" })));
    root.appendChild(wrap);
    expect(isContentLoading(root)).toBe(false);
  });
});

describe("waitForContent", () => {
  it("berhenti di batas aman walau tetap memuat", () => {
    vi.useFakeTimers();
    const root = document.createElement("div");
    root.id = "root";
    const fallback = document.createElement("div");
    fallback.setAttribute("data-page-loading", "");
    root.appendChild(fallback);
    document.body.appendChild(root);
    const ready = vi.fn();
    waitForContent(ready, 1000);
    vi.advanceTimersByTime(900);
    expect(ready).not.toHaveBeenCalled();
    vi.advanceTimersByTime(300);
    expect(ready).toHaveBeenCalledTimes(1);
  });
});
