import { request } from "../api";

const tz = () => `tz=${-new Date().getTimezoneOffset()}`;
const call = (path, method = "GET", body) => request(`/api/game${path}?${tz()}`, { method, body });

/** One id per tap, so a retried request can never pay or charge twice. */
export const newRequestId = () =>
  globalThis.crypto?.randomUUID?.() || `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;

export const getCatalog = () => call("/catalog");
export const getState = () => call("/state");
export const start = (starter, nickname) => call("/start", "POST", { starter, nickname });
export const reset = () => call("", "DELETE");
export const pet = (id) => call(`/creatures/${id}/pet`, "POST");
export const treat = (id, item) => call(`/creatures/${id}/treat`, "POST", { item });
export const collectGifts = () => call("/gifts", "POST");
export const customise = (id, changes) => call(`/creatures/${id}`, "PATCH", changes);
export const evolve = (id, to) => call(`/creatures/${id}/evolve`, "POST", { to });
export const setTeam = (ids) => call("/team", "PUT", { ids });
export const greet = (key) => call("/greet", "POST", { key });
export const gather = () => call("/gather", "POST");
export const travel = (habitat) => call("/travel", "POST", { habitat });
export const cook = (recipe, creature, id) => call("/cook", "POST", { recipe, creature, request_id: id });
export const shareMeal = (entryId, creature) => call("/share-meal", "POST", { entry_id: entryId, creature });
export const buy = (item, id) => call("/buy", "POST", { item, request_id: id });
export const decorate = (slot, item) => call("/decor", "PUT", { slot, item });
export const claimQuest = (id) => call(`/quests/${id}/claim`, "POST");
export const playMinigame = (game, score, id) => call("/minigame", "POST", { game, score, request_id: id });
export const activity = (kind) => call("/activity", "POST", { kind });
