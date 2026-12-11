import { describe, expect, it, beforeEach, vi } from "vitest";
import { act } from "react";
import { renderHook } from "@testing-library/react";
import { FavoriteProvider, useFavorite } from "../contexts/FavoriteContext";

const mockLocalStorage = {
  getItem: vi.fn(),
  setItem: vi.fn(),
  removeItem: vi.fn(),
  clear: vi.fn(),
};

Object.defineProperty(window, "localStorage", {
  value: mockLocalStorage,
  writable: true,
});

Object.defineProperty(window, "addEventListener", {
  value: vi.fn(),
  writable: true,
});

Object.defineProperty(window, "removeEventListener", {
  value: vi.fn(),
  writable: true,
});

describe("FavoriteContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockLocalStorage.getItem.mockReturnValue(null);
    mockLocalStorage.setItem.mockImplementation(() => {});
  });

  it("starts with empty favorites", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    expect(result.current.favorites).toEqual([]);
    expect(result.current.has("1")).toBe(false);
  });

  it("adds a favorite item", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });

    expect(result.current.favorites).toHaveLength(1);
    expect(result.current.favorites[0]).toEqual({
      id: "1",
      name: "Service A",
      kind: "service",
    });
    expect(result.current.has("1")).toBe(true);
  });

  it("removes a favorite item", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });
    act(() => {
      result.current.remove("1");
    });

    expect(result.current.favorites).toHaveLength(0);
    expect(result.current.has("1")).toBe(false);
  });

  it("toggles favorite item", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.toggle({ id: "1", name: "Service A", kind: "service" });
    });

    expect(result.current.has("1")).toBe(true);

    act(() => {
      result.current.toggle({ id: "1", name: "Service A", kind: "service" });
    });

    expect(result.current.has("1")).toBe(false);
  });

  it("does not add duplicate favorites", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });
    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });

    expect(result.current.favorites).toHaveLength(1);
  });

  it("persists to localStorage", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });

    expect(mockLocalStorage.setItem).toHaveBeenCalled();
  });

  it("loads from localStorage on init", () => {
    mockLocalStorage.getItem.mockReturnValue(
      JSON.stringify([{ id: "1", name: "Service A", kind: "service" }])
    );

    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    expect(result.current.favorites).toHaveLength(1);
    expect(result.current.favorites[0].id).toBe("1");
  });

  it("supports both service and tire kinds", () => {
    const { result } = renderHook(() => useFavorite(), {
      wrapper: FavoriteProvider,
    });

    act(() => {
      result.current.add({ id: "1", name: "Service A", kind: "service" });
    });
    act(() => {
      result.current.add({ id: "2", name: "Tire B", kind: "tire" });
    });

    expect(result.current.favorites).toHaveLength(2);
    expect(result.current.favorites.find((f) => f.kind === "service")).toBeTruthy();
    expect(result.current.favorites.find((f) => f.kind === "tire")).toBeTruthy();
  });
});