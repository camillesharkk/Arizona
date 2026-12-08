"use client";

import { useEffect, useSyncExternalStore } from "react";
import { ACCOUNT_SESSION_STORAGE_KEY, fetchAccount } from "./client-account";
import { canadaDroneExam } from "./learning-projects";
import {
  emptyCanadaLearning, mergeCanadaLearning, reviewCanadaCard, storeCanadaAttempt,
  type CanadaAttempt, type CanadaLearning,
} from "./canada-learning";

const key = "reka:learning:" + canadaDroneExam.id + ":";
type Snapshot = { status: "loading" | "ready" | "error"; data: CanadaLearning; owner?: string };
const initial: Snapshot = { status: "loading", data: emptyCanadaLearning() };
let snapshot = initial;
let owner: string | undefined;
let lookup: Promise<string> | undefined;
let generation = 0;
let listening = false;
const listeners = new Set<() => void>();

function publish(next: Snapshot) {
  snapshot = next;
  for (const listener of listeners) listener();
}

function read(scope: string): CanadaLearning {
  const raw = localStorage.getItem(key + scope);
  if (!raw) return emptyCanadaLearning();
  const state = JSON.parse(raw) as CanadaLearning | null;
  if (!state || !Array.isArray(state.attempts) || !state.favorites || !state.cards || !state.lessons) {
    throw new Error("Could not read saved Canada learning data.");
  }
  return state;
}

async function serial<T>(action: () => T): Promise<T> {
  return navigator.locks ? navigator.locks.request(key, action) : action();
}

function observeSession() {
  if (listening) return;
  listening = true;
  const refresh = () => {
    generation++;
    owner = undefined;
    lookup = undefined;
    publish(initial);
    if (listeners.size) void canadaLearningOwner().catch(() => {});
  };
  window.addEventListener("storage", event => {
    if (event.key === ACCOUNT_SESSION_STORAGE_KEY || event.key === null) {
      refresh();
    } else if (owner && event.key === key + owner) {
      try { publish({ status: "ready", data: read(owner), owner }); }
      catch { publish({ ...snapshot, status: "error" }); }
    }
  });
  window.addEventListener("pageshow", event => { if (event.persisted) refresh(); });
}

export function canadaLearningOwner(): Promise<string> {
  observeSession();
  if (owner) return Promise.resolve(owner);
  if (lookup) return lookup;
  const version = generation;
  const request = fetchAccount()
    .then(response => response.json())
    .then(({ user }) => {
      if (user !== null && (typeof user?.id !== "string" || !user.id || user.id === "guest")) {
        throw new Error("Could not confirm the current account.");
      }
      const scope: string = user?.id ?? "guest";
      return serial(() => {
        if (version !== generation) throw new DOMException("Account changed", "AbortError");
        let data = read(scope);
        if (scope !== "guest" && localStorage.getItem(key + "guest")) {
          data = mergeCanadaLearning(read("guest"), data);
          localStorage.setItem(key + scope, JSON.stringify(data));
          localStorage.removeItem(key + "guest");
        }
        owner = scope;
        publish({ status: "ready", data, owner: scope });
        return scope;
      });
    })
    .catch(error => {
      if (version === generation) publish({ ...snapshot, status: "error" });
      throw error;
    })
    .finally(() => { if (lookup === request) lookup = undefined; });
  lookup = request;
  return request;
}

async function change(update: (state: CanadaLearning) => CanadaLearning, expectedOwner?: string) {
  try {
    const scope = await canadaLearningOwner();
    const version = generation;
    return await serial(() => {
      if (version !== generation || owner !== scope || (expectedOwner !== undefined && scope !== expectedOwner)) return false;
      const data = update(read(scope));
      localStorage.setItem(key + scope, JSON.stringify(data));
      publish({ status: "ready", data, owner: scope });
      return true;
    });
  } catch {
    publish({ ...snapshot, status: "error" });
    return false;
  }
}

export function recordCanadaAttempt(result: CanadaAttempt, expectedOwner?: string) {
  return change(state => storeCanadaAttempt(state, result), expectedOwner);
}

export function setCanadaFavorite(questionId: string, value: boolean, expectedOwner?: string) {
  return change(state => ({ ...state, favorites: { ...state.favorites, [questionId]: value } }), expectedOwner);
}

export function recordCanadaCard(cardId: string, mastered: boolean) {
  return change(state => ({ ...state, cards: { ...state.cards, [cardId]: reviewCanadaCard(state.cards[cardId], mastered, Date.now()) } }));
}

export function markCanadaLesson(moduleId: string, read: boolean) {
  return change(state => ({ ...state, lessons: { ...state.lessons, [moduleId]: read } }));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function retry() {
  publish({ ...snapshot, status: "loading" });
  owner = undefined;
  void canadaLearningOwner().catch(() => {});
}

export function useCanadaLearning() {
  const current = useSyncExternalStore(subscribe, () => snapshot, () => initial);
  useEffect(() => { void canadaLearningOwner().catch(() => {}); }, []);
  return { ...current, retry };
}
