window.__ModuleLoader__.load({ id: 'dsh-lyin-sessions-manager', factory: (require) => { var module = { exports: {} }; var exports = module.exports;
var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __export = (target, all) => {
  for (var name in all)
    __defProp(target, name, { get: all[name], enumerable: true });
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));
var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

// src/client/index.jsx
var index_exports = {};
__export(index_exports, {
  apply: () => apply,
  dsmActiveSessionId: () => dsmActiveSessionId,
  inject: () => inject
});
module.exports = __toCommonJS(index_exports);
var import_react = __toESM(require("react"), 1);

// src/client/logic.js
function titleBackfillDecision({ rendered = "", baseline = null, authoritative = "" } = {}) {
  const auth = authoritative || "";
  if (!baseline) {
    const next = auth || rendered;
    return { text: next, changed: !!auth && auth !== rendered, nextBaseline: { text: next, authoritative: auth || null } };
  }
  if (rendered !== baseline.text) {
    return { changed: false, nextBaseline: { text: rendered, authoritative: baseline.authoritative || null } };
  }
  if (!auth || auth === baseline.authoritative) return null;
  return { text: auth, changed: true, nextBaseline: { text: auth, authoritative: auth } };
}
function effectiveTitleOf(item, authoritativeTitles) {
  if (!item) return "";
  if (item.title) return String(item.title);
  const id = String(item.sessionId);
  const auth = authoritativeTitles && authoritativeTitles.get(id);
  return auth ? String(auth) : "";
}
function canDropOnWorkspace(item, target) {
  if (!item || !target) return false;
  if (item.workspacePath && target.path === item.workspacePath) return false;
  return true;
}
function sessionForNodes(nodes, knownSessions) {
  for (const node of nodes || []) {
    const id = node && node.id != null ? String(node.id) : "";
    if (knownSessions.has(id)) return knownSessions.get(id);
    if (id && node.workspaceId == null && (node.title != null || node.updatedAt != null || node.blank != null)) {
      return { sessionId: id, title: node.title || "", workspacePath: null };
    }
  }
  return null;
}
function workspaceForNodes(nodes) {
  for (const group of nodes || []) {
    if (group && group.workspaceId != null && typeof group.cwd === "string" && group.cwd) {
      return { workspaceId: String(group.workspaceId), path: group.cwd, title: group.label || group.cwd };
    }
  }
  return null;
}
function starredOf(items) {
  return (items || []).filter((item) => item && item.starred);
}
function reviewOf(items) {
  return (Array.isArray(items) ? items : []).filter((item) => item && item.review);
}
function priorityOf(item) {
  const p = item && item.priority;
  return Number.isInteger(p) && p >= 1 && p <= 5 ? p : 3;
}
function ascPriority(a, b) {
  const d = priorityOf(a) - priorityOf(b);
  if (d) return d;
  return Number(b && b.createdAt || 0) - Number(a && a.createdAt || 0);
}
function stateFromSessionStatus(status, { manualUnread = false, turnKind = null } = {}) {
  if (manualUnread) return "manual";
  if (!status || typeof status !== "object") return null;
  if (status.pendingInteraction) return "feedback";
  if (status.running) return "running";
  if (status.completionUnread) {
    if (turnKind === "error" || turnKind === "aborted" || turnKind === "interrupted") return "error";
    return "done";
  }
  return null;
}
var QA_STATE_RANK = { manual: 5, error: 4, feedback: 3, running: 2, done: 1 };
function foldSubagentRows(rows, lineage, titleOf) {
  const list = Array.isArray(rows) ? rows : [];
  if (!list.length) return list;
  const lookup = (id) => {
    if (!lineage) return null;
    if (typeof lineage.get === "function") return lineage.get(id) || null;
    return lineage[id] || null;
  };
  const top = [];
  const kidsOf = /* @__PURE__ */ new Map();
  for (const row of list) {
    if (!row || row.sessionId == null) continue;
    const info = lookup(String(row.sessionId));
    const parent = info && info.origin === "subagent" && info.parentSession ? String(info.parentSession) : null;
    if (parent && parent !== String(row.sessionId)) {
      if (!kidsOf.has(parent)) kidsOf.set(parent, []);
      kidsOf.get(parent).push(row);
    } else {
      top.push(row);
    }
  }
  if (!kidsOf.size) return list;
  for (const [parentId, kids] of kidsOf) {
    let parentRow = null;
    for (const r of top) if (String(r.sessionId) === parentId) {
      parentRow = r;
      break;
    }
    if (!parentRow) {
      let best = null;
      for (const k of kids) {
        if (best === null || (QA_STATE_RANK[k.state] || 0) > (QA_STATE_RANK[best] || 0)) best = k.state;
      }
      parentRow = {
        sessionId: parentId,
        state: best || "running",
        title: typeof titleOf === "function" ? titleOf(parentId) || "" : "",
        synthetic: true
      };
      top.push(parentRow);
    }
    parentRow.subagentCount = (parentRow.subagentCount || 0) + kids.length;
  }
  return top;
}
function groupQuickAccess(rows) {
  const groups = { running: [], feedback: [], error: [], done: [] };
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || row.sessionId == null) continue;
    if (row.state === "running") groups.running.push(row);
    else if (row.state === "feedback") groups.feedback.push(row);
    else if (row.state === "error") groups.error.push(row);
    else if (row.state === "done" || row.state === "manual") groups.done.push(row);
  }
  return {
    running: groups.running,
    feedback: groups.feedback,
    error: groups.error,
    done: groups.done,
    count: groups.running.length + groups.feedback.length + groups.error.length + groups.done.length
  };
}
function foldSubagents(items, lineage) {
  const list = items || [];
  const table = lineage || {};
  const kidsOf = /* @__PURE__ */ new Map();
  const foldedIds = /* @__PURE__ */ new Set();
  const byId = /* @__PURE__ */ new Map();
  for (const item of list) byId.set(String(item.sessionId), item);
  for (const item of list) {
    const id = String(item.sessionId);
    const info = table[id];
    const parentId = info && info.origin === "subagent" && info.parentSession ? String(info.parentSession) : null;
    if (!parentId || parentId === id || !byId.has(parentId)) continue;
    if (!kidsOf.has(parentId)) kidsOf.set(parentId, []);
    kidsOf.get(parentId).push(item);
    foldedIds.add(id);
  }
  return {
    topList: foldedIds.size ? list.filter((item) => !foldedIds.has(String(item.sessionId))) : list,
    kidsOf,
    foldedCount: foldedIds.size
  };
}
function shortId(id) {
  const raw = String(id == null ? "" : id);
  const tail = raw.startsWith("session-") ? raw.slice(8) : raw;
  if (!tail) return "";
  return tail.length <= 10 ? tail : tail.slice(0, 8) + "\u2026";
}
function openSubagentToast(result, name, where) {
  const label = name || "\u5B50\u4EE3\u7406";
  if (result === "ok") {
    return {
      kind: "ok",
      text: where === "sidebar" ? `\u5DF2\u6253\u5F00\u300C${label}\u300D` : `\u5DF2\u6253\u5F00\u300C${label}\u300D\u2014 \u5173\u6389\u8BBE\u7F6E\u5373\u53EF\u770B\u5230`
    };
  }
  if (result === "no-service") {
    return { kind: "err", text: "\u8FD9\u4E2A DSH \u7248\u672C\u6CA1\u6709\u5F00\u653E\u4F1A\u8BDD\u5207\u6362\u63A5\u53E3\uFF0C\u8BF7\u5728\u4FA7\u8FB9\u680F\u624B\u52A8\u5207\u6362" };
  }
  return {
    kind: "err",
    text: where === "sidebar" ? "\u6253\u4E0D\u5F00\u8FD9\u4E2A\u5B50\u4EE3\u7406\uFF1A\u8BF7\u9009\u4E2D\u5B83\u7684\u7236\u4F1A\u8BDD\uFF0C\u70B9\u6807\u9898\u680F\u7684\u300C/ N\u300D\u5B50\u4EE3\u7406\u76EE\u5F55" : "\u6253\u4E0D\u5F00\uFF1A\u8BF7\u5728\u4FA7\u8FB9\u680F\u9009\u4E2D\u5B83\u7684\u7236\u4F1A\u8BDD\uFF0C\u70B9\u6807\u9898\u680F\u7684\u300C/ N\u300D\u5B50\u4EE3\u7406\u76EE\u5F55"
  };
}
var TOAST_MIN_MS = 2600;
var TOAST_MAX_MS = 11e3;
function toastDurationFor(text, kind) {
  const chars = String(text == null ? "" : text).length;
  const readingMs = Math.round(chars / 6 * 1e3 * 1.4);
  const scaled = kind === "err" ? Math.round(readingMs * 1.25) : readingMs;
  return Math.min(TOAST_MAX_MS, Math.max(TOAST_MIN_MS, scaled));
}
function pathTail(p) {
  const parts = String(p == null ? "" : p).split(/[\\/]+/).filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}
function moveNoticeText(n) {
  const id = shortId(n && n.sessionId);
  if (n && n.kind === "moved") {
    const where = pathTail(n.targetPath);
    return `\u6392\u961F\u4E2D\u7684\u79FB\u52A8\u5DF2\u5B8C\u6210\uFF1A${id}${where ? ` \u2192 \u300C${where}\u300D` : ""}`;
  }
  const reason = String(n && n.reason || "").split("\n")[0].slice(0, 120);
  return `\u6392\u961F\u4E2D\u7684\u79FB\u52A8\u591A\u6B21\u5931\u8D25\u5DF2\u653E\u5F03\uFF1A${id}${reason ? `\uFF08${reason}\uFF09` : ""}\uFF0C\u53EF\u5728 \u8BBE\u7F6E \u2192 \u4F1A\u8BDD\u7BA1\u7406 \u2192 \u5F85\u79FB\u52A8\u961F\u5217 \u91CD\u65B0\u53D1\u8D77\u79FB\u52A8`;
}
function noticeToastPlan(raw, seenIds, max = 2) {
  const list = (Array.isArray(raw) ? raw : []).filter((n) => n && typeof n.id === "string" && typeof n.sessionId === "string" && (n.kind === "moved" || n.kind === "abandoned") && !seenIds.has(String(n.id))).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (!list.length) return { text: null, kind: "ok", ackIds: [] };
  const shown = list.slice(Math.max(0, list.length - Math.max(1, max)));
  const parts = shown.map(moveNoticeText);
  if (list.length > shown.length) parts.push(`\u53E6\u6709 ${list.length - shown.length} \u6761\u6392\u961F\u79FB\u52A8\u7684\u7ED3\u679C\uFF0C\u89C1 \u8BBE\u7F6E \u2192 \u4F1A\u8BDD\u7BA1\u7406 \u2192 \u5F85\u79FB\u52A8\u961F\u5217`);
  return {
    text: parts.join("\uFF1B"),
    kind: shown.some((n) => n.kind === "abandoned") ? "err" : "ok",
    ackIds: shown.map((n) => String(n.id))
  };
}
function foldOrphanSubagents(items, lineage) {
  const list = Array.isArray(items) ? items : [];
  const table = lineage && typeof lineage === "object" ? lineage : {};
  const rows = [];
  const orphans = [];
  for (const it of list) {
    const id = it && it.sessionId != null ? String(it.sessionId) : "";
    const info = id ? table[id] : null;
    if (info && info.origin === "subagent") orphans.push(it);
    else rows.push(it);
  }
  return { rows, orphans };
}
function branchTimeKey(item) {
  const c = Number(item && item.createdAt);
  if (Number.isFinite(c) && c > 0) return c;
  const u = Number(item && item.updatedAt);
  if (Number.isFinite(u) && u > 0) return u;
  return 0;
}
function ascBranchTime(a, b) {
  const ta = String((a && a.sessionId) ?? "");
  const tb = String((b && b.sessionId) ?? "");
  return branchTimeKey(a) - branchTimeKey(b) || ta.localeCompare(tb);
}
function branchParentOf(id, table) {
  const info = table[id];
  if (!info || typeof info !== "object") return null;
  if (info.origin === "subagent") return null;
  const p = info.parentSession ? String(info.parentSession) : null;
  if (!p || p === id) return null;
  return p;
}
function foldBranches(items, lineage) {
  const list = Array.isArray(items) ? items : [];
  const table = lineage && typeof lineage === "object" ? lineage : {};
  const byId = /* @__PURE__ */ new Map();
  for (const it of list) {
    if (it == null || it.sessionId == null) continue;
    byId.set(String(it.sessionId), it);
  }
  const maxWalk = Object.keys(table).length + list.length + 2;
  const anchorMemo = /* @__PURE__ */ new Map();
  function resolveAnchor(id) {
    if (anchorMemo.has(id)) return anchorMemo.get(id);
    const seen = /* @__PURE__ */ new Set([id]);
    let cur = id;
    let steps = 0;
    let anchor = null;
    while (true) {
      const p = branchParentOf(cur, table);
      if (!p) {
        anchor = steps === 0 ? null : cur;
        break;
      }
      if (seen.has(p)) break;
      seen.add(p);
      steps++;
      if (byId.has(p)) {
        if (!branchParentOf(p, table)) {
          anchor = p;
          break;
        }
        cur = p;
        if (steps > maxWalk) break;
        continue;
      }
      if (!branchParentOf(p, table)) {
        anchor = p;
        break;
      }
      cur = p;
      if (steps > maxWalk) break;
    }
    anchorMemo.set(id, anchor);
    return anchor;
  }
  const groupsOf = /* @__PURE__ */ new Map();
  const anchorOfRow = /* @__PURE__ */ new Map();
  let foldedCount = 0;
  for (const it of list) {
    if (it == null || it.sessionId == null) continue;
    const id = String(it.sessionId);
    if (!branchParentOf(id, table)) continue;
    const anchor = resolveAnchor(id);
    if (!anchor || anchor === id) continue;
    if (!groupsOf.has(anchor)) groupsOf.set(anchor, []);
    groupsOf.get(anchor).push(it);
    anchorOfRow.set(it, anchor);
    foldedCount++;
  }
  const earliest = /* @__PURE__ */ new Set();
  for (const [anchor, members] of groupsOf) {
    members.sort(ascBranchTime);
    if (!byId.has(anchor)) earliest.add(members[0]);
  }
  const topList = [];
  const emitted = /* @__PURE__ */ new Set();
  for (const it of list) {
    const anchor = it == null ? void 0 : anchorOfRow.get(it);
    if (anchor === void 0) {
      topList.push(it);
      continue;
    }
    if (!byId.has(anchor) && !emitted.has(anchor) && earliest.has(it)) {
      emitted.add(anchor);
      topList.push({ syntheticRoot: anchor, sessionId: "dsm-src:" + anchor });
    }
  }
  for (const [anchor, members] of groupsOf) {
    if (!members.length) groupsOf.delete(anchor);
  }
  return { topList, branchGroupsOf: groupsOf, foldedCount, groupCount: groupsOf.size };
}
function applyTagFilter(list, tagId) {
  const items = Array.isArray(list) ? list : [];
  if (!tagId) return items;
  const want = String(tagId);
  return items.filter((item) => {
    const tags = item && item.tags;
    return Array.isArray(tags) && tags.some((t) => String(t) === want);
  });
}
function tagDeleteConfirm(name) {
  return `\u5220\u9664\u6807\u7B7E\u300C${String(name == null ? "" : name) || "(\u672A\u547D\u540D)"}\u300D\uFF1F\u53EA\u5220\u6807\u7B7E\uFF0C\u4E0D\u4F1A\u5220\u9664\u4F1A\u8BDD\uFF1B\u6253\u8FC7\u8FD9\u4E2A\u6807\u7B7E\u7684\u4F1A\u8BDD\u53EA\u662F\u5931\u53BB\u5B83\u3002`;
}
var SAVED_VIEWS = ["all", "active", "archived", "starred", "review", "empty", "trash"];
var SAVED_SORTS = ["newest", "oldest", "title", "priority"];
function filterSnapshotOf({ filter = "all", workspaceFilter = "all", sortBy = "newest", tagFilter = "" } = {}) {
  return {
    view: SAVED_VIEWS.includes(filter) ? filter : "all",
    workspace: typeof workspaceFilter === "string" && workspaceFilter ? workspaceFilter : "all",
    sort: SAVED_SORTS.includes(sortBy) ? sortBy : "newest",
    tag: typeof tagFilter === "string" ? tagFilter : ""
  };
}
function filterShapeFromSaved(item) {
  const f = item && item.filters && typeof item.filters === "object" && !Array.isArray(item.filters) ? item.filters : {};
  const degraded = [];
  let view = typeof f.view === "string" && SAVED_VIEWS.includes(f.view) ? f.view : "all";
  if (view === "all" && f.view !== "all") degraded.push("view");
  let workspace = typeof f.workspace === "string" && f.workspace ? f.workspace : "all";
  if (workspace === "all" && f.workspace !== "all") degraded.push("workspace");
  let sort = typeof f.sort === "string" && SAVED_SORTS.includes(f.sort) ? f.sort : "newest";
  if (sort === "newest" && f.sort !== "newest") degraded.push("sort");
  let tag = typeof f.tag === "string" ? f.tag : "";
  if (tag === "" && f.tag !== "") degraded.push("tag");
  return { view, workspace, sort, tag, degraded };
}
function remainingRows(visibleTotal, renderedVisible) {
  if (visibleTotal == null || visibleTotal === "") return null;
  const total = Number(visibleTotal);
  if (!Number.isFinite(total)) return null;
  const shown = Number(renderedVisible);
  const shownCount = Number.isFinite(shown) ? Math.max(0, Math.floor(shown)) : 0;
  return Math.max(0, Math.max(0, Math.floor(total)) - shownCount);
}
function collapsedVisibleTotal(groupCount, trashInGroup) {
  if (groupCount == null || trashInGroup == null) return null;
  const total = Number(groupCount);
  const trash = Number(trashInGroup);
  if (!Number.isFinite(total) || !Number.isFinite(trash)) return null;
  return Math.max(0, Math.floor(total) - Math.max(0, Math.floor(trash)));
}
function countRenderedVisible(rows, visibleIds) {
  if (!Array.isArray(rows) || !visibleIds || typeof visibleIds.has !== "function") return 0;
  let n = 0;
  for (const row of rows) {
    if (!row || row.pluginHidden) continue;
    if (row.id && visibleIds.has(row.id)) n++;
  }
  return n;
}
function aliveSessionCount(sessions, hiddenIds) {
  if (!Array.isArray(sessions) || !sessions.length) return null;
  let alive = 0;
  let seen = 0;
  for (const node of sessions) {
    if (!node || node.id == null) continue;
    const id = String(node.id);
    if (!id) continue;
    seen++;
    if (node.blank) continue;
    if (hiddenIds && typeof hiddenIds.has === "function" && hiddenIds.has(id)) continue;
    alive++;
  }
  return seen === 0 ? null : alive;
}
function shouldHideEmptyGroup(aliveCount, containsCurrent) {
  if (containsCurrent === true) return false;
  if (aliveCount == null) return false;
  return Number(aliveCount) === 0;
}
var WS_UNGROUPED = "__ungrouped__";
var WS_GONE = "__workspace_gone__";
var WS_SENTINELS = Object.freeze([WS_UNGROUPED, WS_GONE]);
function isWorkspaceSentinel(value) {
  return WS_SENTINELS.includes(value);
}
function matchWorkspaceFilter(item, workspaceFilter = "all") {
  const sel = typeof workspaceFilter === "string" && workspaceFilter ? workspaceFilter : "all";
  if (sel === "all") return true;
  const it = item && typeof item === "object" ? item : {};
  const path = typeof it.workspacePath === "string" ? it.workspacePath : "";
  const hasPath = typeof it.hasWorkspace === "boolean" ? it.hasWorkspace : !!path;
  if (sel === WS_UNGROUPED) return !hasPath;
  if (sel === WS_GONE) return hasPath && it.workspaceGone === true;
  return path === sel;
}
function dragAutoScrollStep({ y, top, bottom, edge = 64, maxStep = 20, minZone = 24 } = {}) {
  const nums = [y, top, bottom, edge, maxStep, minZone].map(Number);
  if (!nums.every((n) => Number.isFinite(n))) return 0;
  const height = bottom - top;
  if (!(height > 0) || !(maxStep > 0)) return 0;
  const zone = Math.min(edge, Math.max(minZone, height * 0.25), Math.max(0, height / 2 - 1));
  if (!(zone > 0)) return 0;
  if (y < top + zone) return -Math.ceil(maxStep * Math.min(1, (top + zone - y) / zone));
  if (y > bottom - zone) return Math.ceil(maxStep * Math.min(1, (y - (bottom - zone)) / zone));
  return 0;
}
function overflowPlan(text, more) {
  const raw = typeof text === "string" ? text : "";
  const unknown = more == null || !Number.isFinite(Number(more));
  const remaining = unknown ? 0 : Math.max(0, Math.floor(Number(more)));
  const m = raw.match(/(\d[\d,]*)/);
  const base = m ? Number(m[1].replace(/,/g, "")) : null;
  if (base === null || unknown) {
    return { text: raw, hide: false, base, more: unknown ? null : remaining, changed: false };
  }
  if (remaining === 0) {
    return { text: raw, hide: base > 0, base, more: 0, changed: false };
  }
  if (remaining === base) {
    return { text: raw, hide: false, base, more: remaining, changed: false };
  }
  return {
    text: raw.slice(0, m.index) + String(remaining) + raw.slice(m.index + m[1].length),
    hide: false,
    base,
    more: remaining,
    changed: true
  };
}
var QA_RECENT_WINDOW_MS = 12 * 60 * 60 * 1e3;
var QA_RECENT_LIMIT = 8;
var QA_SECTION_LIMIT = 6;
var QA_MARKED_MAX_PRIORITY = 2;
function idSetOf(v) {
  if (v instanceof Set) return v;
  const out = /* @__PURE__ */ new Set();
  if (Array.isArray(v)) {
    for (const x of v) if (x != null) out.add(String(x));
  } else if (v != null) {
    out.add(String(v));
  }
  return out;
}
function agoLabel(ts, now = Date.now()) {
  const t = Number(ts);
  const n = Number(now);
  if (!Number.isFinite(t) || t <= 0 || !Number.isFinite(n)) return "";
  const d = n - t;
  if (d < 0) return "";
  if (d < 6e4) return "\u521A\u521A";
  const min = Math.floor(d / 6e4);
  if (min < 60) return `${min} \u5206\u949F\u524D`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} \u5C0F\u65F6\u524D`;
  const day = Math.floor(hr / 24);
  if (day < 30) return `${day} \u5929\u524D`;
  return `${Math.floor(day / 30)} \u4E2A\u6708\u524D`;
}
function summaryCounts(rows) {
  const out = { running: 0, feedback: 0, error: 0, done: 0, attention: 0 };
  const keys = ["running", "feedback", "error", "done"];
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row || row.sessionId == null) continue;
    const key = row.state === "manual" ? "done" : row.state;
    if (!keys.includes(key)) continue;
    out[key] += 1;
    out.attention += 1;
  }
  return out;
}
function markBadges(item) {
  const it = item || {};
  const out = [];
  if (it.starred) out.push("\u2605");
  if (it.review) out.push("\u5F85\u56DE\u770B");
  const p = Number(it.priority);
  if (Number.isInteger(p) && p >= 1 && p <= QA_MARKED_MAX_PRIORITY) out.push(`P${p}`);
  return out;
}
function mergeActivityItems(storeRows, metaById) {
  const out = [];
  const metaOf = (id) => {
    if (!metaById) return {};
    if (typeof metaById.get === "function") return metaById.get(id) || {};
    return metaById[id] || {};
  };
  for (const raw of Array.isArray(storeRows) ? storeRows : []) {
    if (!raw || raw.blank === true) continue;
    if (raw.id == null) continue;
    const id = String(raw.id);
    const meta = metaOf(id);
    const title = raw.displayTitle || raw.title || meta.title || "";
    out.push({
      sessionId: id,
      title: typeof title === "string" ? title : "",
      workspaceTitle: meta.workspaceTitle,
      updatedAt: typeof raw.updatedAt === "number" ? raw.updatedAt : void 0,
      starred: meta.starred,
      priority: meta.priority,
      review: meta.review,
      tags: meta.tags
    });
  }
  return out;
}
function foldActivityItems(items, lineage, titleOf) {
  const list = Array.isArray(items) ? items : [];
  if (!list.length) return [];
  const lookup = (id) => {
    if (!lineage) return null;
    if (typeof lineage.get === "function") return lineage.get(id) || null;
    return lineage[id] || null;
  };
  const parentIdOf = (id) => {
    const info = lookup(id);
    if (!info || info.origin !== "subagent" || !info.parentSession) return null;
    const pid = String(info.parentSession);
    return pid && pid !== String(id) ? pid : null;
  };
  const topParentOf = (id) => {
    let cur = String(id);
    for (let i = 0; i < 16; i += 1) {
      const pid = parentIdOf(cur);
      if (!pid) return cur;
      cur = pid;
    }
    return null;
  };
  const prioOf = (v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 5 ? n : null;
  };
  const byId = /* @__PURE__ */ new Map();
  for (const it of list) {
    if (!it || it.sessionId == null) continue;
    const id = String(it.sessionId);
    if (!byId.has(id)) byId.set(id, it);
  }
  const makeRow = (id) => {
    const own = byId.get(id) || {};
    return {
      sessionId: id,
      title: own.title || (typeof titleOf === "function" ? titleOf(id) : "") || "",
      workspaceTitle: own.workspaceTitle || "",
      updatedAt: typeof own.updatedAt === "number" ? own.updatedAt : void 0,
      starred: own.starred === true,
      review: own.review === true,
      priority: prioOf(own.priority),
      subagentCount: 0
    };
  };
  const merge = (target, src) => {
    if (typeof src.updatedAt === "number") {
      target.updatedAt = typeof target.updatedAt === "number" ? Math.max(target.updatedAt, src.updatedAt) : src.updatedAt;
    }
    if (src.starred === true) target.starred = true;
    if (src.review === true) target.review = true;
    const p = prioOf(src.priority);
    if (p != null) target.priority = target.priority == null ? p : Math.min(target.priority, p);
    if (!target.workspaceTitle && src.workspaceTitle) target.workspaceTitle = src.workspaceTitle;
    if (!target.title && src.title) target.title = src.title;
    target.subagentCount += 1;
  };
  const rows = /* @__PURE__ */ new Map();
  for (const id of byId.keys()) rows.set(id, makeRow(id));
  const folded = /* @__PURE__ */ new Set();
  for (const id of byId.keys()) {
    if (!parentIdOf(id)) continue;
    const root = topParentOf(id);
    if (!root || root === id) continue;
    if (!rows.has(root)) rows.set(root, makeRow(root));
    merge(rows.get(root), byId.get(id));
    folded.add(id);
  }
  const out = [];
  for (const [id, row] of rows) {
    if (folded.has(id)) continue;
    out.push(row);
  }
  return out;
}
function recentActiveRows(items, { now = Date.now(), windowMs = QA_RECENT_WINDOW_MS, limit = QA_RECENT_LIMIT, exclude = null } = {}) {
  const skip = idSetOf(exclude);
  const list = [];
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || item.sessionId == null) continue;
    const id = String(item.sessionId);
    if (skip.has(id)) continue;
    const ts = Number(item.updatedAt);
    if (!Number.isFinite(ts) || ts <= 0) continue;
    if (now - ts > windowMs) continue;
    list.push({
      sessionId: id,
      title: item.title || "",
      workspaceTitle: item.workspaceTitle || "",
      updatedAt: ts,
      // v0.5.2：折叠后的父行带子代理数，UI 显示「▸ N 子代理」。
      subagentCount: Number(item.subagentCount) || 0
    });
  }
  list.sort((a, b) => b.updatedAt - a.updatedAt);
  const cap = Math.max(0, Math.floor(Number(limit)) || 0);
  return {
    rows: list.slice(0, cap).map((r) => ({ ...r, ago: agoLabel(r.updatedAt, now) })),
    total: list.length
  };
}
function normalizeCollapsed(input) {
  const out = {};
  if (!input || typeof input !== "object" || Array.isArray(input)) return out;
  for (const k of Object.keys(input)) {
    if (typeof k === "string" && k && input[k]) out[k] = true;
  }
  return out;
}
var QA_MARKED_KINDS = Object.freeze(["star", "review", "priority"]);
var QA_MARKED_KIND_LABEL = Object.freeze({
  star: "\u2605 \u6536\u85CF",
  review: "\u5F85\u56DE\u770B",
  priority: "\u9AD8\u4F18\u5148\u7EA7"
});
var QA_MARKED_KIND_HINT = Object.freeze({
  star: "\u6211\u6253\u4E86\u661F\u53F7\u7684\u4F1A\u8BDD",
  review: "\u6807\u4E86\u5F85\u56DE\u770B\u3001\u8FD8\u6CA1\u56DE\u770B\u7684",
  priority: "P1-P2 \u7684\u4F1A\u8BDD"
});
function markKindOf(item) {
  const it = item || {};
  if (it.starred === true) return "star";
  if (it.review === true) return "review";
  const p = Number(it.priority);
  if (Number.isInteger(p) && p >= 1 && p <= QA_MARKED_MAX_PRIORITY) return "priority";
  return "";
}
function markedRowsByKind(items, { now = Date.now(), limit = QA_SECTION_LIMIT, exclude = null } = {}) {
  const skip = idSetOf(exclude);
  const cap = Math.max(0, Math.floor(Number(limit)) || 0);
  const buckets = { star: [], review: [], priority: [] };
  for (const item of Array.isArray(items) ? items : []) {
    if (!item || item.sessionId == null) continue;
    const id = String(item.sessionId);
    if (skip.has(id)) continue;
    const kind = markKindOf(item);
    if (!kind) continue;
    const p = Number(item.priority);
    buckets[kind].push({
      sessionId: id,
      title: item.title || "",
      workspaceTitle: item.workspaceTitle || "",
      updatedAt: Number(item.updatedAt) || 0,
      subagentCount: Number(item.subagentCount) || 0,
      badges: markBadges(item),
      kind,
      order: Number.isInteger(p) && p >= 1 && p <= 5 ? p : 99
    });
  }
  const out = {};
  for (const kind of QA_MARKED_KINDS) {
    const list = buckets[kind];
    list.sort((a, b) => a.order - b.order || b.updatedAt - a.updatedAt);
    out[kind] = {
      rows: list.slice(0, cap).map(({ order, ...r }) => ({ ...r, ago: agoLabel(r.updatedAt, now) })),
      total: list.length
    };
  }
  return out;
}
function markUnreadLabel(manualUnread) {
  return manualUnread ? "\u6807\u8BB0\u5DF2\u8BFB" : "\u6807\u8BB0\u672A\u8BFB";
}
function moveCapabilityOf(capabilities, names = ["relocateSession", "move"]) {
  const actions = capabilities && capabilities.actions;
  if (!actions) return { available: false, reason: "\u6B63\u5728\u68C0\u67E5\u5F53\u524D\u7248\u672C\u7684\u79FB\u52A8\u80FD\u529B" };
  for (const name of names) {
    const entry = actions[name];
    if (entry && typeof entry === "object") {
      return { available: !!entry.available, reason: entry.reason || null };
    }
  }
  return { available: false, reason: "\u6B63\u5728\u68C0\u67E5\u5F53\u524D\u7248\u672C\u7684\u79FB\u52A8\u80FD\u529B" };
}
function moveTargets(workspaces, currentPath) {
  const list = Array.isArray(workspaces) ? workspaces : [];
  return list.filter((w) => w && typeof w.path === "string" && w.path).map((w) => {
    const name = w.title || w.path.split(/[\\/]/).filter(Boolean).pop() || w.workspaceId || w.path;
    const current = !!currentPath && w.path === currentPath;
    return { path: w.path, label: current ? name + "\uFF08\u5F53\u524D\uFF09" : name, current };
  });
}
function menuChannelOf(hasContextMenusService, domInjected) {
  if (hasContextMenusService) return "contextMenus";
  return domInjected ? "dom" : null;
}

// src/workspace-archive-core.js
function workspaceKeyOf(raw) {
  if (typeof raw !== "string") return "";
  const trimmed = raw.trim();
  if (!trimmed) return "";
  let key = trimmed.replace(/\\/g, "/");
  const unc = key.startsWith("//");
  key = key.replace(/\/{2,}/g, "/");
  if (unc) key = "/" + key;
  while (key.length > 1 && key.endsWith("/")) key = key.slice(0, -1);
  return key.toLowerCase();
}
function visibleItemsAfterWorkspaceFold(items, keys, peekPath = "") {
  const list = Array.isArray(items) ? items : [];
  const folded = /* @__PURE__ */ new Set();
  for (const raw of Array.isArray(keys) ? keys : []) {
    const key = workspaceKeyOf(raw);
    if (key) folded.add(key);
  }
  if (peekPath) folded.delete(workspaceKeyOf(peekPath));
  if (folded.size === 0) return list;
  return list.filter((item) => item && typeof item === "object" && !folded.has(workspaceKeyOf(item.workspacePath)));
}

// src/background-jobs.js
var ACTIVE_JOB_STATUSES = Object.freeze(["running", "stopping"]);
var JOB_BADGE_MAX_ROWS = 6;
function jobDurationLabel(ms) {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "";
  if (ms < 1e3) return "\u4E0D\u8DB3 1 \u79D2";
  const sec = Math.floor(ms / 1e3);
  if (sec < 60) return `${sec} \u79D2`;
  const min = Math.floor(sec / 60);
  if (min < 60) return `${min} \u5206\u949F`;
  const hr = Math.floor(min / 60);
  if (hr < 24) return `${hr} \u5C0F\u65F6`;
  return `${Math.floor(hr / 24)} \u5929`;
}
function jobBadgeText(count, open) {
  const n = Number.isFinite(Number(count)) ? Math.max(0, Math.floor(Number(count))) : 0;
  if (!n) return "";
  return (open ? "\u25BE " : "\u25B8 ") + n;
}

// src/client/capsule-link.js
var CAPSULE_DISPLAY_KEY = "dsh.netease-lyrics.display.v1";
var CAPSULE_NOTICE_KEY = "dsh.netease-lyrics.notice.v1";
var CAPSULE_COLOR_KEY = "dsh.netease-lyrics.colors.v1";
var CAPSULE_EVENTS = Object.freeze([
  "dsh-netease-lyrics-display",
  "dsh-netease-lyrics-notice",
  "dsh-netease-lyrics-colors"
]);
var FOLLOW_PRESET = "follow-capsule";
var CAPSULE_STYLES = Object.freeze([
  "default",
  "frosted",
  "wishes",
  "ember",
  "arknights",
  "persona",
  "solid"
]);
var CAPSULE_STYLE_LABEL = Object.freeze({
  default: "\u9ED8\u8BA4\uFF08\u6BDB\u73BB\u7483\u5706\u89D2\uFF09",
  frosted: "\u6E10\u53D8\u73BB\u7483",
  wishes: "\u9759\u8C27\u795D\u613F\uFF08\u7D2B\u84DD\u67D4\u5149\uFF09",
  ember: "\u6697\u591C\u4F59\u70EC\uFF08\u70AD\u706B\u4F59\u6E29\uFF09",
  arknights: "\u65B9\u821F\u89C2\u6D4B\uFF08HUD \u5207\u89D2\uFF09",
  persona: "\u6708\u76F8\u5F15\u8DEF\uFF08P3 \u6708\u591C\uFF09",
  solid: "\u5B9E\u5E95\u5361\u7247"
});
var CAPSULE_FOLLOW_READY = Object.freeze(["default", "frosted", "wishes", "ember", "solid"]);
var CAPSULE_FALLBACK_STYLE = Object.freeze({ arknights: "mono-hud", persona: "moon" });
var QA_STYLE_VAR_KEYS = Object.freeze([
  "--dsmqa-bg",
  "--dsmqa-solid",
  "--dsmqa-fg",
  "--dsmqa-border",
  "--dsmqa-blur",
  "--dsmqa-radius",
  "--dsmqa-width",
  "--dsmqa-note",
  "--dsmqa-wash",
  "--dsmqa-grain",
  "--dsmqa-glow",
  "--dsmqa-sat"
]);
var HEX6 = /^#[0-9a-f]{6}$/i;
var clamp = (n, lo, hi) => n < lo ? lo : n > hi ? hi : n;
var num = (raw, fallback) => {
  const n = Number(raw);
  return Number.isFinite(n) ? n : fallback;
};
function capsuleStyleOf(raw) {
  const s = typeof raw === "string" ? raw.trim().toLowerCase() : "";
  return CAPSULE_STYLES.includes(s) ? s : "default";
}
function hexOr(raw, fallback) {
  return typeof raw === "string" && HEX6.test(raw) ? raw.toLowerCase() : fallback;
}
function withAlpha(hex, alpha) {
  const a = Math.round(clamp(num(alpha, 1), 0, 1) * 255).toString(16).padStart(2, "0");
  return hex + a;
}
function normalizeCapsuleConfig(input) {
  const display = input && typeof input.display === "object" && input.display ? input.display : {};
  const notice = input && typeof input.notice === "object" && input.notice ? input.notice : {};
  const colors = input && typeof input.colors === "object" && input.colors ? input.colors : {};
  return {
    style: capsuleStyleOf(display.capsuleStyle),
    // 胶囊面板不透明度 20–100（整数百分比），读时夹逼到合法域。
    panelOpacity: clamp(Math.round(num(display.panelOpacity, 100)), 20, 100),
    grain: clamp(num(notice.glassGrain, 30), 0, 100),
    tint: clamp(num(notice.glassTint, 35), 0, 100),
    ring: clamp(num(notice.glassRing, 70), 0, 100),
    accent: hexOr(notice.glassAccent, "#8b7cff"),
    akAccent: typeof notice.akAccent === "string" && notice.akAccent !== "theme" ? hexOr(notice.akAccent, "#5B8DEF") : "#5B8DEF",
    emberGlow: clamp(num(notice.emberGlow, 100), 0, 200),
    emberSpark: clamp(num(notice.emberSpark, 100), 0, 200),
    emberHalo: clamp(num(notice.emberHalo, 100), 0, 200),
    emberPace: clamp(num(notice.emberPace, 100), 50, 200),
    activeColor: hexOr(colors.active, "")
  };
}
function asCapsuleConfig(config) {
  const v = config && typeof config === "object" ? config : null;
  if (v && typeof v.style === "string" && typeof v.panelOpacity === "number") return v;
  return normalizeCapsuleConfig(v);
}
function capsuleFollowInfo(config) {
  const cfg = asCapsuleConfig(config);
  const ready = CAPSULE_FOLLOW_READY.includes(cfg.style);
  return {
    style: cfg.style,
    label: CAPSULE_STYLE_LABEL[cfg.style] || CAPSULE_STYLE_LABEL.default,
    ready,
    fallback: ready ? "" : CAPSULE_FALLBACK_STYLE[cfg.style] || ""
  };
}
function qaVarsFromCapsule(config, detail) {
  const cfg = asCapsuleConfig(config);
  const d = detail && typeof detail === "object" ? detail : {};
  const alpha = clamp(
    Number.isFinite(d.opacity) ? d.opacity : cfg.panelOpacity / 100,
    0.3,
    1
  );
  const radius = Number.isFinite(d.radius) ? d.radius : null;
  const blur = Number.isFinite(d.blur) ? d.blur : null;
  const width = Number.isFinite(d.width) ? d.width : null;
  const vars = {};
  const base = (bgRgb, solid, fg, border, defBlur, defRadius, note, wash, grain, glow, sat) => {
    vars["--dsmqa-bg"] = `rgba(${bgRgb},${alpha.toFixed(2)})`;
    vars["--dsmqa-solid"] = solid;
    vars["--dsmqa-fg"] = fg;
    vars["--dsmqa-border"] = border;
    vars["--dsmqa-blur"] = (blur != null ? blur : defBlur) + "px";
    vars["--dsmqa-radius"] = (radius != null ? radius : defRadius) + "px";
    vars["--dsmqa-width"] = (width != null ? width : 760) + "px";
    vars["--dsmqa-note"] = note;
    vars["--dsmqa-wash"] = wash || "none";
    vars["--dsmqa-grain"] = String(clamp(num(grain, 0), 0, 1));
    vars["--dsmqa-glow"] = glow || "transparent";
    vars["--dsmqa-sat"] = String(num(sat, 1));
  };
  const grain01 = clamp(cfg.grain / 100, 0, 1);
  const ringA = clamp(0.14 + cfg.ring / 100 * 0.26, 0.14, 0.6).toFixed(2);
  switch (cfg.style) {
    case "frosted":
      base(
        "26,27,32",
        "#1A1B20",
        "#F3F1EA",
        `rgba(139,124,255,${ringA})`,
        20,
        14,
        "rgba(243,241,234,.55)",
        `linear-gradient(135deg,${withAlpha("#8b7cff", cfg.tint / 100 * 0.26)},transparent 46%,${withAlpha(cfg.accent, cfg.tint / 100 * 0.22)})`,
        grain01 * 0.5,
        `rgba(139,124,255,${(0.1 + cfg.ring / 100 * 0.18).toFixed(2)})`,
        1.3
      );
      break;
    case "wishes":
      base(
        "18,20,44",
        "#12142C",
        "#E8E9FF",
        "rgba(199,204,255,.30)",
        26,
        16,
        "rgba(232,233,255,.58)",
        "linear-gradient(135deg,rgba(207,212,255,.26),rgba(91,103,216,.30))",
        0.18,
        "rgba(126,138,255,.34)",
        1.25
      );
      break;
    case "ember":
      base(
        "13,7,5",
        "#0D0705",
        "#FFE9DA",
        `rgba(255,140,66,${(0.14 + cfg.emberHalo / 200 * 0.14).toFixed(2)})`,
        16,
        12,
        "rgba(255,233,218,.55)",
        `radial-gradient(ellipse 70% 46% at 50% 0%,rgba(255,120,60,${(cfg.emberHalo / 200 * 0.16).toFixed(2)}),transparent 72%),linear-gradient(158deg,rgba(42,15,8,.42),rgba(13,7,5,.62))`,
        clamp(cfg.emberSpark / 200 * 0.3, 0, 0.32),
        `rgba(255,110,50,${(cfg.emberGlow / 200 * 0.22).toFixed(2)})`,
        1.08
      );
      break;
    case "solid":
      base(
        "20,20,22",
        "#141416",
        "#F2F2F2",
        "rgba(255,255,255,.10)",
        0,
        12,
        "rgba(242,242,242,.55)",
        "none",
        0,
        "transparent",
        1
      );
      vars["--dsmqa-bg"] = `rgba(20,20,22,${clamp(Number.isFinite(d.opacity) ? d.opacity : 1, 0.3, 1).toFixed(2)})`;
      break;
    case "arknights":
      base(
        "14,16,18",
        "#0E1012",
        "#E6EDF2",
        `rgba(${hexToRgbTriplet(cfg.akAccent)},${ringA})`,
        18,
        8,
        "rgba(230,237,242,.55)",
        `repeating-linear-gradient(0deg,${withAlpha(cfg.akAccent, 0.06)} 0 1px,transparent 1px 4px)`,
        grain01 * 0.2,
        `rgba(${hexToRgbTriplet(cfg.akAccent)},0.16)`,
        1.1
      );
      break;
    case "persona":
      base(
        "12,16,28",
        "#0C101C",
        "#EAF1FF",
        "rgba(127,184,255,.26)",
        22,
        16,
        "rgba(234,241,255,.55)",
        "radial-gradient(circle at calc(100% - 22px) 22px,rgba(238,244,255,.16) 0 9px,transparent 10px),linear-gradient(150deg,rgba(127,184,255,.16),transparent 60%)",
        0.14,
        "rgba(127,184,255,.24)",
        1.15
      );
      break;
    case "default":
    default:
      base(
        "24,24,26",
        "#18181A",
        "#F1EFE8",
        "rgba(127,127,127,.22)",
        14,
        14,
        "rgba(241,239,232,.55)",
        "none",
        0,
        "transparent",
        1
      );
      break;
  }
  if (cfg.activeColor) {
    const rgb = hexToRgbTriplet(cfg.activeColor);
    vars["--dsmqa-glow"] = `rgba(${rgb},0.20)`;
    if (cfg.style === "default" || cfg.style === "solid") {
      vars["--dsmqa-border"] = `rgba(${rgb},0.28)`;
    }
  }
  return vars;
}
function hexToRgbTriplet(hex) {
  const v = typeof hex === "string" && HEX6.test(hex) ? hex.slice(1) : "";
  if (v.length !== 6) return "127,127,127";
  const r = parseInt(v.slice(0, 2), 16);
  const g = parseInt(v.slice(2, 4), 16);
  const b = parseInt(v.slice(4, 6), 16);
  return `${r},${g},${b}`;
}

// src/client/index.jsx
var import_jsx_runtime = require("react/jsx-runtime");
var inject = ["slots"];
function DsmNavGlider({ active, rootSel = ".dsm-nav", attr = "data-dsm-nav", cls = "dsm-navglider" }) {
  const [box, setBox] = (0, import_react.useState)(null);
  (0, import_react.useEffect)(() => {
    const pick = () => {
      const root = document.querySelector(rootSel);
      const node = root && root.querySelector("[" + attr + '="' + active + '"]');
      if (!node) {
        setBox(null);
        return;
      }
      setBox({ left: node.offsetLeft, width: node.offsetWidth, top: node.offsetTop });
    };
    pick();
    let ro = null;
    try {
      if (typeof ResizeObserver === "function") {
        ro = new ResizeObserver(pick);
        ro.observe(document.body);
      }
    } catch (e) {
    }
    window.addEventListener("resize", pick);
    return () => {
      window.removeEventListener("resize", pick);
      if (ro) {
        try {
          ro.disconnect();
        } catch (e) {
        }
      }
    };
  }, [active, rootSel, attr]);
  if (!box) return null;
  return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
    "span",
    {
      className: cls,
      "aria-hidden": "true",
      style: { transform: "translateX(" + box.left + "px)", width: box.width + "px", top: box.top + "px" }
    }
  );
}
var DSM_SETTINGS_TABS = [
  { id: "appearance", label: "\u5916\u89C2" },
  { id: "archive", label: "\u5F52\u6863" },
  { id: "storage", label: "\u5B58\u50A8\u4E0E\u6807\u7B7E" },
  { id: "host", label: "\u5BBF\u4E3B\u96C6\u6210" }
];
var PANEL_PREFS_KEY = "dsm-panel-prefs-v1";
function loadPanelPrefs() {
  try {
    return JSON.parse(localStorage.getItem(PANEL_PREFS_KEY) || "{}") || {};
  } catch (e) {
    return {};
  }
}
var CSS = `
/* \u517C\u5BB9 shim\uFF082026-09-30 \u5BF9 0.2.0-rc.2 \u5B9E\u6D4B\uFF09\uFF1A\u5F53\u524D runtime \u7684\u8BBE\u8BA1\u4EE4\u724C\u4E0D\u518D\u63D0\u4F9B
   fill-elevated / fill-subtle / fill-secondary / label-inverted / state-warning-primary
   \u8FD9\u51E0\u4E2A alias\uFF0C\u7F3A\u4F4D\u4F1A\u8BA9\u8F93\u5165\u6846\u3001\u4E0B\u62C9\u6846\u3001\u5361\u7247\u3001\u5FBD\u6807\u6574\u4F53\u56DE\u9000\u6210\u900F\u660E\u3002\u8FD9\u91CC\u628A\u5B83\u4EEC\u91CD\u6620\u5C04
   \u5230 runtime \u73B0\u6709 token\uFF08\u5B98\u65B9 Input/Pill \u5206\u522B\u7528 bg-layer-1 / bg-layer-2\uFF09\u3002
   2026-12-21 \u5BF9 0.2.2 \u590D\u6838\uFF1ADSH \u7684\u4E3B\u9898 token \u73B0\u5728\u5B9A\u4E49\u5728 body\uFF08theme \u6837\u5F0F\u8868\u7684 body{\u2026}
   \u4E0E ThemePresenter \u5199\u8FDB body.style \u7684 inline \u53D8\u91CF\uFF09\uFF0C:root \u4E0A\u5E76\u6CA1\u6709 --dsw-alias-bg-layer-*\u3002
   :where(:root) \u7684\u91CD\u6620\u5C04\u5728\u6839\u4E0A\u5F15\u7528\u4E0D\u5230\u88AB\u6620\u5C04\u53D8\u91CF\uFF0C\u6309\u300C\u8BA1\u7B97\u503C\u65E0\u6548\u300D\u7EE7\u627F\u4E0B\u53BB\uFF0C\u7B49\u4E8E\u5168\u5C40\u5931\u6548
   \uFF08\u5361\u7247/\u8F93\u5165\u6846/badge \u5E95\u8272\u5168\u900F\u660E\uFF09\u3002\u9009\u62E9\u5668\u6539\u4E3A :where(body)\uFF08\u96F6\u7279\u5F02\u6027\uFF0C\u5B98\u65B9\u6062\u590D\u5B9A\u4E49\u65F6
   \u4ECD\u81EA\u52A8\u80DC\u51FA\uFF09\u3002state-warning-primary \u662F\u65E7\u540D\uFF0C\u73B0\u540D state-warn-primary\uFF1B
   stroke-border-default \u5DF2\u6D88\u5931\uFF0C\u9000\u56DE border-l2\u3002 */
:where(body){--dsw-alias-fill-elevated:var(--dsw-alias-bg-layer-2);--dsw-alias-fill-subtle:var(--dsw-alias-bg-layer-1);--dsw-alias-fill-secondary:var(--dsw-alias-bg-layer-2);--dsw-alias-label-inverted:var(--dsw-alias-label-primary-foreground);--dsw-alias-state-warning-primary:var(--dsw-alias-state-warn-primary);--dsw-alias-stroke-border-default:var(--dsw-alias-border-l2)}
/* \u539F\u751F <select> \u7684\u5F39\u51FA\u5217\u8868\u7531 Chromium \u6309 color-scheme \u7ED8\u5236\uFF0C\u4E0D\u58F0\u660E\u65F6\u6697\u8272\u4E3B\u9898\u4E0B
   \u4ECD\u662F\u767D\u5E95\uFF0C\u53E0\u52A0\u672A\u9002\u914D\u7684\u6587\u5B57\u8272\u5BFC\u81F4\u4E0D\u53EF\u8BFB\uFF1B\u8DDF\u968F DSH \u7684\u6697\u8272\u4E3B\u9898\u6807\u8BB0\u5207\u6362\u3002 */
.archv{color-scheme:light}
body[data-ds-dark-theme] .archv{color-scheme:dark}
:root[data-dsmqa-ctl="light"] .archv{color-scheme:light}
:root[data-dsmqa-ctl="dark"] .archv{color-scheme:dark}
/* \u515C\u5E95\uFF1A\u539F\u751F\u5F39\u5C42\u884C\u7684\u914D\u8272\u76F4\u63A5\u5199\u5728 option \u4E0A\uFF08Chromium \u6309 option \u81EA\u8EAB\u7684
   background/color \u7ED8\u5236\u5F39\u5C42\uFF09\uFF0C\u5373\u4F7F color-scheme \u5224\u5B9A\u88AB\u6269\u5C55\u6216\u73AF\u5883\u5E72\u6270\uFF0C
   \u4E5F\u4E0D\u4F1A\u51FA\u73B0\u767D\u5E95\u914D\u6D45\u8272\u6587\u5B57\u7684\u4E0D\u53EF\u8BFB\u7EC4\u5408\u3002
   v3.21.1\uFF1A\u539F\u5148\u53EA\u7ED9\u6697\u8272\u5199\u4E86\u515C\u5E95\uFF0C\u4EAE\u8272\u4E3B\u9898\u4E0B --dsw-alias-bg-layer-2 \u662F\u767D\u7684\u3001
   \u800C label-primary \u53D6\u5230\u6D45\u8272\u65F6\u5C31\u6210\u4E86\u300C\u767D\u5E95\u6D45\u5B57\u300D\u3002\u8FD9\u91CC\u4E24\u79CD\u4E3B\u9898\u90FD\u4E0D\u4F9D\u8D56\u5BBF\u4E3B
   \u662F\u5426\u7ED9\u51FA\u6210\u5BF9\u7684\u80CC\u666F/\u524D\u666F\u2014\u2014\u663E\u5F0F\u5199\u6B7B\u4E0D\u900F\u660E\u5E95\u8272\u4E0E\u5BF9\u6BD4\u5EA6\u8DB3\u591F\u7684\u6587\u5B57\u8272\u3002 */
/* v3.22.0\uFF1A\u63A7\u4EF6\u914D\u8272\u4E09\u6001\u3002
   auto\uFF08\u9ED8\u8BA4\uFF09= \u6309\u5BBF\u4E3B\u4E3B\u9898\u81EA\u52A8\u914D\u5BF9\uFF1Blight / dark = \u7528\u6237\u5728\u3010\u5916\u89C2\u3011\u91CC\u5F3A\u5236\u6307\u5B9A\u3002
   \u8FD9\u56DB\u4E2A\u53D8\u91CF\u540C\u65F6\u5582\u7ED9 option\u3001select\u3001input\uFF0C\u907F\u514D\u51FA\u73B0\u300C\u767D\u5E95\u6D45\u5B57\u300D\u8FD9\u7C7B\u9519\u914D\u3002 */
:root{--dsmqa-ctl-bg:#ffffff;--dsmqa-ctl-fg:#1b1b1b;--dsmqa-ctl-border:rgba(120,113,95,.32)}
:root:not([data-dsmqa-ctl]) body[data-ds-dark-theme]{--dsmqa-ctl-bg:#2b2b2e;--dsmqa-ctl-fg:#f1efe8;--dsmqa-ctl-border:rgba(127,127,127,.34)}
:root[data-dsmqa-ctl="light"]{--dsmqa-ctl-bg:#ffffff;--dsmqa-ctl-fg:#1b1b1b;--dsmqa-ctl-border:rgba(120,113,95,.32)}
:root[data-dsmqa-ctl="dark"]{--dsmqa-ctl-bg:#2b2b2e;--dsmqa-ctl-fg:#f1efe8;--dsmqa-ctl-border:rgba(127,127,127,.34)}
.archv option{background:var(--dsmqa-ctl-bg);color:var(--dsmqa-ctl-fg)}
.archv select,.archv input{background-color:var(--dsmqa-ctl-bg);color:var(--dsmqa-ctl-fg);border-color:var(--dsmqa-ctl-border)}
.archv select option{background:var(--dsmqa-ctl-bg);color:var(--dsmqa-ctl-fg)}
/* \u5B57\u53F7\u4E0E\u5B57\u4F53\uFF1A\u53EA\u5728\u7528\u6237\u663E\u5F0F\u8BBE\u7F6E\u65F6\u624D\u8986\u76D6\uFF0C\u5426\u5219\u8DDF\u968F\u5BBF\u4E3B\u3002 */
.archv{font-size:var(--dsmqa-font-size,inherit);font-family:var(--dsmqa-font-family,inherit)}
.archv{--dsm-radius-tag:9px;--dsm-radius-ctl:9px;--dsm-radius-sheet:10px;--dsm-radius-card:12px;display:flex;flex-direction:column;gap:4px;max-width:800px;padding:8px 2px 28px}
.archv-head{display:flex;align-items:center;gap:10px;margin:0 0 2px}
.archv-title{font-size:16px;font-weight:650;color:var(--dsw-alias-label-primary);letter-spacing:-0.01em;margin:0}
.archv-stamp{font-size:11px;font-weight:500;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-secondary);border:1px solid var(--dsw-alias-border-l1);border-radius:999px;padding:2px 8px;white-space:nowrap;cursor:pointer;transition:color .15s ease,border-color .15s ease}
.archv-stamp:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l3)}
.archv-count{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-subtle);border:1px solid var(--dsw-alias-border-l2);border-radius:999px;padding:1px 8px;flex:none}
.archv-err{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent);border-radius:var(--dsm-radius-sheet);color:var(--dsw-alias-state-error-primary);font-size:12px;margin-bottom:10px}
.archv-errretry{appearance:none;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent);background:transparent;color:inherit;border-radius:8px;padding:4px 10px;font-size:11px;cursor:pointer;flex:none}
/* \u4F4E\u9891\u5206\u7C7B\uFF08\u5DF2\u6536\u85CF/\u7A7A\u767D/\u56DE\u6536\u7AD9\uFF09\u6A2A\u5411\u6536\u7EB3\uFF1A\u9ED8\u8BA4 max-width:0 \u9690\u85CF\uFF0C\u70B9\u6309\u7BAD\u5934
   \uFF08sess-fmore-open\uFF09\u6216\u4F4E\u9891\u5206\u7C7B\u5904\u4E8E\u9009\u4E2D\u6001\uFF08sess-fsec-on\uFF09\u65F6\u5411\u53F3\u5C55\u5F00\uFF1B
   max-width \u8FC7\u6E21\u505A\u6A2A\u5411\u6ED1\u51FA\u52A8\u753B\uFF0Coverflow \u88C1\u526A\u56DE\u7F29\u8FC7\u7A0B\u3002 */
/* \u7BAD\u5934\u9ED8\u8BA4\u7D27\u8DDF\u4E09\u4E2A\u4E3B tab \u53F3\u8FB9\uFF08\u60AC\u505C\u7B5B\u9009\u884C\u624D\u6D6E\u73B0\uFF09\uFF1B\u5C55\u5F00\u7EC4\u6491\u5F00\u540E\u628A\u5B83\u63A8\u5230
   \u884C\u5C3E\u3002\u65E0\u5916\u5708\u5E95\u8272\uFF0C\u53EA\u6E32\u67D3 svg \u672C\u4F53\u3002\u9690\u85CF\u6001\u7528 pointer-events:none \u6321\u4F4F
   \u8BEF\u70B9\uFF1B\u5C55\u5F00\u6001\uFF08\u542B\u9009\u4E2D\u4F4E\u9891\u5206\u7C7B\u7684\u515C\u5E95\uFF09\u5E38\u9A7B\u2014\u2014\u6536\u8D77\u5165\u53E3\u4E0D\u80FD\u6D88\u5931\u3002 */
/* v3.18.2\uFF1A\u641C\u7D22/\u7B5B\u9009\u884C\u6B64\u524D**\u6CA1\u6709\u4EFB\u4F55 CSS**\uFF08.sess-field \u5168\u65E0\u89C4\u5219\uFF09\uFF0C\u9760\u6D4F\u89C8\u5668\u9ED8\u8BA4\u6837\u5F0F
   \u6E32\u67D3\uFF0C\u6240\u4EE5\u6807\u7B7E\u4E0E\u63A7\u4EF6\u6324\u5728\u4E00\u8D77\u3001\u548C\u4E0A\u9762\u7684\u5BFC\u822A\u4E0D\u50CF\u4E00\u5957\u4E1C\u897F\u3002\u8FD9\u91CC\u8865\u9F50\uFF1A
   \u6BCF\u4E2A\u5B57\u6BB5\u4E00\u5217\u3001\u6807\u7B7E\u5C0F\u5B57\u5F31\u5316\u3001\u63A7\u4EF6\u7EDF\u4E00 32px \u9AD8 + \u5706\u89D2 + \u4E00\u5C42\u6DE1\u5E95\u3002 */
.sess-tools{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px;margin:0 0 10px}
.sess-field{display:flex;flex-direction:column;gap:4px;min-width:0}
.sess-field>label{font-size:11px;font-weight:600;letter-spacing:.02em;
  color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sess-field>input,.sess-field>select{appearance:none;-webkit-appearance:none;
  box-sizing:border-box;width:100%;min-width:0;height:32px;padding:0 10px;
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 88%,transparent);
  border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 78%,transparent);
  color:var(--dsw-alias-label-primary);font-family:inherit;font-size:12.5px;line-height:30px;
  transition:border-color .15s ease,background-color .15s ease}
.sess-field>input::placeholder{color:var(--dsw-alias-label-tertiary)}
.sess-field>input:hover,.sess-field>select:hover{border-color:var(--dsw-alias-border-l3)}
.sess-field>input:focus-visible,.sess-field>select:focus-visible{
  outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px;
  border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 55%,transparent)}
.sess-field>select{padding-right:26px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath d='M1 1l4 4 4-4' fill='none' stroke='%23888' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 9px center}
.sess-field>select:disabled,.sess-field>input:disabled{opacity:.55;cursor:default}
/* \u641C\u7D22\u6846\u5728\u6CA1\u6709\u989D\u5916\uFF08\u4FDD\u5B58\u7B5B\u9009\uFF09\u6309\u94AE\u65F6\u72EC\u5360\u4E00\u884C\u4E5F\u4E0D\u5FC5\u62C9\u592A\u957F\uFF0C\u4EA4\u7ED9 grid \u5373\u53EF\u3002 */
.sess-tools .archv-btn{align-self:flex-end}
.sess-tools-4{grid-template-columns:repeat(auto-fit,minmax(132px,1fr))}
/* T4 \u8D77\u641C\u7D22\u884C\u6709 5 \u4E2A\u5B57\u6BB5\uFF08\u641C\u7D22/\u5DE5\u4F5C\u533A/\u6807\u7B7E/\u6392\u5E8F/\u5206\u7EC4\uFF09\uFF1A\u56FA\u5B9A 5 \u5217 + minmax(0,1fr)
   \u4E00\u884C\u6392\u6EE1\u2014\u2014auto-fit(minmax(124px,\u2026)) \u5728\u9762\u677F\u5BBD\u5EA6\u4E0D\u8DB3 5\xD7124+gap \u65F6\u4F1A\u628A\u6700\u540E
   \u4E00\u5217\u6324\u5230\u7B2C\u4E8C\u884C\uFF08\u5206\u7EC4\u5B64\u884C\uFF09\u3002minmax(0,1fr) \u5141\u8BB8\u5217\u5747\u5206\u6536\u7F29\uFF0Cselect/input
   \u5404\u81EA\u622A\u65AD\uFF1B<640px \u4ECD\u7531\u4E0B\u65B9\u65AD\u70B9\u6536\u6210\u5355\u5217\u3002 */
.sess-tools-5{grid-template-columns:repeat(5,minmax(0,1fr))}
.dsm-kids{display:flex;flex-direction:column;gap:6px;margin:10px 0 2px;margin-left:43px;padding-left:10px;border-left:2px solid var(--dsw-alias-border-l3)}
.dsm-kid .dsm-kids{margin-left:8px;margin-top:6px}
.dsm-kids-toggle{appearance:none;min-height:22px;padding:0 9px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-business-primary) 40%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);color:var(--dsw-alias-state-business-primary);border-radius:var(--dsm-radius-tag);font:inherit;font-size:11px;font-weight:500;cursor:pointer;flex:none;white-space:nowrap}
.dsm-kids-toggle:hover{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
.dsm-src-head{display:flex;align-items:center;gap:8px;padding:5px 9px;border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsm-radius-ctl);font-size:12px;color:var(--dsw-alias-label-secondary)}
.dsm-src-head .dsm-src-name{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-kid{display:flex;flex-direction:column;gap:6px;min-width:0}
.dsm-kid-row{display:flex;align-items:center;gap:8px;min-width:0}
.dsm-kid-name{flex:1 1 auto;min-width:0;font-size:12px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-kid-meta{font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;white-space:nowrap}
.dsm-kid-acts{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.dsm-kid-acts .archv-btn{min-height:26px;padding:0 9px;font-size:11px}
.sess-results{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:11px;color:var(--dsw-alias-label-tertiary);margin:0 0 4px}
/* T4 \u540E\u8BA1\u6570\u884C\u53F3\u4FA7\u6302\u4E86\u300C\u4FDD\u5B58\u7B5B\u9009\u300D\u63A7\u4EF6\u7EC4\uFF0C\u6B63\u6587\u72EC\u5360\u5DE6\u4FA7\u53EF\u6536\u7F29\u3002 */
.sess-results-main{flex:1 1 auto;min-width:0}
.archv button:focus-visible,.archv input:focus-visible,.archv select:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:2px}
.sess-batch{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 2px 4px;margin-bottom:4px}
/* issue #7\uFF1A\u52FE\u9009\u540E\u6279\u91CF\u64CD\u4F5C\u680F\u5438\u9876\u2014\u2014\u5217\u8868\u518D\u957F\uFF0C\u64CD\u4F5C\u6309\u94AE\u4E5F\u4E00\u76F4\u5728\u624B\u8FB9\u3002 */
.sess-batch-pin{position:sticky;top:0;z-index:30;margin:0 -2px 4px;padding:8px 4px 6px;background:var(--dsw-alias-bg-layer-1);border-bottom:1px solid var(--dsw-alias-border-l2);box-shadow:0 6px 14px rgb(0 0 0/.08)}
.sess-btntext{font-size:12px;color:var(--dsw-alias-label-tertiary);flex:none}
.archv-list{display:flex;flex-direction:column;gap:8px}
.archv-card{display:flex;flex-direction:column;align-items:stretch;gap:0;padding:12px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-card);background:var(--dsw-alias-fill-elevated);transition:border-color .15s ease,background-color .15s ease}
.archv-card:hover{border-color:var(--dsw-alias-border-l4)}
.archv-card-exp{border-color:var(--dsw-alias-border-l4);background:var(--dsw-alias-bg-layer-1)}
.archv-row{display:flex;align-items:center;gap:14px;width:100%;min-width:0}
.archv-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}
.archv-titlerow{display:flex;align-items:center;gap:8px;min-width:0}
.archv-name{font-size:13px;font-weight:550;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto}
.archv-meta{display:flex;align-items:center;gap:7px;flex-wrap:nowrap;min-width:0;overflow:hidden}
.archv-wtag{display:inline-flex;align-items:center;gap:4px;min-width:0;flex:0 1 auto;font-size:11px;font-weight:500;line-height:1;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-subtle);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-tag);padding:3px 8px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.archv-wgone{border-style:dashed;color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 55%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}
.archv-active{color:var(--dsw-alias-state-success-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,transparent)}
.archv-date{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;flex:none}
.dsm-branch-chip{display:inline-flex;align-items:center;flex:none;min-height:22px;padding:0 9px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary) 45%,transparent);border-radius:var(--dsm-radius-tag);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 10%,transparent);color:var(--dsw-alias-state-success-primary);font-size:11px;font-weight:500;line-height:1;white-space:nowrap}
.dsm-empty-chip{display:inline-flex;align-items:center;flex:none;min-height:22px;padding:0 9px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-tag);background:var(--dsw-alias-fill-subtle);color:var(--dsw-alias-label-tertiary);font-size:11px;font-weight:500;line-height:1;white-space:nowrap}
/* 3.7.0 T4 \u6807\u7B7E chip \u7CFB\uFF1A\u5361\u7247\u6807\u9898\u884C\u5185\u3001\u5206\u652F/\u7A7A\u767D chip \u4E4B\u540E\u3002\u8B66\u793A\u8272\u7CFB\u533A\u522B\u4E8E
   \u5206\u652F\uFF08\u7EFF\uFF09/\u7A7A\u767D\uFF08\u7070\uFF09\uFF0C\u540D\u5B57\u8D85\u957F\u7701\u7565\u53F7\uFF1B+N \u8BA1\u6570 chip \u4E2D\u6027\u8272\u3002 */
.dsm-tagchip{display:inline-flex;align-items:center;flex:none;max-width:9em;min-height:22px;padding:0 8px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary,#EAB308) 45%,transparent);border-radius:var(--dsm-radius-tag);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#EAB308) 10%,transparent);color:var(--dsw-alias-label-secondary);font-size:11px;font-weight:500;line-height:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.dsm-tagchip-more{max-width:none;color:var(--dsw-alias-label-tertiary);border-color:var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-subtle)}
.archv-id{appearance:none;border:none;background:none;padding:0;font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:10.5px;color:var(--dsw-alias-label-tertiary);flex:none;margin-left:auto;white-space:nowrap;cursor:pointer;transition:color .12s ease}
.archv-id:hover{color:var(--dsw-alias-label-secondary)}
.archv-id-copied{color:var(--dsw-alias-state-business-primary)}
.archv-dot{color:var(--dsw-alias-border-l3);flex:none}
.archv-check{width:15px;height:15px;accent-color:var(--dsw-alias-state-business-primary);flex:none;cursor:pointer}
.archv-star{appearance:none;width:22px;height:22px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:none;background:0 0;padding:0;line-height:0;color:var(--dsw-alias-label-tertiary);cursor:pointer;border-radius:50%;transition:color .15s ease,transform .12s ease}
.archv-star:hover{background:0 0;color:var(--dsw-alias-label-secondary);transform:scale(1.12)}
.archv-star:active{transform:scale(.92)}
.archv-star svg{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;display:block}
.archv-star-on,.archv-star-on:hover{color:var(--dsw-alias-state-business-primary)}
.archv-star-on svg{fill:currentColor}
.archv-review{appearance:none;width:22px;height:22px;flex:none;display:inline-flex;align-items:center;justify-content:center;border:none;background:0 0;padding:0;line-height:0;color:var(--dsw-alias-label-tertiary);cursor:pointer;border-radius:50%;transition:color .15s ease,transform .12s ease}
.archv-review:hover{background:0 0;color:var(--dsw-alias-label-secondary);transform:scale(1.12)}
.archv-review:active{transform:scale(.92)}
.archv-review svg{fill:none;stroke:currentColor;stroke-width:1.5;stroke-linejoin:round;stroke-linecap:round;display:block}
.archv-review-on,.archv-review-on:hover{color:var(--dsw-alias-state-business-primary)}
.archv-review-on svg{fill:currentColor}
.archv-prio{appearance:none;flex:none;height:22px;border:1px solid var(--dsw-alias-stroke-border-default,transparent);background:0 0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:1;padding:0 2px;border-radius:6px;cursor:pointer}
.archv-prio:hover{color:var(--dsw-alias-label-primary)}
.archv-prio-set{color:var(--dsw-alias-state-business-primary);font-weight:600}
.archv-note{width:100%;box-sizing:border-box;resize:vertical;font:inherit;font-size:12px;line-height:1.6;padding:8px 10px;border-radius:8px;border:1px solid var(--dsw-alias-stroke-border-default,rgba(127,127,127,.35));background:0 0;color:inherit}
.archv-note:focus{outline:none;border-color:var(--dsw-alias-state-business-primary)}
.dsm-qa-root{position:relative;display:contents}
.dsm-qa-btn{width:100%;text-align:left}
.dsm-qa-btn-on{color:var(--dsw-alias-state-business-primary)}
.dsm-qa-backdrop{position:fixed;inset:0;z-index:9990;background:transparent}
/* v0.2.1 \u9762\u677F\u6837\u5F0F\u5347\u7EA7\uFF08\u53C2\u8003 dsh-netease-lyrics \u7684\u6D6E\u5C42\u98CE\u683C\uFF09\uFF1A\u6DF1\u8272\u534A\u900F\u660E\u5361 +
   backdrop \u6A21\u7CCA + \u7EC6\u63CF\u8FB9 + \u5927\u5706\u89D2\uFF0C\u4E0E\u5B98\u65B9 UI \u7684 surface token \u5BF9\u9F50\u3002
   v0.2.2\uFF1A\u53EF\u8C03\u53C2\u6570\u5168\u90E8\u62BD\u4E3A CSS \u53D8\u91CF\uFF08--dsmqa-*\uFF09\uFF0C\u7531 applyQaStyle() \u6309
   localStorage \u91CC\u7528\u6237\u504F\u597D/\u4E3B\u9898\u9884\u8BBE\u6CE8\u5165 :root\uFF1B\u7F3A\u7701\u503C = \u539F\u786C\u7F16\u7801\u503C\u3002 */
.dsm-qa-panel{position:fixed;left:12px;bottom:56px;z-index:9991;width:min(360px,calc(100vw - 24px));max-height:min(60vh,480px);overflow:auto;padding:12px;border-radius:var(--dsmqa-radius,14px);border:1px solid var(--dsmqa-border,rgba(127,127,127,.22));background:var(--dsmqa-bg,rgba(24,24,26,.86));backdrop-filter:blur(var(--dsmqa-blur,14px));-webkit-backdrop-filter:blur(var(--dsmqa-blur,14px));color:var(--dsmqa-fg,#F1EFE8);box-shadow:0 12px 32px rgba(0,0,0,.45),0 2px 8px rgba(0,0,0,.3)}
.dsm-qa-panel .dtl-note{color:var(--dsmqa-note,rgba(241,239,232,.55))}
.dsm-qa-head{display:flex;align-items:center;justify-content:space-between;margin-bottom:8px;padding-bottom:8px;border-bottom:1px solid rgba(127,127,127,.16)}
.dsm-qa-title{font-size:13px;font-weight:600;letter-spacing:.2px}
.dsm-qa-panel .mv-sheet-close{color:rgba(241,239,232,.6)}
.dsm-qa-group{margin-top:10px;min-width:0}
.dsm-qa-group-t{font-size:11px;opacity:.65;margin-bottom:6px;display:flex;align-items:center;gap:6px;text-transform:uppercase;letter-spacing:.4px}
.dsm-qa-dot{width:8px;height:8px;border-radius:50%;flex:none;display:inline-block}
.dsm-qa-row{display:flex;align-items:center;gap:10px;width:100%;min-width:0;box-sizing:border-box;text-align:left;padding:7px 10px;border:none;background:0 0;color:inherit;font-size:12.5px;border-radius:9px;cursor:pointer;transition:background .12s ease}
.dsm-qa-row:hover{background:rgba(255,255,255,.08)}
.dsm-qa-row:active{background:rgba(255,255,255,.12)}
.dsm-qa-row:focus-visible{outline:1px solid var(--dsw-alias-state-business-primary,#5B8DEF);outline-offset:-1px}
.dsm-qa-row-t{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-qa-kids{flex:none;font-size:10.5px;line-height:1;padding:3px 6px;border-radius:999px;border:1px solid rgba(127,127,127,.3);opacity:.75;white-space:nowrap}
.dsm-qa-err{color:#F87171}
/* v0.5.0 \u9876\u90E8\u6458\u8981\u6761\uFF1A\u4E00\u884C\u56DB\u7EC4\u8BA1\u6570\uFF0C\u5217\u8868\u5F88\u77ED\u65F6\u9762\u677F\u4E5F\u4E0D\u663E\u7A7A\u3002 */
.dsm-qa-sum{display:flex;flex-wrap:wrap;align-items:center;gap:4px 14px;margin:-4px 0 12px;padding-bottom:9px;border-bottom:1px solid rgba(127,127,127,.16);font-size:11.5px}
.dsm-qa-sum-i{display:inline-flex;align-items:center;gap:6px;opacity:.45;white-space:nowrap}
.dsm-qa-sum-i .dsm-qa-dot{width:6px;height:6px;opacity:.85}
.dsm-qa-sum-on{opacity:.92}
.dsm-qa-sum-all{margin-left:auto;opacity:.4}
/* v0.5.0 \u6B21\u7EA7\u533A\uFF08\u6700\u8FD1\u6D3B\u8DC3 / \u5DF2\u6807\u8BB0\uFF09\u3002\u4E0E\u4E0A\u65B9\u5173\u6CE8\u533A\u540C\u6784\uFF0C\u4F46\u7528\u7EC6\u5206\u9694\u7EBF\u533A\u5206\u5C42\u6B21\u3002 */
.dsm-qa-sec{margin-top:14px;padding-top:11px;border-top:1px solid rgba(127,127,127,.13)}
.dsm-qa-sec-h{text-transform:none;letter-spacing:0;gap:8px}
.dsm-qa-sec-label{font-weight:600;opacity:.85;letter-spacing:.2px}
.dsm-qa-sec-hint{opacity:.45;font-weight:400;font-size:10.5px}
.dsm-qa-badge{flex:none;font-size:10px;line-height:1;padding:3px 5px;border-radius:5px;border:1px solid rgba(127,127,127,.32);opacity:.8;white-space:nowrap}
.dsm-qa-ws{flex:none;max-width:130px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:11px;opacity:.45}
.dsm-qa-ago{margin-left:auto;flex:none;font-size:11px;opacity:.5;white-space:nowrap}
/* v3.14.1 \u9762\u677F\u91CC\u7684\u540E\u53F0\u4EFB\u52A1\uFF1A\u884C\u9996\u5C0F\u4E09\u89D2 + \u5C31\u5730\u5C55\u5F00\u7684\u300C\u4EFB\u52A1\u540D + \u5DF2\u7ECF\u8DD1\u4E86\u591A\u4E45\u300D\u3002 */
.dsm-qa-jobs-t{flex:none;appearance:none;display:inline-flex;align-items:center;padding:0 4px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-state-warn-primary,#EAB308);font:inherit;font-size:10px;font-weight:700;line-height:15px;letter-spacing:.5px;cursor:pointer;white-space:nowrap}
.dsm-qa-jobs-t:hover{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#EAB308) 16%,transparent)}
.dsm-qa-jobs-t:focus-visible{outline:1px solid var(--dsw-alias-state-warn-primary,#EAB308);outline-offset:1px}
.dsm-qa-jobs{margin:1px 0 3px 14px;padding:2px 0 2px 9px;border-left:1px solid rgba(127,127,127,.25);display:flex;flex-direction:column;gap:2px;min-width:0;max-width:100%;overflow:hidden}
.dsm-qa-job{display:flex;align-items:center;gap:8px;padding:2px 4px;font-size:11.5px;opacity:.72;min-width:0}
.dsm-qa-job-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-qa-job-age{margin-left:auto;flex:none;font-size:10.5px;opacity:.75;font-variant-numeric:tabular-nums;white-space:nowrap}
.dsm-qa-job-more{opacity:.45;font-size:10.5px}
.dsm-qa-rail .dsm-qa-jobs{margin-left:11px}
.dsm-qa-rail .dsm-qa-job{font-size:11px}
.dsm-qa-rail .dsm-qa-sum{gap:3px 10px;margin-bottom:9px;padding-bottom:7px;font-size:10.5px}
.dsm-qa-rail .dsm-qa-sum-all{margin-left:0}
.dsm-qa-rail .dsm-qa-sec{margin-top:10px;padding-top:8px}
.dsm-qa-rail .dsm-qa-sec-hint{font-size:10px}
.dsm-qa-rail .dsm-qa-ws{max-width:80px}
.dsm-qa-rail .dsm-qa-ago{font-size:10.5px}
/* v0.2.1 \u5185\u8054\u72B6\u6001\u70B9\uFF1A\u663E\u793A\u5728\u4F1A\u8BDD\u540D\u79F0\u5DE6\u4FA7\uFF08paint \u5FAA\u73AF\u6CE8\u5165\uFF09\u3002 */
.dsm-inline-dot{width:7px;height:7px;border-radius:50%;flex:none;display:inline-block;margin-right:7px;vertical-align:middle;box-shadow:0 0 4px rgba(0,0,0,.25)}
.dsm-inline-dot-wrap{display:inline-flex;align-items:center;min-width:0}
/* v0.2.1 \u5168\u5C40\u9762\u677F\uFF08panellist + main\uFF09\u5F62\u6001\u3002 */
/* v0.5.3 \u6EDA\u52A8\uFF1A\u5206\u533A\u53D8\u591A\u540E\u9762\u677F\u53EF\u80FD\u6BD4\u5BB9\u5668\u8FD8\u9AD8\uFF0C\u4E24\u4E2A\u5F62\u6001\u5404\u81EA\u6210\u4E3A\u6EDA\u52A8\u5BB9\u5668\u3002
   max-height:100% \u53EA\u5728\u5BBF\u4E3B\u7ED9\u5B9A\u4E86\u5BB9\u5668\u9AD8\u5EA6\u65F6\u751F\u6548\u2014\u2014\u5BBF\u4E3B\u82E5\u672C\u6765\u5C31\u662F\u6574\u9875\u6EDA\u52A8\uFF0C
   \u8FD9\u6761\u4E0D\u4EA7\u751F\u4EFB\u4F55\u53D8\u5316\uFF08\u4E0D\u4F1A\u51FA\u73B0\u300C\u6EDA\u52A8\u6761\u91CC\u8FD8\u6709\u6EDA\u52A8\u6761\u300D\u7684\u5E76\u6392\u53CC\u6761\uFF09\u3002 */
.dsm-qa-main{padding:18px 22px;box-sizing:border-box;min-width:0;max-width:var(--dsmqa-width,760px);margin:0 auto;font-size:13px;color:var(--dsmqa-fg,#F1EFE8);max-height:100%;overflow-y:auto}
.dsm-qa-main-head{display:flex;align-items:baseline;gap:12px;margin-bottom:14px}
.dsm-qa-main-title{font-size:16px;font-weight:700;letter-spacing:.3px}
.dsm-qa-main-count{font-size:12px;opacity:.6}
.dsm-qa-search{width:100%;box-sizing:border-box;padding:8px 12px;border-radius:9px;border:1px solid rgba(127,127,127,.28);background:rgba(255,255,255,.05);color:inherit;font-size:12.5px;margin-bottom:12px}
.dsm-qa-search:focus{outline:none;border-color:var(--dsw-alias-state-business-primary,#5B8DEF)}
.dsm-qa-main .dsm-qa-row{padding:9px 12px;font-size:13px}
/* v0.3.0 \u53F3\u4FA7\u680F\u5F62\u6001\uFF1A\u7A84\u5E03\u5C40\uFF08\u53F3\u680F ~320px\uFF09\uFF0C\u53BB\u5927\u5185\u8FB9\u8DDD\u3001\u884C\u66F4\u7D27\u51D1\u3002
   v0.5.3\uFF1A\u540C\u6837\u81EA\u6210\u6EDA\u52A8\u5BB9\u5668\uFF08\u53F3\u680F\u9AD8\u5EA6\u6709\u9650\uFF0C\u5206\u533A\u591A\u4E86\u5FC5\u987B\u80FD\u6EDA\uFF09\u3002 */
.dsm-qa-rail{padding:10px 12px;box-sizing:border-box;min-width:0;max-width:100%;margin:0;font-size:12.5px;color:var(--dsmqa-fg,#F1EFE8);max-height:100%;overflow-y:auto}
.dsm-qa-rail .dsm-qa-main-head{margin-bottom:8px;gap:8px}
.dsm-qa-rail .dsm-qa-main-title{font-size:13px;font-weight:600}
.dsm-qa-rail .dsm-qa-main-count{font-size:11px;opacity:.6}
.dsm-qa-rail .dsm-qa-search{padding:6px 10px;font-size:12px;margin-bottom:8px}
.dsm-qa-rail .dsm-qa-row{padding:6px 8px;font-size:12.5px;gap:8px}
.dsm-qa-rail .dsm-qa-group{margin-top:8px}
.dsm-qa-rail .dsm-qa-group-t{font-size:10.5px;opacity:.6;margin-bottom:4px}
/* v0.5.4 \u5438\u9876\u6807\u9898\u6761\uFF1A\u6807\u9898 + \u6458\u8981\u6761\u56FA\u5B9A\u5728\u6EDA\u52A8\u5BB9\u5668\u9876\u90E8\u3002\u8D1F\u5916\u8FB9\u8DDD\u8BA9\u5438\u9876\u6761\u94FA\u6EE1\u9762\u677F
   \u5185\u8FB9\u8DDD\u2014\u2014\u5426\u5219\u5185\u5BB9\u4F1A\u4ECE\u4E24\u4FA7\u548C\u4E0A\u65B9\u7684\u7A7A\u9699\u91CC\u9732\u51FA\u6765\u3002\u5E95\u8272\u4F18\u5148\u7528 dsmFitPanel \u5B9E\u6D4B\u5230\u7684
   \u5BBF\u4E3B\u9875\u9762\u5E95\u8272\uFF08--dsmqa-head-bg\uFF09\uFF0C\u6D4B\u4E0D\u5230\u65F6\u9000\u56DE\u5F53\u524D\u5916\u89C2\u9884\u8BBE\u7684\u4E0D\u900F\u660E\u8272\u3002 */
.dsm-qa-sticky{position:sticky;top:0;z-index:3;background:var(--dsmqa-head-bg,var(--dsmqa-solid,#18181A));margin:-18px -22px 0;padding:18px 22px 12px}
.dsm-qa-rail .dsm-qa-sticky{margin:-10px -12px 0;padding:10px 12px 10px}
/* v3.13.2 \u641C\u7D22\u6846\u642C\u8FDB\u5438\u9876\u6761\u540E\u81EA\u5DF1\u4E0D\u518D\u7559\u5E95\u8FB9\u8DDD\uFF0C\u6539\u7528\u5438\u9876\u6761\u7684 padding-bottom \u6536\u53E3\uFF0C
   \u5426\u5219\u90A3 12px \u843D\u5728\u5438\u9876\u6761\u5916\u9762\uFF0C\u6EDA\u52A8\u65F6\u5185\u5BB9\u4F1A\u4ECE\u7F1D\u91CC\u9732\u51FA\u6765\u3002 */
.dsm-qa-sticky .dsm-qa-search{margin-bottom:0}
/* v3.13.0 \u80F6\u56CA\u8054\u52A8\uFF1A\u53EA\u6709\u300C\u8DDF\u968F\u6B4C\u8BCD\u80F6\u56CA\u300D\u65F6\u9762\u677F\u672C\u4F53\u624D\u81EA\u5DF1\u4E0A\u6750\u8D28\u2014\u2014\u666E\u901A\u9884\u8BBE\u4ECD\u6309
   v0.2.2 \u8D77\u7684\u65E2\u6709\u884C\u4E3A\u7531\u5BBF\u4E3B\u4F9B\u80CC\u666F\uFF0C\u4E0D\u5403 --dsmqa-bg\uFF0C\u907F\u514D\u8001\u7528\u6237\u5347\u7EA7\u540E\u89C6\u89C9\u7A81\u53D8\u3002
   wash\uFF08\u7F69\u67D3\uFF09\u4E0E grain\uFF08\u9897\u7C92\uFF09\u90FD\u8D70 background-image \u7684\u4E24\u5C42\uFF1A\u8FD9\u4E24\u5C42\u968F\u5143\u7D20\u56FA\u5B9A\u3001
   \u4E0D\u8DDF\u7740\u6EDA\u52A8\u5185\u5BB9\u8DD1\uFF08\u7528\u7EDD\u5BF9\u5B9A\u4F4D\u7684\u4F2A\u5143\u7D20\u505A\u4F1A\u968F\u5185\u5BB9\u6EDA\u8D70\uFF0C\u9732\u51FA\u6CA1\u6750\u8D28\u7684\u4E0B\u534A\u622A\uFF09\u3002
   grain \u7684\u6D53\u5EA6\u662F\u6570\u5B57\uFF0C\u76F4\u63A5\u5F53 alpha \u7528\uFF08rgb(255 255 255 / var(--dsmqa-grain))\uFF09\u3002
   \u4E0D\u8DDF\u968F\u65F6 applyQaStyle \u628A wash \u5199 none\u3001grain \u5199 0\uFF0C\u89C6\u89C9\u4E0E v3.12.0 \u5B8C\u5168\u4E00\u81F4\u3002 */
:root[data-dsmqa-follow="1"] .dsm-qa-main,
:root[data-dsmqa-follow="1"] .dsm-qa-rail{position:relative;box-sizing:border-box;margin-top:calc(-1 * var(--dsmqa-gap-top,0px));padding-top:0;min-height:var(--dsmqa-avail,auto);border-radius:var(--dsmqa-radius,14px);border:1px solid var(--dsmqa-border,transparent);background-color:var(--dsmqa-bg,transparent);background-image:repeating-radial-gradient(circle at 0 0,rgb(255 255 255 / calc(var(--dsmqa-grain,0) * .34)) 0 .5px,transparent .5px 2.5px),var(--dsmqa-wash,none);backdrop-filter:blur(var(--dsmqa-blur,0px)) saturate(var(--dsmqa-sat,1));-webkit-backdrop-filter:blur(var(--dsmqa-blur,0px)) saturate(var(--dsmqa-sat,1));box-shadow:0 10px 30px var(--dsmqa-glow,transparent)}
/* v3.13.1 \u5438\u9876\u6761\u4E0D\u518D\u7528\u4E0D\u900F\u660E --dsmqa-solid\uFF1A\u90A3\u4F1A\u5728\u534A\u900F\u660E\u6750\u8D28\u9876\u4E0A\u76D6\u4E00\u6761\u5B9E\u8272\u6DF1\u6761\uFF0C
   \u4E0E\u4E0B\u65B9\u660E\u663E\u5206\u5C42\uFF08\u7528\u6237\u5B9E\u6D4B\u53CD\u9988\uFF09\u3002\u6539\u6210\u300C\u540C\u4E00\u8272\u7684\u6DE1\u7248 + \u540C\u53C2\u6570\u80CC\u666F\u6A21\u7CCA\u300D\uFF1A\u8272\u76F8\u4E0E
   \u9762\u677F\u4E00\u81F4\uFF0Calpha \u538B\u5230 62% \u53EA\u591F\u8BA9\u6EDA\u8FC7\u53BB\u7684\u5185\u5BB9\u53D8\u6D51\u6D4A\uFF0C\u4E0D\u4F1A\u5F62\u6210\u8272\u5757\u3002
   \u4E0D\u7528\u5168\u900F\u660E\u662F\u56E0\u4E3A backdrop-filter \u5D4C\u5957\u65F6\u672A\u5FC5\u751F\u6548\uFF0C\u4E07\u4E00\u5931\u6548\u4F1A\u53D8\u6210\u6587\u5B57\u53E0\u5B57\u3002
   --dsmqa-solid \u4ECD\u7559\u7ED9\u666E\u901A\u9884\u8BBE\uFF08\u4E0D\u8DDF\u968F\u65F6\u90A3\u6761\u89C4\u5219\u4E0D\u53D8\uFF09\u3002 */
:root[data-dsmqa-follow="1"] .dsm-qa-sticky{margin-top:0;border-radius:var(--dsmqa-radius,14px) var(--dsmqa-radius,14px) 0 0;background:color-mix(in srgb,var(--dsmqa-bg,transparent) 62%,transparent);backdrop-filter:blur(var(--dsmqa-blur,0px)) saturate(var(--dsmqa-sat,1));-webkit-backdrop-filter:blur(var(--dsmqa-blur,0px)) saturate(var(--dsmqa-sat,1))}
/* v0.5.4 \u5206\u7EC4\u53EF\u6536\u8D77\uFF08\u66FF\u4EE3\u300C\u6309\u4E0A\u9650\u622A\u65AD\u300D\uFF09\uFF1A\u8868\u5934\u5373\u5F00\u5173\uFF0C\u6536\u8D77\u540E\u53EA\u7559\u6807\u9898\u4E0E\u8BA1\u6570\u3002 */
.dsm-qa-fold{width:100%;box-sizing:border-box;background:0 0;border:0;padding:2px 0;color:inherit;font:inherit;cursor:pointer;text-align:left}
.dsm-qa-fold:hover{opacity:.95}
.dsm-qa-caret{flex:none;width:9px;display:inline-block;opacity:.7}
/* v0.2.2 \u5916\u89C2\u8BBE\u7F6E\u6ED1\u6746\uFF08\u539F\u751F range \u5373\u53EF\uFF0C\u5BBD\u5EA6\u5BF9\u9F50 mv-field\uFF09\u3002 */
.mv-field input[type="range"]{width:100%;accent-color:var(--dsmqa-fg,#F1EFE8)}
.archv-body{flex:1;min-width:0;display:flex;align-items:center;gap:12px}
.archv-actions{display:flex;gap:8px;flex:none;flex-wrap:nowrap;justify-content:flex-end}
.archv-btn{appearance:none;min-height:32px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-subtle);color:var(--dsw-alias-label-secondary);border-radius:var(--dsm-radius-ctl);font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;display:inline-flex;align-items:center;justify-content:center;gap:6px;text-align:center;transition:background-color .15s ease,border-color .15s ease,color .15s ease}
.archv-btn:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.archv-btn:disabled{opacity:.5;cursor:default}
.archv-del{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent)}
.archv-del:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.archv-go{color:var(--dsw-alias-state-business-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent)}
.archv-go:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);color:var(--dsw-alias-state-business-primary)}
.archv-empty{display:flex;align-items:center;gap:10px;padding:20px 14px;border:1px dashed var(--dsw-alias-border-l3);border-radius:var(--dsm-radius-card);color:var(--dsw-alias-label-tertiary);font-size:13px;line-height:1.5}
.archv-skel{display:flex;flex-direction:column;gap:8px}
.archv-skel-card{height:58px;border-radius:var(--dsm-radius-card);background:var(--dsw-alias-fill-subtle);position:relative;overflow:hidden}
.archv-skel-card::after{content:'';position:absolute;inset:0;transform:translateX(-100%);background:linear-gradient(90deg,transparent,color-mix(in srgb,var(--dsw-alias-fill-elevated) 75%,transparent),transparent);animation:archv-shimmer 1.4s infinite}
.archv-status{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483601;background:linear-gradient(var(--dsw-alias-fill-elevated),var(--dsw-alias-fill-elevated)),var(--dsw-alias-bg-layer-1,Canvas);border:1px solid var(--dsw-alias-border-l2);color:var(--dsw-alias-label-primary);padding:9px 16px;border-radius:999px;font-size:12px;line-height:1.5;text-align:center;box-shadow:0 8px 24px rgb(0 0 0/.25);display:flex;align-items:center;gap:8px;animation:archv-pop .18s ease-out;max-width:min(92vw,480px);cursor:pointer}
.archv-status-long{border-radius:14px;text-align:left}
.archv-spin{width:12px;height:12px;border:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 35%,transparent);border-top-color:var(--dsw-alias-label-secondary);border-radius:50%;animation:archv-rot .8s linear infinite;flex:none}
@keyframes archv-shimmer{100%{transform:translateX(100%)}}
@keyframes archv-rot{to{transform:rotate(360deg)}}
@keyframes archv-pop{from{opacity:0;transform:translateX(-50%) translateY(10px)}}
/* \u5931\u8D25\u63D0\u793A\u7528\u8B66\u793A\u8272 + \u52A0\u7C97\uFF0C\u5E76\u505C\u7559\u66F4\u4E45\uFF08\u9700\u8981\u7528\u6237\u8BFB\u5B8C\u53BB\u505A\u4E0B\u4E00\u6B65\u64CD\u4F5C\uFF09\u3002 */
.archv-status-err{border-color:var(--dsw-alias-state-error-primary);color:var(--dsw-alias-state-error-primary);font-weight:500}
@media (prefers-reduced-motion:reduce){.archv-skel-card::after{animation:none}.archv-card,.archv-btn,.archv-star{transition:none}.archv-star:hover,.archv-star:active{transform:none}.archv-status,.archv-spin{animation:none}}
@media (max-width:640px){.archv-card{flex-direction:column;align-items:stretch;gap:10px}.archv-actions{justify-content:flex-end}.sess-tools,.sess-tools-4,.sess-tools-5{grid-template-columns:1fr}.archv-btn{min-height:40px}.archv-star{width:30px;height:30px}.archv-star svg{width:22px;height:22px}.dsm-kids{margin-left:10px}.archv-titlerow{flex-wrap:wrap}.dsm-kid-row{flex-wrap:wrap}.dsm-kid-acts{margin-left:0}}
.mv-sheet{width:100%;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;margin-top:12px;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-sheet);background:var(--dsw-alias-fill-subtle)}
.mv-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.mv-sheet-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);margin:0}
.mv-sheet-close{appearance:none;width:26px;height:26px;color:var(--dsw-alias-label-secondary);background:0 0;border:none;border-radius:7px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;font-size:16px;line-height:1}
.mv-sheet-close:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.ws-arch-list{display:flex;flex-direction:column;max-height:320px;overflow:auto}
.ws-arch-row{display:flex;align-items:center;gap:12px;padding:7px 0;border-top:1px solid var(--dsw-alias-border-l2)}
.ws-arch-row:first-child{border-top:none}
.ws-arch-name{min-width:0;flex:1;font-size:12.5px;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcp-list{display:flex;flex-direction:column}
.mcp-row{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--dsw-alias-border-l2)}
.mcp-row:first-child{border-top:none}
.mcp-meta{min-width:0;flex:1}
.mcp-name{font-size:12.5px;font-weight:600;color:var(--dsw-alias-label-primary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcp-sub{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.mcp-sw{min-width:76px}
.mcp-sw-on{color:var(--dsw-alias-state-business-primary);border-color:var(--dsw-alias-state-business-primary)}
.mcp-note{font-size:11px;line-height:1.5;color:var(--dsw-alias-label-tertiary)}
.mcp-err{color:var(--dsw-alias-state-error-primary)}
.skill-row{flex-wrap:wrap;gap:8px}
.skill-seg{width:auto;flex:none}
.skill-seg .mv-segbtn{min-height:26px;padding:0 9px;font-size:11.5px}
.skill-act{min-width:auto;padding:0 9px;font-size:11.5px}
.skill-danger:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.skill-tag{margin-left:6px;padding:1px 5px;border-radius:5px;font-size:10px;font-weight:500;color:var(--dsw-alias-label-tertiary);background:var(--dsw-alias-fill-elevated)}
.skill-import{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.skill-root{min-height:28px;max-width:100%;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:7px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:11.5px}
.skill-broken{font-size:11px}
.skill-broken summary{cursor:pointer}
.skill-broken-row{padding-left:10px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
/* v3.15.0 \u6A21\u578B\u8DEF\u7531\uFF1A\u5019\u9009\u94FE\u662F\u6A2A\u6392\u7684\uFF0C\u6BCF\u4E00\u6B65\u90FD\u53EF\u80FD\u5F88\u957F\uFF0C\u6240\u4EE5\u6BCF\u4E00\u73AF\u90FD\u5F97\u80FD\u7F29\u3002
   \u5426\u5219\u4E00\u4E2A\u957F\u6A21\u578B\u540D\u4F1A\u628A\u6574\u4E2A sheet \u9876\u5BBD\uFF08\u4E0E v3.14.2 \u9762\u677F\u90A3\u6B21\u7684\u5751\u540C\u4E00\u4E2A\uFF09\u3002 */
.router-row{flex-wrap:wrap}
.router-id{font-weight:400;color:var(--dsw-alias-label-tertiary)}
.router-chain{display:flex;flex-wrap:wrap;align-items:center;gap:2px 4px;white-space:normal}
.router-hop{display:inline-flex;align-items:center;gap:2px;min-width:0}
.router-hop-t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:190px}
.router-arrow{color:var(--dsw-alias-label-tertiary);opacity:.7}
.router-hop-acts{display:inline-flex;gap:0}
.router-mini{appearance:none;flex:none;padding:0 3px;border:none;border-radius:4px;background:transparent;color:var(--dsw-alias-label-secondary);font:inherit;font-size:10px;line-height:15px;cursor:pointer}
.router-mini:hover:not(:disabled){background:var(--dsw-alias-fill-elevated)}
.router-mini:disabled{opacity:.3;cursor:default}
.router-over{margin-left:2px;color:var(--dsw-alias-label-tertiary);white-space:nowrap}
.router-acts{display:flex;flex:none;gap:6px}
.router-acts .archv-btn{padding:0 9px;font-size:11.5px}
.router-del:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);border-color:var(--dsw-alias-state-error-primary)}
.router-edit{flex:1 1 100%;display:flex;flex-direction:column;gap:6px;padding:8px 0 2px}
.router-edit-foot{display:flex;justify-content:flex-end;gap:6px}
.router-new{margin-top:8px;padding-top:8px;border-top:1px solid var(--dsw-alias-border-l2)}
.router-tier{display:inline-block;padding:0 4px;border-radius:4px;font-size:10px;font-weight:600;background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-secondary)}
.router-tier-heavy{color:var(--dsw-alias-state-warn-primary,#EAB308)}
.router-warn{margin-left:6px;padding:0 4px;border-radius:4px;font-size:10px;color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 14%,transparent)}
.mv-row-inline{display:flex;flex-wrap:wrap;align-items:center;gap:8px}
.mv-inline-label{display:inline-flex;align-items:center;gap:6px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.mv-inline-label input[type="number"]{width:58px;min-height:26px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:11.5px}
.mv-inline-label input[type="text"],.mv-inline-label textarea{width:100%;min-height:26px;padding:4px 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);font-size:11.5px;font-family:var(--dsm-font-mono,ui-monospace,SFMono-Regular,Menlo,monospace);resize:vertical}
.router-edit .mv-inline-label{display:flex;flex-direction:column;align-items:stretch;gap:4px}
.mv-seg{display:flex;gap:2px;padding:2px;background:var(--dsw-alias-fill-elevated);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-sheet);width:100%}
.mv-segbtn{appearance:none;flex:1;min-height:30px;padding:0 12px;border:none;background:transparent;color:var(--dsw-alias-label-secondary);border-radius:8px;font-size:12px;font-weight:500;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:6px}
.mv-segbtn:hover:not(:disabled){color:var(--dsw-alias-label-primary)}
.mv-segbtn-on{background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-primary);box-shadow:0 1px 2px rgb(0 0 0/.08)}
.mv-field{display:flex;flex-direction:column;gap:6px}
.mv-field label.mv-field-label{font-size:12px;font-weight:500;color:var(--dsw-alias-label-secondary)}
.mv-field select,.mv-field input[type=text]{box-sizing:border-box;appearance:none;width:100%;min-height:34px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-ctl);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-primary);font-size:12px;font-family:inherit}
.mv-field select:focus-visible,.mv-field input[type=text]:focus-visible,.mv-sheet-close:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}
.mv-browse-row{display:flex;align-items:center;gap:8px}
.mv-browse-row input[type=text]{flex:1;min-width:0}
.mv-foot{display:flex;justify-content:flex-end;align-items:center;gap:8px;margin-top:2px}
@media (max-width:640px){.archv-row{flex-wrap:wrap}.mv-sheet{padding:12px}}
.dtl-sheet{margin-top:12px;padding:14px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-sheet);background:var(--dsw-alias-fill-subtle)}
.dtl-sheet-head{display:flex;align-items:center;justify-content:space-between;gap:10px}
.dtl-sheet-title{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);margin:0}
.dtl-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px;margin-top:10px}
.dtl-cell{display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:var(--dsw-alias-fill-elevated);min-width:0}
.dtl-k{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dtl-v{font-size:12px;color:var(--dsw-alias-label-primary);word-break:break-all}
.dtl-sec{margin-top:12px}
.dtl-export{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.dtl-export .archv-btn{text-decoration:none}
.dtl-note{margin-top:8px;font-size:11px;color:var(--dsw-alias-label-tertiary);line-height:1.5}
.dtl-sec-t{font-size:11px;font-weight:600;color:var(--dsw-alias-label-secondary);text-transform:uppercase;letter-spacing:.03em;margin-bottom:6px}
.dtl-tags{display:flex;flex-wrap:wrap;gap:6px}
.dtl-tag{display:inline-flex;font-size:11px;color:var(--dsw-alias-label-secondary);background:var(--dsw-alias-fill-elevated);border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-tag);padding:2px 8px}
.dtl-list{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px;font-size:11.5px;color:var(--dsw-alias-label-secondary)}
.dtl-list code,.dtl-paths code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:11px;color:var(--dsw-alias-label-primary);word-break:break-all}
.dtl-filetool{color:var(--dsw-alias-label-tertiary)}
.dtl-paths{display:flex;flex-direction:column;gap:4px;font-size:11.5px;color:var(--dsw-alias-label-secondary);word-break:break-all}
.more-wrap{position:relative;flex:none}
.more-btn{appearance:none;width:28px;height:28px;border:none;border-radius:8px;background:transparent;color:var(--dsw-alias-label-secondary);cursor:pointer;display:inline-flex;align-items:center;justify-content:center;line-height:1}
.more-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.more-menu{position:absolute;top:calc(100% + 4px);right:0;z-index:60;min-width:160px;padding:5px;background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l3);border-radius:var(--dsm-radius-sheet);box-shadow:0 10px 32px rgb(0 0 0/.24);display:flex;flex-direction:column;gap:1px}
.more-item{appearance:none;display:flex;align-items:center;gap:8px;width:100%;padding:7px 10px;border:none;background:transparent;color:var(--dsw-alias-label-primary);border-radius:7px;font-size:12.5px;cursor:pointer;white-space:nowrap;text-align:left}
.more-item:hover{background:var(--dsw-alias-interactive-bg-hover)}
.more-item-danger{color:var(--dsw-alias-state-error-primary)}
.more-item-danger:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.dlg-backdrop{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}
.dlg{width:min(420px,92vw);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l3);border-radius:14px;padding:18px;box-shadow:0 16px 48px rgb(0 0 0/.28);display:flex;flex-direction:column;gap:12px}
.dlg-title{font-size:15px;font-weight:650;color:var(--dsw-alias-label-primary);margin:0}
.dlg-text{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary);margin:0;word-break:break-all}
/* issue #18 \u7B2C 4 \u6761\uFF1A\u5220\u9664\u786E\u8BA4\u6846\u91CC\u7684\u300C\u8FDE\u5E26\u5B50\u4EE3\u7406\u300D\u52FE\u9009\u884C\u3002\u4E0E\u9762\u677F\u5176\u5B83\u52FE\u9009\u9879
   \u540C\u4E00\u5957\u89C6\u89C9\u8BED\u8A00\uFF0813px / \u4E2D\u6027\u6807\u7B7E\u8272 / 8px \u95F4\u8DDD\uFF09\uFF0C\u4E0D\u81EA\u9020\u6309\u94AE\u6837\u5F0F\u3002 */
.dlg-check{display:flex;align-items:flex-start;gap:8px;font-size:13px;line-height:1.55;color:var(--dsw-alias-label-secondary);cursor:pointer}
.dlg-check input{margin:2px 0 0;flex:none}
.dlg-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:2px}
/* ---- T4 \u6807\u7B7E\u7F16\u8F91/\u7BA1\u7406 sheet \u4E0E\u7B5B\u9009\u4FDD\u5B58\u63A7\u4EF6\uFF08\u5168\u90E8\u8D70 --dsw token\uFF09 ---- */
.dsm-taglist{display:flex;flex-direction:column;gap:2px;max-height:240px;overflow:auto}
.dsm-tagcheck{display:flex;align-items:center;gap:8px;min-width:0;padding:5px 2px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer;border-radius:7px}
.dsm-tagcheck:hover{background:var(--dsw-alias-interactive-bg-hover)}
.dsm-tagcheck input{width:15px;height:15px;accent-color:var(--dsw-alias-state-business-primary);cursor:pointer;flex:none}
.dsm-tagcheck-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-tagrow{display:flex;align-items:center;gap:8px;min-width:0;padding:6px 0;border-bottom:1px solid var(--dsw-alias-border-l2)}
.dsm-tagrow:last-child{border-bottom:none}
.dsm-tag-name{flex:0 1 auto;min-width:0;font-size:12.5px;color:var(--dsw-alias-label-primary);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-tag-input{box-sizing:border-box;flex:1 1 auto;min-width:0;min-height:28px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-ctl);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-primary);font-size:12px;font-family:inherit}
.dsm-tag-input:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}
.dsm-tag-acts{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto}
.dsm-tag-acts .archv-btn{min-height:26px;padding:0 9px;font-size:11px}
.dsm-tag-acts select{appearance:none;min-height:26px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-ctl);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-secondary);font-size:11px;font-family:inherit;max-width:10em}
.dsm-fbar{display:flex;align-items:center;gap:6px;flex:none;margin-left:auto;flex-wrap:wrap}
.dsm-fbar .archv-btn{min-height:24px;padding:0 8px;font-size:11px}
.dsm-fbar select{appearance:none;min-height:24px;padding:0 6px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-ctl);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-secondary);font-size:11px;font-family:inherit;max-width:12em}
.dsm-fbar input{box-sizing:border-box;min-width:9em;min-height:24px;padding:0 8px;border:1px solid var(--dsw-alias-border-l2);border-radius:var(--dsm-radius-ctl);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-primary);font-size:11px;font-family:inherit}
@media (max-width:640px){.dsm-fbar{margin-left:0;width:100%;justify-content:flex-end}.dsm-tag-acts{margin-left:auto;flex-wrap:wrap;justify-content:flex-end}}
`;
function fmtDate(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat("zh-CN", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(d);
  } catch {
    return String(iso);
  }
}
function fmtBytes(n) {
  if (!n && n !== 0) return null;
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n;
  let u = -1;
  do {
    v /= 1024;
    u++;
  } while (v >= 1024 && u < units.length - 1);
  return `${v >= 100 ? v.toFixed(0) : v.toFixed(1)} ${units[u]}`;
}
function pathName(p) {
  if (!p) return null;
  const parts = String(p).replace(/\\+$/, "").split(/[/\\]/);
  return parts[parts.length - 1] || p;
}
var BUSY_CODE = "DSM_SESSION_BUSY";
async function postJSON(path, body) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(body || {})
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const error = new Error(data && (data.error || data.message) || `request failed (${res.status})`);
    if (data && data.code) error.code = data.code;
    throw error;
  }
  return data;
}
async function getJSON(path) {
  const res = await fetch(path, { headers: { accept: "application/json" } });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) {
    const error = new Error(data && (data.error || data.message) || `request failed (${res.status})`);
    if (data && data.code) error.code = data.code;
    throw error;
  }
  return data;
}
var quickAccessRegistry = /* @__PURE__ */ new Map();
var dsmUiSessionStatus = null;
var dsmSessionListStore = null;
var dsmMetaCache = /* @__PURE__ */ new Map();
var dsmTitleOf = (id) => (dsmMetaCache.get(String(id)) || {}).title || "";
var dsmHostListAt = 0;
var dsmHostListLogged = false;
function dsmEnsureHostTitles(force = false) {
  if (!force && Date.now() - dsmHostListAt < 15e3) return;
  dsmHostListAt = Date.now();
  try {
    fetch("/archived-sessions/sessions", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json" },
      body: JSON.stringify({})
    }).then((r) => r.ok ? r.json() : null).then((data) => {
      const items = data && data.items || [];
      const live = /* @__PURE__ */ new Set();
      for (const it of items) {
        if (it && it.sessionId != null) {
          const key = String(it.sessionId);
          live.add(key);
          dsmMetaCache.set(key, it);
        }
      }
      for (const key of [...dsmMetaCache.keys()]) if (!live.has(key)) dsmMetaCache.delete(key);
      if (!dsmHostListLogged) {
        dsmHostListLogged = true;
        const ups = items.map((it) => it && it.updatedAt).filter((v) => typeof v === "number");
        dsmDebugLog(
          "host-list:loaded",
          "items=" + items.length,
          "withUpdatedAt=" + ups.length,
          "keys=" + JSON.stringify(Object.keys(items[0] || {}))
        );
      }
      if (typeof dsmRepaintDots === "function") dsmRepaintDots();
    }).catch(() => {
      dsmHostListAt = 0;
    });
  } catch (e) {
    dsmHostListAt = 0;
  }
}
function dsmRowsFromUiSession() {
  if (!dsmUiSessionStatus) return null;
  let snap = null;
  try {
    snap = dsmUiSessionStatus.getSnapshot();
  } catch (e) {
    return null;
  }
  if (!snap || typeof snap.forEach !== "function") return null;
  const manual = dsmLoadManual();
  const out = [];
  snap.forEach((st, sid) => {
    const id = String(sid);
    let state = stateFromSessionStatus(st, { manualUnread: manual.has(id), turnKind: dsmTurnKind.get(id) });
    if (!state && (dsmJobMap.get(id) || []).length) state = "done";
    if (!state) return;
    out.push({ sessionId: id, state, title: dsmTitleOf(id) });
  });
  return out;
}
function dsmActivityItems() {
  let snap = null;
  try {
    snap = dsmSessionListStore ? dsmSessionListStore.getSnapshot() : null;
  } catch (e) {
    snap = null;
  }
  if (snap && snap.byId) {
    const ids = Array.isArray(snap.ids) ? snap.ids : Object.keys(snap.byId);
    const storeRows = [];
    for (const rawId of ids) {
      const row = snap.byId[rawId];
      if (!row) continue;
      storeRows.push({ ...row, id: row.id != null ? row.id : rawId });
    }
    return mergeActivityItems(storeRows, dsmMetaCache);
  }
  return [...dsmMetaCache.values()].map((it) => ({ ...it, sessionId: String(it.sessionId) }));
}
var dsmRunSeen = /* @__PURE__ */ new Set();
function dsmDebugLog(...parts) {
  try {
    const line = parts.map((p) => typeof p === "string" ? p : JSON.stringify(p)).join(" ");
    fetch("/archived-sessions/debug-log", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lines: [line] })
    }).catch(() => {
    });
  } catch (e) {
  }
}
var dsmOpenQuickAccessTab = null;
function dsmRailTarget() {
  const tried = [];
  const idOf = (v) => {
    if (typeof v === "string") return v;
    if (v && typeof v.id === "string") return v.id;
    if (v && typeof v.sessionId === "string") return v.sessionId;
    return "";
  };
  try {
    const ui = dsmClientCtx && dsmClientCtx.get && dsmClientCtx.get("uiWorkspace");
    const snap = ui && typeof ui.getSnapshot === "function" ? ui.getSnapshot() : null;
    if (snap) {
      for (const path of ["current", "activeId", "mainId", "selection.current", "selection.activeId"]) {
        const v = path.split(".").reduce((o, k) => o == null ? o : o[k], snap);
        const id = idOf(v);
        if (id) return { id, via: "uiWorkspace." + path, tried };
        tried.push("ws:" + path);
      }
    } else tried.push("ws:no-snapshot");
  } catch (e) {
    tried.push("ws:err");
  }
  try {
    const s = dsmClientCtx && dsmClientCtx.get && dsmClientCtx.get("uiSession");
    const id = idOf(s && s.current);
    if (id) return { id, via: "uiSession.current", tried };
    tried.push("us:current");
  } catch (e) {
    tried.push("us:err");
  }
  try {
    const sels = [
      '[role="treeitem"][aria-selected="true"][data-row-key^="session:"]',
      '[data-row-key^="session:"][aria-selected="true"]',
      '[data-session-id][aria-selected="true"]',
      '[data-session-id][aria-current="true"]'
    ];
    for (const q of sels) {
      const el = document.querySelector(q);
      if (!el) {
        tried.push("dom:" + q.slice(0, 20));
        continue;
      }
      const raw = String(el.getAttribute("data-row-key") || el.getAttribute("data-session-id") || "");
      const id = raw.indexOf("session:") === 0 ? raw.slice("session:".length) : raw;
      if (id) return { id, via: "dom", tried };
    }
  } catch (e) {
    tried.push("dom:err");
  }
  try {
    const rows = dsmRowsFromUiSession() || [...quickAccessRegistry.values()];
    const folded = foldSubagentRows(rows, dsmLineage, (id) => dsmTitleOf(id));
    if (folded.length && folded[0] && folded[0].sessionId) {
      return { id: String(folded[0].sessionId), via: "panel-row", tried };
    }
    tried.push("panel:empty");
    const items = dsmActivityItems();
    if (items.length && items[0] && items[0].sessionId) {
      return { id: String(items[0].sessionId), via: "activity-row", tried };
    }
    tried.push("activity:empty");
  } catch (e) {
    tried.push("panel:err");
  }
  return { id: "", via: "", tried };
}
var dsmTurnKind = /* @__PURE__ */ new Map();
var dsmTurnKindBatchBusy = false;
function dsmFetchTurnKindBatch(ids) {
  if (dsmTurnKindBatchBusy || !ids.length) return;
  dsmTurnKindBatchBusy = true;
  const batch = ids.slice(0, 4);
  fetch("/archived-sessions/turn-kind", {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ sessionIds: batch })
  }).then((r) => r.ok ? r.json() : null).then((data) => {
    for (const sid of batch) {
      const kind = data && data.ok && data.kinds ? data.kinds[sid] : null;
      if (typeof kind === "string") dsmTurnKind.set(sid, kind);
      else dsmTurnKind.delete(sid);
    }
    if (typeof dsmRepaintDots === "function") dsmRepaintDots();
  }).catch(() => {
    for (const sid of batch) dsmTurnKind.delete(sid);
  }).finally(() => {
    dsmTurnKindBatchBusy = false;
  });
}
var QA_STYLE_KEY = "dsm-qa-style-v1";
var QA_STYLE_PRESETS = {
  "dark-glass": { label: "\u6DF1\u8272\u73BB\u7483\uFF08\u9ED8\u8BA4\uFF09", vars: {
    "--dsmqa-bg": "rgba(24,24,26,.86)",
    "--dsmqa-solid": "#18181A",
    "--dsmqa-fg": "#F1EFE8",
    "--dsmqa-border": "rgba(127,127,127,.22)",
    "--dsmqa-blur": "14px",
    "--dsmqa-radius": "14px",
    "--dsmqa-width": "760px",
    "--dsmqa-note": "rgba(241,239,232,.55)"
  } },
  light: { label: "\u6D45\u8272\u7EB8\u9762", vars: {
    "--dsmqa-bg": "rgba(255,253,248,.92)",
    "--dsmqa-solid": "#FFFDF8",
    "--dsmqa-fg": "#26241F",
    "--dsmqa-border": "rgba(120,113,95,.28)",
    "--dsmqa-blur": "14px",
    "--dsmqa-radius": "14px",
    "--dsmqa-width": "760px",
    "--dsmqa-note": "rgba(38,36,31,.55)"
  } },
  ocean: { label: "\u6D77\u6D0B\uFF08\u9752\u84DD\uFF09", vars: {
    "--dsmqa-bg": "rgba(16,30,42,.88)",
    "--dsmqa-solid": "#101E2A",
    "--dsmqa-fg": "#D7ECF7",
    "--dsmqa-border": "rgba(96,165,250,.28)",
    "--dsmqa-blur": "14px",
    "--dsmqa-radius": "14px",
    "--dsmqa-width": "760px",
    "--dsmqa-note": "rgba(215,236,247,.55)"
  } },
  neon: { label: "\u9713\u8679\uFF08\u54C1\u7EA2\uFF09", vars: {
    "--dsmqa-bg": "rgba(24,14,28,.88)",
    "--dsmqa-solid": "#180E1C",
    "--dsmqa-fg": "#F6D5FF",
    "--dsmqa-border": "rgba(217,70,239,.35)",
    "--dsmqa-blur": "16px",
    "--dsmqa-radius": "16px",
    "--dsmqa-width": "760px",
    "--dsmqa-note": "rgba(246,213,255,.55)"
  } },
  mono: { label: "\u9ED1\u767D\uFF08\u6781\u7B80\uFF09", vars: {
    "--dsmqa-bg": "rgba(18,18,18,.92)",
    "--dsmqa-solid": "#121212",
    "--dsmqa-fg": "#F2F2F2",
    "--dsmqa-border": "rgba(255,255,255,.18)",
    "--dsmqa-blur": "8px",
    "--dsmqa-radius": "6px",
    "--dsmqa-width": "700px",
    "--dsmqa-note": "rgba(242,242,242,.5)"
  } }
};
function readQaStyle() {
  try {
    const raw = JSON.parse(localStorage.getItem(QA_STYLE_KEY) || "{}") || {};
    const out = {};
    out.preset = raw.preset === FOLLOW_PRESET || QA_STYLE_PRESETS[raw.preset] ? raw.preset : "dark-glass";
    out.radius = Number.isFinite(Number(raw.radius)) && raw.radius >= 0 && raw.radius <= 24 ? Number(raw.radius) : null;
    out.blur = Number.isFinite(Number(raw.blur)) && raw.blur >= 0 && raw.blur <= 28 ? Number(raw.blur) : null;
    out.opacity = Number.isFinite(Number(raw.opacity)) && raw.opacity >= 0.3 && raw.opacity <= 1 ? Number(raw.opacity) : null;
    out.width = Number.isFinite(Number(raw.width)) && raw.width >= 480 && raw.width <= 1200 ? Number(raw.width) : null;
    out.controlScheme = ["auto", "light", "dark"].includes(raw.controlScheme) ? raw.controlScheme : "auto";
    out.fontSize = Number.isFinite(Number(raw.fontSize)) && raw.fontSize >= 12 && raw.fontSize <= 16 ? Number(raw.fontSize) : null;
    out.fontFamily = typeof raw.fontFamily === "string" && raw.fontFamily.trim() ? raw.fontFamily.trim().slice(0, 160) : null;
    out.pageLimit = Number.isFinite(Number(raw.pageLimit)) && raw.pageLimit >= 20 && raw.pageLimit <= 200 ? Number(raw.pageLimit) : null;
    return out;
  } catch (e) {
    return { preset: "dark-glass", radius: null, blur: null, opacity: null, width: null, controlScheme: "auto", fontSize: null, fontFamily: null, pageLimit: null };
  }
}
function readCapsuleSnapshot() {
  if (typeof localStorage === "undefined") return null;
  const parse = (key) => {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return null;
      const obj = JSON.parse(raw);
      return obj && typeof obj === "object" ? obj : null;
    } catch (e) {
      return null;
    }
  };
  const display = parse(CAPSULE_DISPLAY_KEY);
  const notice = parse(CAPSULE_NOTICE_KEY);
  const colors = parse(CAPSULE_COLOR_KEY);
  if (!display && !notice && !colors) return null;
  return { display: display || {}, notice: notice || {}, colors: colors || {} };
}
function loadPageLimit() {
  try {
    const n = Number(readQaStyle().pageLimit);
    return Number.isFinite(n) && n >= 20 && n <= 200 ? n : 60;
  } catch (e) {
    return 60;
  }
}
function writeQaStyle(next) {
  try {
    const cur = readQaStyle();
    localStorage.setItem(QA_STYLE_KEY, JSON.stringify({ ...cur, ...next }));
  } catch (e) {
  }
  applyQaStyle();
}
function applyQaStyle() {
  if (typeof document === "undefined" || !document.documentElement) return;
  const prefs = readQaStyle();
  const root = document.documentElement;
  const following = prefs.preset === FOLLOW_PRESET;
  const vars = { ...QA_STYLE_PRESETS["dark-glass"].vars };
  if (following) {
    const detail = { radius: prefs.radius, blur: prefs.blur, opacity: prefs.opacity, width: prefs.width };
    Object.assign(vars, qaVarsFromCapsule(readCapsuleSnapshot(), detail));
    vars["--dsmqa-width"] = prefs.width != null ? prefs.width + "px" : "none";
  } else {
    const preset = QA_STYLE_PRESETS[prefs.preset] || QA_STYLE_PRESETS["dark-glass"];
    Object.assign(vars, preset.vars);
    if (prefs.radius != null) vars["--dsmqa-radius"] = prefs.radius + "px";
    if (prefs.blur != null) vars["--dsmqa-blur"] = prefs.blur + "px";
    if (prefs.width != null) vars["--dsmqa-width"] = prefs.width + "px";
    if (prefs.opacity != null) {
      const m = /^rgba?\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)$/.exec(String(vars["--dsmqa-bg"] || ""));
      if (m) vars["--dsmqa-bg"] = `rgba(${m[1]},${m[2]},${m[3]},${prefs.opacity})`;
    }
  }
  for (const key of QA_STYLE_VAR_KEYS) root.style.removeProperty(key);
  for (const [key, value] of Object.entries(vars)) {
    if (value == null || value === "") continue;
    root.style.setProperty(key, value);
  }
  if (following) root.setAttribute("data-dsmqa-follow", "1");
  else root.removeAttribute("data-dsmqa-follow");
  const cs = prefs.controlScheme || "auto";
  if (cs === "auto") root.removeAttribute("data-dsmqa-ctl");
  else root.setAttribute("data-dsmqa-ctl", cs);
  if (prefs.fontSize != null) root.style.setProperty("--dsmqa-font-size", prefs.fontSize + "px");
  else root.style.removeProperty("--dsmqa-font-size");
  if (prefs.fontFamily) root.style.setProperty("--dsmqa-font-family", prefs.fontFamily);
  else root.style.removeProperty("--dsmqa-font-family");
}
var QA_GROUP_META = [
  { key: "running", label: "\u8FDB\u884C\u4E2D", color: "#EAB308" },
  { key: "feedback", label: "\u5F85\u4F60\u5904\u7406", color: "#F59E0B" },
  { key: "error", label: "\u51FA\u9519", color: "#EF4444" },
  { key: "done", label: "\u521A\u5B8C\u6210 \xB7 \u672A\u8BFB", color: "#22C55E" }
];
var dsmScrollProbeDone = false;
function dsmProbeScroll(el) {
  if (dsmScrollProbeDone || !el) return;
  dsmScrollProbeDone = true;
  try {
    const parts = [];
    let cur = el;
    for (let i = 0; i < 7 && cur; i += 1) {
      const cs = window.getComputedStyle(cur);
      const cls = String(cur.className || "").split(/\s+/).filter(Boolean).slice(0, 2).join(".");
      parts.push(`${i}:${cur.tagName.toLowerCase()}${cls ? "." + cls : ""} oy=${cs.overflowY} ch=${cur.clientHeight} sh=${cur.scrollHeight}`);
      cur = cur.parentElement;
    }
    dsmDebugLog("panel:scroll", parts.join(" | "));
  } catch (e) {
  }
}
var QA_COLLAPSE_KEY = "dsm-qa-collapsed-v1";
function readQaCollapsed() {
  try {
    return normalizeCollapsed(JSON.parse(window.localStorage.getItem(QA_COLLAPSE_KEY) || "{}"));
  } catch (e) {
    return {};
  }
}
function writeQaCollapsed(next) {
  try {
    window.localStorage.setItem(QA_COLLAPSE_KEY, JSON.stringify(next));
  } catch (e) {
  }
}
var dsmFitLogged = false;
function dsmFitPanel(el) {
  if (!el || typeof window === "undefined") return;
  try {
    let anc = el.parentElement;
    while (anc && anc !== document.body && anc !== document.documentElement && anc.clientHeight <= 0) {
      anc = anc.parentElement;
    }
    let avail = 0;
    if (anc && anc !== document.body && anc !== document.documentElement) {
      const ar = anc.getBoundingClientRect();
      const offset = el.getBoundingClientRect().top - ar.top + anc.scrollTop;
      const appliedGap = Number.parseFloat(el.style.getPropertyValue("--dsmqa-gap-top")) || 0;
      const naturalTop = el.getBoundingClientRect().top - ar.top + appliedGap;
      const gapTop = Math.max(0, Math.min(40, Math.round(naturalTop)));
      const following = document.documentElement.getAttribute("data-dsmqa-follow") === "1";
      avail = Math.max(200, Math.floor(anc.clientHeight - (offset + appliedGap) - 6));
      const height = avail + (following ? gapTop : 0);
      el.style.maxHeight = height + "px";
      el.style.setProperty("--dsmqa-avail", height + "px");
      el.style.setProperty("--dsmqa-gap-top", gapTop + "px");
    }
    let cur = el.parentElement;
    let bg = "";
    while (cur && !bg) {
      const c = window.getComputedStyle(cur).backgroundColor;
      if (c && c !== "transparent" && !/,\s*0(\.0+)?\)$/.test(c)) bg = c;
      cur = cur.parentElement;
    }
    if (bg) el.style.setProperty("--dsmqa-head-bg", bg);
    if (!dsmFitLogged) {
      dsmFitLogged = true;
      const cls = anc ? String(anc.className || "").split(/\s+/).filter(Boolean).slice(0, 2).join(".") : "";
      const ar = anc ? anc.getBoundingClientRect() : null;
      const pr = el.getBoundingClientRect();
      const st = el.querySelector(".dsm-qa-sticky");
      const stRect = st ? st.getBoundingClientRect() : null;
      dsmDebugLog("panel:fit", `avail=${avail} anc=${anc ? anc.tagName.toLowerCase() : "-"}${cls ? "." + cls : ""} ch=${anc ? anc.clientHeight : 0} head-bg=${bg || "(none)"} pt=${ar ? Math.round(pr.top - ar.top) : "?"} st=${stRect ? Math.round(stRect.height) : 0} stTop=${stRect && ar ? Math.round(stRect.top - pr.top) : "?"} sh=${el.scrollHeight} chh=${el.clientHeight} stv=${el.scrollTop}`);
    }
  } catch (e) {
  }
}
function DsmQuickAccessPanel({ compact = false } = {}) {
  const [view, setView] = import_react.default.useState({ rows: [], attentionIds: /* @__PURE__ */ new Set() });
  const rows = view.rows;
  const rootRef = import_react.default.useRef(null);
  import_react.default.useEffect(() => {
    dsmProbeScroll(rootRef.current);
    dsmFitPanel(rootRef.current);
    const onResize = () => dsmFitPanel(rootRef.current);
    window.addEventListener("resize", onResize);
    const late = window.setTimeout(() => dsmFitPanel(rootRef.current), 1200);
    return () => {
      window.removeEventListener("resize", onResize);
      window.clearTimeout(late);
    };
  }, []);
  const [collapsed, setCollapsed] = import_react.default.useState(readQaCollapsed);
  const toggleFold = (key) => setCollapsed((cur) => {
    const next = { ...cur };
    if (next[key]) delete next[key];
    else next[key] = true;
    writeQaCollapsed(next);
    return next;
  });
  import_react.default.useEffect(() => {
    dsmDebugLog("rail:body-rendered", "compact=" + !!compact);
  }, [compact]);
  const [jumpErr, setJumpErr] = import_react.default.useState("");
  const [query, setQuery] = import_react.default.useState("");
  const [, setJobsVer] = import_react.default.useState(0);
  import_react.default.useEffect(() => {
    const collect = () => {
      const viaUi = dsmRowsFromUiSession();
      const rows2 = viaUi !== null ? viaUi : [...quickAccessRegistry.values()];
      const pending = [];
      for (const r of rows2) {
        if (r.state !== "done") continue;
        if (dsmTurnKind.has(r.sessionId)) continue;
        dsmTurnKind.set(r.sessionId, "pending");
        pending.push(r.sessionId);
      }
      for (const [sid, kind] of dsmTurnKind.entries()) {
        if (kind === "pending" && !pending.includes(sid)) pending.push(sid);
      }
      if (pending.length) dsmFetchTurnKindBatch(pending);
      return {
        rows: foldSubagentRows(rows2, dsmLineage, (id) => dsmTitleOf(id)),
        attentionIds: new Set(rows2.map((r) => String(r.sessionId)))
      };
    };
    const tick = (force = false) => {
      dsmEnsureHostTitles(force);
      setView(collect());
    };
    tick(true);
    const timer = window.setInterval(tick, 1e3);
    let unsub = null;
    if (dsmUiSessionStatus && typeof dsmUiSessionStatus.subscribe === "function") {
      try {
        unsub = dsmUiSessionStatus.subscribe(() => setView(collect()));
      } catch (e) {
        unsub = null;
      }
    }
    return () => {
      window.clearInterval(timer);
      if (typeof unsub === "function") unsub();
    };
  }, []);
  const groups = import_react.default.useMemo(() => groupQuickAccess(rows), [rows]);
  const summary = import_react.default.useMemo(() => summaryCounts(rows), [rows]);
  const needle = query.trim().toLocaleLowerCase();
  const isFolded = (key) => !needle && !!collapsed[key];
  const matchRow = (row) => !needle || String(row.title || "").toLocaleLowerCase().includes(needle) || String(row.state || "").includes(needle) || String(row.workspaceTitle || "").toLocaleLowerCase().includes(needle);
  const metaItems = foldActivityItems(dsmActivityItems(), dsmLineage, dsmTitleOf);
  const now = Date.now();
  const recentSec = recentActiveRows(metaItems, { now, exclude: view.attentionIds });
  const recentShown = recentSec.rows.filter(matchRow);
  const markedByKind = markedRowsByKind(metaItems, {
    now,
    exclude: /* @__PURE__ */ new Set([...view.attentionIds, ...recentSec.rows.map((r) => r.sessionId)])
  });
  const markedShownByKind = {};
  for (const kind of QA_MARKED_KINDS) markedShownByKind[kind] = markedByKind[kind].rows.filter(matchRow);
  const markedShown = QA_MARKED_KINDS.flatMap((kind) => markedShownByKind[kind]);
  const shownGroups = QA_GROUP_META.map(({ key, label, color }) => ({ key, label, color, list: (groups[key] || []).filter(matchRow) })).filter((g) => g.list.length > 0);
  const hasAny = shownGroups.length > 0 || recentShown.length > 0 || markedShown.length > 0;
  const jump = (row) => {
    const svc = dsmSessionsService();
    if (!svc || typeof svc.open !== "function") {
      setJumpErr("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u672A\u5F00\u653E\u4F1A\u8BDD\u5207\u6362\u63A5\u53E3\uFF0C\u8BF7\u5728\u4FA7\u680F\u624B\u52A8\u67E5\u627E\u8BE5\u4F1A\u8BDD");
      return;
    }
    try {
      svc.open(row.sessionId);
      setJumpErr("");
      quickAccessRegistry.delete(String(row.sessionId));
    } catch (e) {
      setJumpErr("\u8DF3\u8F6C\u5931\u8D25\uFF1A" + String(e && e.message || e));
    }
  };
  const jobsOf = (row) => row && row.sessionId != null ? dsmJobMap.get(String(row.sessionId)) || [] : [];
  const toggleJobsOf = (row) => {
    const sid = String(row.sessionId);
    if (dsmJobsOpen.has(sid)) dsmJobsOpen.delete(sid);
    else dsmJobsOpen.add(sid);
    dsmSaveJobsOpen();
    setJobsVer((n) => n + 1);
  };
  const renderJobsBadge = (row) => {
    const jobs = jobsOf(row);
    if (!jobs.length) return null;
    const open = dsmJobsOpen.has(String(row.sessionId));
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
      "button",
      {
        type: "button",
        className: "dsm-qa-jobs-t",
        title: jobs.length + " \u4E2A\u540E\u53F0\u4EFB\u52A1\u8FD8\u5728\u8DD1\uFF08\u70B9\u51FB" + (open ? "\u6536\u8D77" : "\u5C55\u5F00") + "\uFF09",
        "aria-expanded": open,
        "aria-label": (open ? "\u6536\u8D77" : "\u5C55\u5F00") + "\u8BE5\u4F1A\u8BDD\u7684 " + jobs.length + " \u4E2A\u540E\u53F0\u4EFB\u52A1",
        onClick: (e) => {
          e.preventDefault();
          e.stopPropagation();
          toggleJobsOf(row);
        },
        children: jobBadgeText(jobs.length, open)
      }
    );
  };
  const renderJobList = (row) => {
    const jobs = jobsOf(row);
    if (!jobs.length || !dsmJobsOpen.has(String(row.sessionId))) return null;
    const head = jobs.slice(0, JOB_BADGE_MAX_ROWS);
    const rest = jobs.length - head.length;
    const nowMs = Date.now();
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-jobs", children: [
      head.map((j) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-job", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-job-name", children: j.label || j.kind || shortId(j.id) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-job-age", children: jobDurationLabel(nowMs - (j.startedAt || nowMs)) })
      ] }, j.id)),
      rest > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-job dsm-qa-job-more", children: [
        "\u8FD8\u6709 ",
        rest,
        " \u4E2A\u540E\u53F0\u4EFB\u52A1\u672A\u5217\u51FA"
      ] })
    ] });
  };
  const renderSec = (key, label, hint, shown, total) => {
    if (!shown.length) return null;
    const hidden = Math.max(0, Number(total || 0) - shown.length);
    const off = isFolded(key);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-group dsm-qa-sec", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "button",
        {
          type: "button",
          className: "dsm-qa-group-t dsm-qa-sec-h dsm-qa-fold",
          "aria-expanded": !off,
          title: off ? "\u5C55\u5F00\u8FD9\u4E00\u7EC4" : "\u6536\u8D77\u8FD9\u4E00\u7EC4",
          onClick: () => toggleFold(key),
          children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-caret", children: off ? "\u25B8" : "\u25BE" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-sec-label", children: [
              label,
              "\uFF08",
              shown.length,
              "\uFF09"
            ] }),
            hint && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-sec-hint", children: hint }),
            hidden > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-sec-hint", children: [
              "\u53E6\u6709 ",
              hidden,
              " \u4E2A\u672A\u663E\u793A"
            ] })
          ]
        }
      ),
      !off && shown.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.default.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "div",
          {
            role: "button",
            tabIndex: 0,
            className: "dsm-qa-row",
            title: (row.title || row.sessionId) + (row.subagentCount ? `\uFF08\u542B ${row.subagentCount} \u4E2A\u5B50\u4EE3\u7406\uFF0C\u5DF2\u6298\u53E0\uFF09` : "") + (row.workspaceTitle ? `\uFF08${row.workspaceTitle}\uFF09` : "") + (row.ago ? ` \xB7 ${row.ago}` : "") + "\uFF08\u70B9\u51FB\u8DF3\u8F6C\uFF09",
            onClick: () => jump(row),
            onKeyDown: (e) => {
              if (e.key !== "Enter" && e.key !== " ") return;
              e.preventDefault();
              jump(row);
            },
            children: [
              (row.badges || []).map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-badge", children: b }, b)),
              renderJobsBadge(row),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-row-t", children: row.title || shortId(row.sessionId) }),
              row.subagentCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-kids", title: `${row.subagentCount} \u4E2A\u5B50\u4EE3\u7406\u5DF2\u6298\u53E0\u5728\u7236\u4F1A\u8BDD\u4E0B`, children: [
                "\u25B8 ",
                row.subagentCount,
                " \u5B50\u4EE3\u7406"
              ] }),
              row.workspaceTitle && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-ws", children: row.workspaceTitle }),
              row.ago && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-ago", children: row.ago })
            ]
          }
        ),
        renderJobList(row)
      ] }, row.sessionId))
    ] }, key);
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: rootRef, className: compact ? "dsm-qa-rail" : "dsm-qa-main", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-sticky", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-main-head", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-main-title", children: "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-main-count", children: groups.count > 0 ? `${groups.count} \u4E2A` : "\u6682\u65E0" }),
        !compact && dsmOpenQuickAccessTab && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            className: "archv-btn",
            title: "\u5728\u53F3\u4FA7\u680F\u6253\u5F00\uFF08\u53EF\u4E0E\u4F1A\u8BDD\u5E76\u5217\u67E5\u770B\uFF09",
            onClick: () => {
              const t = dsmRailTarget();
              if (t.id && dsmOpenQuickAccessTab(t.id)) {
                setJumpErr("");
                return;
              }
              dsmDebugLog("rail:open-fail", JSON.stringify({ id: t.id, via: t.via, tried: t.tried || [] }));
              setJumpErr(t.id ? "\u53F3\u680F\u63A5\u53E3\u4E0D\u53EF\u7528\uFF0C\u5DF2\u4FDD\u7559\u5168\u5C40\u9762\u677F" : "\u8FD8\u6CA1\u6709\u53EF\u7528\u7684\u4F1A\u8BDD\uFF1A\u5148\u5728\u5DE6\u4FA7\u9009\u4E2D\u6216\u6253\u5F00\u4E00\u4E2A\u4F1A\u8BDD\u518D\u8BD5");
            },
            children: "\u5728\u53F3\u680F\u6253\u5F00"
          }
        )
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-sum", role: "status", title: "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD\u9762\u677F\u7EDF\u8BA1\uFF08\u5171 N \u4E2A = \u63D2\u4EF6\u7D22\u5F15\u5230\u7684\u4F1A\u8BDD\u603B\u6570\uFF09", children: [
        QA_GROUP_META.map(({ key, label, color }) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-sum-i" + (summary[key] ? " dsm-qa-sum-on" : ""), children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-dot", style: { background: color } }),
          label,
          " ",
          summary[key]
        ] }, key)),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-sum-i dsm-qa-sum-all", children: [
          "\u5171 ",
          dsmMetaCache.size,
          " \u4E2A\u4F1A\u8BDD"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "input",
        {
          className: "dsm-qa-search",
          type: "text",
          value: query,
          placeholder: "\u7B5B\u9009\uFF08\u6807\u9898 / \u72B6\u6001 / \u5DE5\u4F5C\u533A\uFF09",
          "aria-label": "\u7B5B\u9009\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD",
          onChange: (e) => setQuery(e.target.value)
        }
      )
    ] }),
    jumpErr && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note dsm-qa-err", children: jumpErr }),
    !hasAny && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-note", children: [
      needle ? "\u6CA1\u6709\u5339\u914D\u7684\u4F1A\u8BDD\u3002" : "\u6682\u65E0\u8FDB\u884C\u4E2D / \u5F85\u5904\u7406 / \u51FA\u9519 / \u521A\u5B8C\u6210\u7684\u4F1A\u8BDD\u3002",
      !needle && !metaItems.length && (dsmUiSessionStatus ? "" : "\uFF08\u6298\u53E0\u5206\u7EC4\u91CC\u7684\u4F1A\u8BDD\u8981\u5C55\u5F00\u540E\u624D\u4F1A\u51FA\u73B0\u5728\u8FD9\u91CC\uFF09")
    ] }),
    shownGroups.map(({ key, label, color, list }) => {
      const off = isFolded(key);
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-qa-group", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "dsm-qa-group-t dsm-qa-fold",
            "aria-expanded": !off,
            title: off ? "\u5C55\u5F00\u8FD9\u4E00\u7EC4" : "\u6536\u8D77\u8FD9\u4E00\u7EC4",
            onClick: () => toggleFold(key),
            children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-caret", children: off ? "\u25B8" : "\u25BE" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-dot", style: { background: color } }),
              label,
              "\uFF08",
              list.length,
              "\uFF09"
            ]
          }
        ),
        !off && list.map((row) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.default.Fragment, { children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "div",
            {
              role: "button",
              tabIndex: 0,
              className: "dsm-qa-row",
              title: (row.title || row.sessionId) + (row.subagentCount ? `\uFF08\u542B ${row.subagentCount} \u4E2A\u5B50\u4EE3\u7406\uFF0C\u5DF2\u6298\u53E0\uFF09` : "") + "\uFF08\u70B9\u51FB\u8DF3\u8F6C\uFF09",
              onClick: () => jump(row),
              onKeyDown: (e) => {
                if (e.key !== "Enter" && e.key !== " ") return;
                e.preventDefault();
                jump(row);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-dot", style: { background: color } }),
                renderJobsBadge(row),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-qa-row-t", children: row.title || shortId(row.sessionId) }),
                row.subagentCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-qa-kids", title: `${row.subagentCount} \u4E2A\u5B50\u4EE3\u7406\u5DF2\u6298\u53E0\u5728\u7236\u4F1A\u8BDD\u4E0B`, children: [
                  "\u25B8 ",
                  row.subagentCount,
                  " \u5B50\u4EE3\u7406"
                ] })
              ]
            }
          ),
          renderJobList(row)
        ] }, row.sessionId))
      ] }, key);
    }),
    renderSec(
      "sec:recent",
      "\u6700\u8FD1\u6D3B\u8DC3",
      `\u8FD1 ${Math.round(QA_RECENT_WINDOW_MS / 36e5)} \u5C0F\u65F6\u6709\u66F4\u65B0`,
      recentShown,
      recentSec.total
    ),
    QA_MARKED_KINDS.map((kind) => renderSec(
      `sec:marked:${kind}`,
      QA_MARKED_KIND_LABEL[kind],
      QA_MARKED_KIND_HINT[kind],
      markedShownByKind[kind],
      markedByKind[kind].total
    ))
  ] });
}
var dsmClientCtx = null;
function dsmSessionsService() {
  try {
    if (!dsmClientCtx || typeof dsmClientCtx.get !== "function") return null;
    const native = dsmClientCtx.get("sessions");
    if (native && (typeof native.open === "function" || typeof native.openSubagent === "function")) return native;
    const ui = dsmClientCtx.get("uiWorkspace");
    if (!ui || typeof ui.openSession !== "function") return native;
    let lastOpened = null;
    const bridge = {
      open(id) {
        if (id === null || id === void 0) return;
        const target = String(id);
        ui.openSession(target);
        lastOpened = target;
      },
      openSubagent(address) {
        if (address === null || address === void 0) return;
        if (typeof address === "object") {
          ui.openSession(address);
          lastOpened = String(address.childSessionId);
        } else {
          bridge.open(address);
        }
      },
      // 新核心的子代理目录由投影自动维护，无需手动刷新。
      refreshSubagents() {
      }
    };
    Object.defineProperty(bridge, "list", {
      configurable: true,
      get() {
        return { getSnapshot: () => ({ current: lastOpened }) };
      }
    });
    return bridge;
  } catch (e) {
    return null;
  }
}
function dsmCurrentSessionId(svc) {
  try {
    const snap = svc && svc.list && typeof svc.list.getSnapshot === "function" ? svc.list.getSnapshot() : null;
    return snap && snap.current != null ? String(snap.current) : null;
  } catch (e) {
    return null;
  }
}
async function dsmOpenSessionById(childId, directParentId) {
  const sid = String(childId || "");
  if (!sid) return "failed";
  const svc = dsmSessionsService();
  if (!svc) return "no-service";
  const parent = directParentId ? String(directParentId) : null;
  if (typeof svc.open === "function") {
    try {
      svc.open(sid);
      await new Promise((r) => setTimeout(r, 350));
      if (dsmCurrentSessionId(svc) === sid) return "ok";
    } catch (e) {
    }
  }
  if (parent && typeof svc.openSubagent === "function") {
    try {
      if (typeof svc.refreshSubagents === "function") await svc.refreshSubagents(parent);
      svc.openSubagent({ parentSessionId: parent, childSessionId: sid, mode: "continuable" });
      await new Promise((r) => setTimeout(r, 350));
      if (dsmCurrentSessionId(svc) === sid) return "ok";
      return "ok";
    } catch (e) {
    }
  }
  return "failed";
}
var DSM_CLIENT_ID = (() => {
  try {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
  } catch (e) {
  }
  return `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
})();
function dsmActiveSessionId() {
  try {
    if (!dsmClientCtx || typeof dsmClientCtx.get !== "function") return null;
    const ui = dsmClientCtx.get("uiWorkspace");
    if (ui) {
      const snap = ui.selection && typeof ui.selection.getSnapshot === "function" ? ui.selection.getSnapshot() : null;
      if (snap && snap.sessionId != null) return String(snap.sessionId);
      const ref = ui.mainReference;
      if (ref && ref.sessionId != null) return String(ref.sessionId);
    }
    const native = dsmClientCtx.get("sessions");
    if (native && native.list && typeof native.list.getSnapshot === "function") {
      const snap = native.list.getSnapshot();
      if (snap && snap.current != null) return String(snap.current);
    }
  } catch (e) {
  }
  return null;
}
var DSM_ACTIVE_HEARTBEAT_MS = 15e3;
var DSM_ACTIVE_MIN_REPORT_MS = 3e4;
var dsmLastActiveReport = { id: null, at: 0 };
async function reportActiveSession(force) {
  const id = dsmActiveSessionId();
  const now = Date.now();
  if (!force && id === dsmLastActiveReport.id && now - dsmLastActiveReport.at < DSM_ACTIVE_MIN_REPORT_MS) return;
  dsmLastActiveReport = { id, at: now };
  try {
    await postJSON("/archived-sessions/active-session", { clientId: DSM_CLIENT_ID, sessionId: id });
  } catch (e) {
  }
}
async function postActiveAware(path, body) {
  await reportActiveSession(true).catch(() => null);
  return postJSON(path, body);
}
var NAV_CSS = `
[data-dsh-nav-sessions] > svg:first-child { display: none; }
[data-dsh-nav-sessions]::before {
  content: ''; flex: none; width: 16px; height: 16px; background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg%20xmlns%3D'http://www.w3.org/2000/svg'%20width%3D'24'%20height%3D'24'%20viewBox%3D'0%200%2024%2024'%20fill%3D'none'%20stroke%3D'black'%20stroke-width%3D'2'%20stroke-linecap%3D'round'%20stroke-linejoin%3D'round'%3E%3Cpath%20d%3D'M21%208v13H3V8'/%3E%3Cpath%20d%3D'M1%203h22v5H1z'/%3E%3Cpath%20d%3D'M10%2012h4'/%3E%3C/svg%3E") center / contain no-repeat;
  mask: url("data:image/svg+xml,%3Csvg%20xmlns%3D'http://www.w3.org/2000/svg'%20width%3D'24'%20height%3D'24'%20viewBox%3D'0%200%2024%2024'%20fill%3D'none'%20stroke%3D'black'%20stroke-width%3D'2'%20stroke-linecap%3D'round'%20stroke-linejoin%3D'round'%3E%3Cpath%20d%3D'M21%208v13H3V8'/%3E%3Cpath%20d%3D'M1%203h22v5H1z'/%3E%3Cpath%20d%3D'M10%2012h4'/%3E%3C/svg%3E") center / contain no-repeat;
}
`;
function markSettingsNav() {
  const LABEL = "\u4F1A\u8BDD\u7BA1\u7406";
  let disposed = false;
  let frame = 0;
  const run = () => {
    frame = 0;
    if (disposed) return;
    if (!document.querySelector('[role="dialog"]')) return;
    const buttons = document.querySelectorAll('[role="dialog"] nav button');
    for (const b of buttons) {
      const t = (b.textContent || "").trim();
      if (t === LABEL) b.setAttribute("data-dsh-nav-sessions", "");
      else b.removeAttribute("data-dsh-nav-sessions");
    }
  };
  const sync = () => {
    if (!frame && !disposed) frame = requestAnimationFrame(run);
  };
  run();
  const obs = new MutationObserver(sync);
  obs.observe(document.body, { childList: true, subtree: true });
  return () => {
    disposed = true;
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    obs.disconnect();
    document.querySelectorAll("[data-dsh-nav-sessions]").forEach((e) => e.removeAttribute("data-dsh-nav-sessions"));
  };
}
function installSettingsNavIcons(ctx) {
  const styleEl = document.createElement("style");
  styleEl.textContent = NAV_CSS;
  document.head.appendChild(styleEl);
  const dispose = markSettingsNav();
  ctx.effect(() => () => {
    dispose();
    if (styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
  });
}
function SessionPanel({ workspacesSvc }) {
  const [sessions, setSessions] = (0, import_react.useState)(null);
  const [workspaces, setWorkspaces] = (0, import_react.useState)([]);
  const [capabilities, setCapabilities] = (0, import_react.useState)(null);
  const initialPrefs = (0, import_react.useRef)(loadPanelPrefs()).current;
  const DSM_PAGE_SIZE = loadPageLimit();
  const [visibleCount, setVisibleCount] = (0, import_react.useState)(DSM_PAGE_SIZE);
  const [moreOpen, setMoreOpen] = (0, import_react.useState)(false);
  const [filter, setFilter] = (0, import_react.useState)(() => ["all", "active", "archived", "starred", "review", "empty", "trash"].includes(initialPrefs.filter) ? initialPrefs.filter : "all");
  const [query, setQuery] = (0, import_react.useState)("");
  const [workspaceFilter, setWorkspaceFilter] = (0, import_react.useState)(() => initialPrefs.workspaceFilter || "all");
  const [sortBy, setSortBy] = (0, import_react.useState)(() => ["newest", "oldest", "title", "priority"].includes(initialPrefs.sortBy) ? initialPrefs.sortBy : "newest");
  const [selected, setSelected] = (0, import_react.useState)({});
  const [delTarget, setDelTarget] = (0, import_react.useState)(null);
  const [cascadeSub, setCascadeSub] = (0, import_react.useState)(true);
  (0, import_react.useEffect)(() => {
    if (delTarget) setCascadeSub(true);
  }, [delTarget]);
  const [confirmBatch, setConfirmBatch] = (0, import_react.useState)(false);
  const [batchMoveOpen, setBatchMoveOpen] = (0, import_react.useState)(false);
  const [batchMetaOpen, setBatchMetaOpen] = (0, import_react.useState)(false);
  const [batchPrio, setBatchPrio] = (0, import_react.useState)("");
  const [noteDrafts, setNoteDrafts] = (0, import_react.useState)({});
  const [busy, setBusy] = (0, import_react.useState)(null);
  const [openMove, setOpenMove] = (0, import_react.useState)(null);
  const [moveMode, setMoveMode] = (0, import_react.useState)("existing");
  const [targetWs, setTargetWs] = (0, import_react.useState)("");
  const [newPath, setNewPath] = (0, import_react.useState)("");
  const [error, setError] = (0, import_react.useState)(null);
  const [retry, setRetry] = (0, import_react.useState)(null);
  const [toast, setToast] = (0, import_react.useState)(null);
  const [picking, setPicking] = (0, import_react.useState)(false);
  const [trash, setTrash] = (0, import_react.useState)([]);
  const [pendingQueue, setPendingQueue] = (0, import_react.useState)([]);
  const cancelQueuedMove = async (sid) => {
    try {
      await postJSON("/archived-sessions/pending-moves/cancel", { sessionIds: [sid] });
      showToast("\u5DF2\u53D6\u6D88\u6392\u961F\uFF0C\u4F1A\u8BDD\u7559\u5728\u539F\u5DE5\u4F5C\u533A", "ok");
      setPendingQueue((q) => q.filter((x) => String(x.sessionId) !== String(sid)));
    } catch (e) {
      showToast("\u53D6\u6D88\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    }
  };
  const [trashBusy, setTrashBusy] = (0, import_react.useState)(null);
  const [trashSettings, setTrashSettings] = (0, import_react.useState)({ retentionDays: 0 });
  const [trashCheck, setTrashCheck] = (0, import_react.useState)(null);
  const [purgeTarget, setPurgeTarget] = (0, import_react.useState)(null);
  const [details, setDetails] = (0, import_react.useState)({});
  const detailsAt = (0, import_react.useRef)({});
  const [openDetails, setOpenDetails] = (0, import_react.useState)(null);
  const [detailsLoading, setDetailsLoading] = (0, import_react.useState)(null);
  const [mdBusy, setMdBusy] = (0, import_react.useState)(null);
  const [zipOk, setZipOk] = (0, import_react.useState)(true);
  const [storage, setStorage] = (0, import_react.useState)(null);
  const [storageBusy, setStorageBusy] = (0, import_react.useState)(false);
  const [storageOpen, setStorageOpen] = (0, import_react.useState)(false);
  const [storageError, setStorageError] = (0, import_react.useState)(null);
  const [aa, setAa] = (0, import_react.useState)({ settings: { inactiveDays: 0, skipStarred: true }, lastRunAt: null, lastArchivedCount: 0 });
  const [aaOpen, setAaOpen] = (0, import_react.useState)(false);
  const [aaBusy, setAaBusy] = (0, import_react.useState)(false);
  const [wsArch, setWsArch] = (0, import_react.useState)({ items: [], keys: [] });
  const [wsArchOpen, setWsArchOpen] = (0, import_react.useState)(false);
  const [wsArchBusy, setWsArchBusy] = (0, import_react.useState)(false);
  const zipChecked = (0, import_react.useRef)(false);
  const [openMenu, setOpenMenu] = (0, import_react.useState)(null);
  const timer = (0, import_react.useRef)(null);
  const storageDirty = (0, import_react.useRef)(false);
  const menuRef = (0, import_react.useRef)(null);
  const dialogRef = (0, import_react.useRef)(null);
  const [lineage, setLineage] = (0, import_react.useState)({});
  const [openKids, setOpenKids] = (0, import_react.useState)({});
  const [openBranches, setOpenBranches] = (0, import_react.useState)(() => {
    try {
      const v = JSON.parse(localStorage.getItem("dsm-branch-open-v1") || "[]");
      const o = {};
      for (const k of Array.isArray(v) ? v : []) if (typeof k === "string") o[k] = true;
      return o;
    } catch (e) {
      return {};
    }
  });
  const toggleBranch = (rootId) => setOpenBranches((prev) => {
    const next = Object.assign({}, prev);
    if (next[rootId]) delete next[rootId];
    else next[rootId] = true;
    try {
      localStorage.setItem("dsm-branch-open-v1", JSON.stringify(Object.keys(next)));
    } catch (e) {
    }
    return next;
  });
  const [groupByLineage, setGroupByLineage] = (0, import_react.useState)(() => initialPrefs.groupByLineage !== false);
  const [openOrphans, setOpenOrphans] = (0, import_react.useState)(false);
  const [tagDefs, setTagDefs] = (0, import_react.useState)([]);
  const [assignments, setAssignments] = (0, import_react.useState)({});
  const [tagsState, setTagsState] = (0, import_react.useState)("loading");
  const tagsReady = tagsState === "ready";
  const [tagFilter, setTagFilter] = (0, import_react.useState)("");
  const [savedFilters, setSavedFilters] = (0, import_react.useState)([]);
  const [openTags, setOpenTags] = (0, import_react.useState)(null);
  const [openTagMgr, setOpenTagMgr] = (0, import_react.useState)(false);
  const [qaStyleOpen, setQaStyleOpen] = (0, import_react.useState)(false);
  const [mcpOpen, setMcpOpen] = (0, import_react.useState)(false);
  const [mcpRows, setMcpRows] = (0, import_react.useState)(null);
  const [mcpBusy, setMcpBusy] = (0, import_react.useState)(false);
  const [mcpErr, setMcpErr] = (0, import_react.useState)("");
  const [mcpNote, setMcpNote] = (0, import_react.useState)("");
  const [skillOpen, setSkillOpen] = (0, import_react.useState)(false);
  const [skillData, setSkillData] = (0, import_react.useState)(null);
  const [skillBusy, setSkillBusy] = (0, import_react.useState)(false);
  const [skillErr, setSkillErr] = (0, import_react.useState)("");
  const [skillNote, setSkillNote] = (0, import_react.useState)("");
  const [skillImportRoot, setSkillImportRoot] = (0, import_react.useState)("");
  const skillFileRef = (0, import_react.useRef)(null);
  const [settingsOpen, setSettingsOpen] = (0, import_react.useState)(false);
  const [settingsTab, setSettingsTab] = (0, import_react.useState)("appearance");
  const [routerOpen, setRouterOpen] = (0, import_react.useState)(false);
  const [routerTab, setRouterTab] = (0, import_react.useState)("llm");
  const [routerSnap, setRouterSnap] = (0, import_react.useState)(null);
  const [routerBusy, setRouterBusy] = (0, import_react.useState)(false);
  const [routerErr, setRouterErr] = (0, import_react.useState)("");
  const [routerNote, setRouterNote] = (0, import_react.useState)("");
  const [routerEdit, setRouterEdit] = (0, import_react.useState)("");
  const [routerDraft, setRouterDraft] = (0, import_react.useState)({ id: "", name: "", chain: "" });
  const [routerNew, setRouterNew] = (0, import_react.useState)({ open: false, id: "", name: "", chain: "" });
  const [qaStyleTick, setQaStyleTick] = (0, import_react.useState)(0);
  const [tagBusy, setTagBusy] = (0, import_react.useState)(null);
  const [mgrBusy, setMgrBusy] = (0, import_react.useState)(false);
  const [cardTagName, setCardTagName] = (0, import_react.useState)("");
  const [mgrTagName, setMgrTagName] = (0, import_react.useState)("");
  const [renamingTagId, setRenamingTagId] = (0, import_react.useState)(null);
  const [renameTagValue, setRenameTagValue] = (0, import_react.useState)("");
  const [mergeTarget, setMergeTarget] = (0, import_react.useState)({});
  const [saveFilterOpen, setSaveFilterOpen] = (0, import_react.useState)(false);
  const [saveFilterName, setSaveFilterName] = (0, import_react.useState)("");
  const [appliedSavedId, setAppliedSavedId] = (0, import_react.useState)("");
  const tagFilterRef = (0, import_react.useRef)("");
  tagFilterRef.current = tagFilter;
  const tagMap = (0, import_react.useMemo)(() => new Map(tagDefs.map((t) => [String(t.id), String(t.name)])), [tagDefs]);
  const tagUsage = (0, import_react.useMemo)(() => {
    const m = {};
    for (const ids of Object.values(assignments)) for (const id of Array.isArray(ids) ? ids : []) m[String(id)] = (m[String(id)] || 0) + 1;
    return m;
  }, [assignments]);
  const tagsBlockedTitle = tagsState === "failed" ? "\u6807\u7B7E\u6570\u636E\u672A\u80FD\u52A0\u8F7D\uFF0C\u6682\u65F6\u65E0\u6CD5\u4F7F\u7528\u6807\u7B7E\u529F\u80FD\uFF08\u91CD\u65B0\u6253\u5F00\u8BBE\u7F6E\u9762\u677F\u53EF\u91CD\u8BD5\uFF09" : "\u6807\u7B7E\u6570\u636E\u52A0\u8F7D\u4E2D\uFF0C\u7A0D\u5019\u5373\u53EF\u4F7F\u7528";
  const loadTags = () => postJSON("/archived-sessions/tags/list", {}).then((r) => {
    const defs = r && Array.isArray(r.tags) ? r.tags : [];
    setTagDefs(defs);
    setAssignments(r && r.assignments && typeof r.assignments === "object" && !Array.isArray(r.assignments) ? r.assignments : {});
    setTagsState("ready");
    const cur = tagFilterRef.current;
    if (cur && !defs.some((t) => String(t.id) === cur)) setTagFilter("");
  }).catch(() => {
    setTagDefs([]);
    setAssignments({});
    setTagsState("failed");
    if (tagFilterRef.current) setTagFilter("");
  });
  const loadSavedFilters = () => postJSON("/archived-sessions/filters/list", {}).then((r) => setSavedFilters(r && Array.isArray(r.items) ? r.items : [])).catch(() => setSavedFilters([]));
  const setSessionTags = async (sid, nextIds) => {
    const key = String(sid);
    const prev = Array.isArray(assignments[key]) ? assignments[key].slice() : [];
    if (prev.length === nextIds.length && prev.every((t, i) => String(t) === String(nextIds[i]))) return;
    const writeLocal = (ids) => {
      setAssignments((a) => {
        const n = Object.assign({}, a);
        if (ids.length) n[key] = ids;
        else delete n[key];
        return n;
      });
      setSessions((s) => s && s.map((x) => String(x.sessionId) === key ? Object.assign({}, x, { tags: ids }) : x));
    };
    writeLocal(nextIds);
    setTagBusy(key);
    try {
      const r = await postJSON("/archived-sessions/tags/set", { sessionId: sid, tagIds: nextIds });
      const row = r && r.assignments && Array.isArray(r.assignments[key]) ? r.assignments[key].map(String) : nextIds.map(String);
      writeLocal(row);
    } catch (e) {
      writeLocal(prev);
      showToast("\u6807\u7B7E\u8BBE\u7F6E\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setTagBusy(null);
    }
  };
  const toggleTagFor = (sid, tagId) => {
    if (tagBusy !== null) return;
    const key = String(sid);
    const cur = Array.isArray(assignments[key]) ? assignments[key] : [];
    const has = cur.some((t) => String(t) === String(tagId));
    const next = has ? cur.filter((t) => String(t) !== String(tagId)) : cur.concat(String(tagId));
    setSessionTags(sid, next);
  };
  const createTagAndAttach = async (sid) => {
    const name = cardTagName.trim();
    if (!name || tagBusy !== null) return;
    setTagBusy(String(sid));
    let fresh = null;
    try {
      const r = await postJSON("/archived-sessions/tags/create", { name });
      if (r && r.tag && r.tag.id != null) fresh = r.tag;
      else throw new Error("\u670D\u52A1\u7AEF\u672A\u8FD4\u56DE\u65B0\u6807\u7B7E");
    } catch (e) {
      showToast("\u65B0\u5EFA\u6807\u7B7E\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    }
    if (!fresh) {
      setTagBusy(null);
      return;
    }
    setTagDefs((d) => d.some((t) => String(t.id) === String(fresh.id)) ? d : d.concat(fresh));
    const cur = Array.isArray(assignments[String(sid)]) ? assignments[String(sid)].slice() : [];
    setCardTagName("");
    await setSessionTags(sid, cur.concat(String(fresh.id)));
  };
  const createTag = async () => {
    const name = mgrTagName.trim();
    if (!name || mgrBusy) return;
    setMgrBusy(true);
    try {
      const r = await postJSON("/archived-sessions/tags/create", { name });
      if (r && r.tag && r.tag.id != null) {
        const fresh = r.tag;
        setTagDefs((d) => d.some((t) => String(t.id) === String(fresh.id)) ? d : d.concat(fresh));
        setMgrTagName("");
      }
    } catch (e) {
      showToast("\u65B0\u5EFA\u6807\u7B7E\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const commitTagRename = async (tag) => {
    const name = renameTagValue.trim();
    if (!name || mgrBusy) {
      setRenamingTagId(null);
      return;
    }
    if (name === tag.name) {
      setRenamingTagId(null);
      return;
    }
    setMgrBusy(true);
    try {
      await postJSON("/archived-sessions/tags/rename", { id: tag.id, name });
      setTagDefs((d) => d.map((t) => String(t.id) === String(tag.id) ? Object.assign({}, t, { name }) : t));
      setRenamingTagId(null);
    } catch (e) {
      showToast("\u91CD\u547D\u540D\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const deleteTag = async (tag) => {
    if (mgrBusy) return;
    if (!window.confirm(tagDeleteConfirm(tag.name))) return;
    setMgrBusy(true);
    try {
      await postJSON("/archived-sessions/tags/delete", { id: tag.id });
      const gone = String(tag.id);
      setTagDefs((d) => d.filter((t) => String(t.id) !== gone));
      setAssignments((a) => {
        const n = {};
        for (const [sid, ids] of Object.entries(a)) {
          const kept = (Array.isArray(ids) ? ids : []).filter((id) => String(id) !== gone);
          if (kept.length) n[sid] = kept;
        }
        return n;
      });
      setSessions((s) => s && s.map((x) => {
        const curT = Array.isArray(x.tags) ? x.tags : [];
        if (!curT.some((id) => String(id) === gone)) return x;
        return Object.assign({}, x, { tags: curT.filter((id) => String(id) !== gone) });
      }));
      if (tagFilterRef.current === gone) setTagFilter("");
      setMergeTarget((m) => {
        const n = Object.assign({}, m);
        delete n[gone];
        return n;
      });
    } catch (e) {
      showToast("\u5220\u9664\u6807\u7B7E\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const mergeTag = async (from) => {
    const toId = mergeTarget[String(from.id)];
    if (!toId || mgrBusy) return;
    setMgrBusy(true);
    try {
      await postJSON("/archived-sessions/tags/merge", { fromId: from.id, toId });
      const gone = String(from.id);
      setTagDefs((d) => d.filter((t) => String(t.id) !== gone));
      setAssignments((a) => {
        const n = {};
        for (const [sid, ids] of Object.entries(a)) {
          const kept = [];
          const seen = /* @__PURE__ */ new Set();
          for (const id of Array.isArray(ids) ? ids : []) {
            const v = String(id) === gone ? String(toId) : String(id);
            if (seen.has(v)) continue;
            seen.add(v);
            kept.push(v);
          }
          if (kept.length) n[sid] = kept;
        }
        return n;
      });
      if (tagFilterRef.current === gone) setTagFilter(String(toId));
      setMergeTarget((m) => {
        const n = Object.assign({}, m);
        delete n[gone];
        return n;
      });
      setSessions((s) => s && s.map((x) => {
        const curT = Array.isArray(x.tags) ? x.tags : [];
        if (!curT.some((id) => String(id) === gone)) return x;
        const nextT = [];
        const seenT = /* @__PURE__ */ new Set();
        for (const id of curT) {
          const v = String(id) === gone ? String(toId) : String(id);
          if (seenT.has(v)) continue;
          seenT.add(v);
          nextT.push(v);
        }
        return Object.assign({}, x, { tags: nextT });
      }));
      showToast(`\u5DF2\u5E76\u5165\u300C${tagMap.get(String(toId)) || "\u76EE\u6807\u6807\u7B7E"}\u300D`);
    } catch (e) {
      showToast("\u5408\u5E76\u6807\u7B7E\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const saveCurrentFilter = async () => {
    const name = saveFilterName.trim();
    if (!name || mgrBusy) return;
    setMgrBusy(true);
    try {
      const r = await postJSON("/archived-sessions/filters/save", {
        name,
        filters: filterSnapshotOf({ filter, workspaceFilter, sortBy, tagFilter })
      });
      if (r && r.item) setSavedFilters((l) => l.some((x) => String(x.id) === String(r.item.id)) ? l : l.concat(r.item));
      setSaveFilterOpen(false);
      setSaveFilterName("");
      showToast(`\u5DF2\u4FDD\u5B58\u7B5B\u9009\u300C${r && r.item && r.item.name || name}\u300D`);
    } catch (e) {
      showToast("\u4FDD\u5B58\u7B5B\u9009\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const applySavedFilter = (id) => {
    const key = String(id);
    setAppliedSavedId(key);
    if (!key) return;
    const item = savedFilters.find((x) => String(x.id) === key);
    if (!item) return;
    const shape = filterShapeFromSaved(item);
    const tagUnavailable = !!shape.tag && (!tagsReady || !tagMap.has(shape.tag));
    const degraded = shape.degraded.slice();
    if (tagUnavailable) degraded.push("tag");
    setFilter(shape.view);
    clearSel();
    setConfirmBatch(false);
    if (shape.view === "starred" || shape.view === "review" || shape.view === "empty" || shape.view === "trash") setMoreOpen(true);
    setWorkspaceFilter(shape.workspace);
    setSortBy(shape.sort);
    setTagFilter(tagUnavailable ? "" : shape.tag);
    if (degraded.length) {
      const labels = { view: "\u89C6\u56FE", workspace: "\u5DE5\u4F5C\u533A", sort: "\u6392\u5E8F", tag: "\u6807\u7B7E" };
      showToast(`\u5DF2\u5E94\u7528\u7B5B\u9009\u300C${item.name}\u300D\uFF0C\u4F46\u5176\u4E2D ${[...new Set(degraded)].map((k) => labels[k] || k).join("\u3001")} \u6761\u4EF6\u5DF2\u5931\u6548\u5E76\u56DE\u843D\u9ED8\u8BA4`, "err");
    }
  };
  const deleteSavedFilter = async (id) => {
    if (mgrBusy) return;
    setMgrBusy(true);
    try {
      await postJSON("/archived-sessions/filters/delete", { ids: [id] });
      setSavedFilters((l) => l.filter((x) => String(x.id) !== String(id)));
      if (String(appliedSavedId) === String(id)) setAppliedSavedId("");
    } catch (e) {
      showToast("\u5220\u9664\u5DF2\u5B58\u7B5B\u9009\u5931\u8D25\uFF1A" + String(e && e.message || e), "err");
    } finally {
      setMgrBusy(false);
    }
  };
  const loadLineage = () => postJSON("/archived-sessions/sidebar-state", {}).then((r) => setLineage(r && r.lineage || {})).catch(() => {
  });
  const showToast = (msg, kind) => {
    if (timer.current) clearTimeout(timer.current);
    setToast({ msg, kind: kind === "err" ? "err" : "ok" });
    timer.current = setTimeout(() => setToast(null), toastDurationFor(msg, kind));
  };
  const copyBuildStamp = async () => {
    const full = String(capabilities && capabilities.buildStamp || "");
    if (!full) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(full);
        showToast("\u5DF2\u590D\u5236\u5B8C\u6574\u7248\u672C\u53F7 " + full, "ok");
        return;
      }
      throw new Error("clipboard unavailable");
    } catch (e) {
      try {
        const ta = document.createElement("textarea");
        ta.value = full;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(ta);
        if (!ok) throw new Error("execCommand failed");
        showToast("\u5DF2\u590D\u5236\u5B8C\u6574\u7248\u672C\u53F7 " + full, "ok");
      } catch (e2) {
        showToast("\u590D\u5236\u5931\u8D25\uFF0C\u5B8C\u6574\u7248\u672C\u53F7\uFF1A" + full, "err");
      }
    }
  };
  const copiedTimer = (0, import_react.useRef)(null);
  const [copiedId, setCopiedId] = (0, import_react.useState)(null);
  const copySessionId = (id) => {
    const markCopied = () => {
      setCopiedId(id);
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopiedId(null), 1400);
    };
    const viaExecCommand = () => {
      try {
        const ta = document.createElement("textarea");
        ta.value = id;
        ta.setAttribute("readonly", "");
        ta.style.cssText = "position:fixed;left:-9999px;top:0;opacity:0";
        document.body.appendChild(ta);
        ta.select();
        const ok = document.execCommand("copy");
        ta.remove();
        if (ok) markCopied();
        else showToast("\u590D\u5236\u5931\u8D25\uFF0C\u5B8C\u6574 ID\uFF1A" + id, "err");
      } catch (e) {
        showToast("\u590D\u5236\u5931\u8D25\uFF0C\u5B8C\u6574 ID\uFF1A" + id, "err");
      }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(id).then(markCopied).catch(viaExecCommand);
    } else viaExecCommand();
  };
  const refresh = () => {
    setError(null);
    Promise.all([
      postJSON("/archived-sessions/sessions", {}),
      postJSON("/archived-sessions/workspaces", {}),
      postJSON("/archived-sessions/capabilities", {})
    ]).then(([s, works, caps]) => {
      const purged = dsmLoadPurged();
      const visible = (s.items || []).filter((x) => !purged.has(String(x.sessionId)));
      setSessions(visible);
      setWorkspaces(works.items || []);
      setCapabilities(caps || null);
      if (caps && caps.buildStamp) console.info("[dsh-lyin-sessions-manager] host build:", caps.buildStamp);
      setSelected({});
      setDelTarget(null);
      setConfirmBatch(false);
      loadLineage();
      loadWsArch();
      if (!targetWs && works.items && works.items.length) setTargetWs(works.items[0].workspaceId);
      loadTrash();
      loadTags();
      loadSavedFilters();
      postJSON("/archived-sessions/pending-moves", {}).then((q) => setPendingQueue(q && q.items || [])).catch(() => {
      });
      if (storageOpen) loadStorage();
      else storageDirty.current = true;
    }).catch((e) => setError(String(e && e.message || e)));
  };
  (0, import_react.useEffect)(() => {
    refresh();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);
  const refreshRef = (0, import_react.useRef)(null);
  refreshRef.current = refresh;
  (0, import_react.useEffect)(() => dsmOnWarmDone(() => {
    if (refreshRef.current) refreshRef.current();
  }), []);
  (0, import_react.useEffect)(() => dsmOnNotice((text, kind) => showToast(text, kind)), []);
  (0, import_react.useEffect)(() => {
    try {
      localStorage.setItem(PANEL_PREFS_KEY, JSON.stringify({ filter, workspaceFilter, sortBy, groupByLineage }));
    } catch (e) {
    }
  }, [filter, workspaceFilter, sortBy, groupByLineage]);
  (0, import_react.useEffect)(() => {
    setVisibleCount(DSM_PAGE_SIZE);
  }, [filter, query, workspaceFilter, tagFilter, sortBy]);
  (0, import_react.useEffect)(() => {
    if (!moreOpen) return;
    const onDown = (e) => {
      const el = e.target;
      if (el instanceof Element && el.closest(".dsm-navwrap")) return;
      setMoreOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setMoreOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [moreOpen]);
  const autoOpenedRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
  (0, import_react.useEffect)(() => {
    if (!settingsOpen) return;
    const key = settingsTab;
    if (autoOpenedRef.current.has(key)) return;
    autoOpenedRef.current.add(key);
    if (key === "appearance") setQaStyleOpen(true);
    if (key === "archive") {
      setAaOpen(true);
      loadWsArch();
      setWsArchOpen(true);
    }
    if (key === "storage") {
      loadStorage();
      setStorageOpen(true);
      setOpenTagMgr(true);
    }
    if (key === "host") {
      setMcpOpen(true);
      setMcpBusy(true);
      setMcpErr("");
      setMcpNote("");
      getJSON("/archived-sessions/mcp/rows").then((d) => setMcpRows(Array.isArray(d.rows) ? d.rows : [])).catch((e) => setMcpErr(String(e && e.message || e))).finally(() => setMcpBusy(false));
      setRouterOpen(true);
      setRouterBusy(true);
      setRouterErr("");
      setRouterNote("");
      setRouterEdit("");
      setRouterNew({ open: false, id: "", name: "", chain: "" });
      postJSON("/archived-sessions/router/snapshot", {}).then((d) => setRouterSnap(d)).catch((e) => setRouterErr(String(e && e.message || e))).finally(() => setRouterBusy(false));
      setSkillOpen(true);
      setSkillBusy(true);
      setSkillErr("");
      setSkillNote("");
      getJSON("/archived-sessions/skills/list").then((d) => {
        setSkillData(d);
        const w = (d.roots || []).filter((r) => r.scope !== "bundled");
        setSkillImportRoot((prev) => prev || w[0] && w[0].path || "");
      }).catch((e) => setSkillErr(String(e && e.message || e))).finally(() => setSkillBusy(false));
    }
  }, [settingsOpen, settingsTab]);
  (0, import_react.useEffect)(() => {
    loadAutoArchive();
  }, []);
  const toggleStar = async (it) => {
    const next = !it.starred;
    setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, starred: next } : x));
    try {
      await postJSON("/archived-sessions/star/set", { sessionId: it.sessionId, starred: next });
    } catch (e) {
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, starred: !next } : x));
      showToast("\u6536\u85CF\u5931\u8D25\uFF1A" + String(e && e.message || e));
    }
  };
  const toggleReview = async (it) => {
    const next = !it.review;
    setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, review: next } : x));
    try {
      await postJSON("/archived-sessions/meta/set", { sessionId: it.sessionId, patch: { review: next } });
    } catch (e) {
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, review: !next } : x));
      showToast("\u5F85\u56DE\u770B\u6807\u8BB0\u5931\u8D25\uFF1A" + String(e && e.message || e));
    }
  };
  const setPriority = async (it, raw) => {
    const prev = Number.isInteger(it.priority) ? it.priority : null;
    const priority = raw === "" ? null : Number(raw);
    if (priority === prev) return;
    setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, priority } : x));
    try {
      await postJSON("/archived-sessions/meta/set", { sessionId: it.sessionId, patch: { priority } });
    } catch (e) {
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, priority: prev } : x));
      showToast("\u4F18\u5148\u7EA7\u4FDD\u5B58\u5931\u8D25\uFF1A" + String(e && e.message || e));
    }
  };
  const saveNote = async (it, text) => {
    const prev = typeof it.note === "string" ? it.note : "";
    const note = String(text ?? "").slice(0, 2e3);
    setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, note } : x));
    try {
      await postJSON("/archived-sessions/meta/set", { sessionId: it.sessionId, patch: { note } });
      return true;
    } catch (e) {
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, note: prev } : x));
      showToast("\u5907\u6CE8\u4FDD\u5B58\u5931\u8D25\uFF1A" + String(e && e.message || e));
      return false;
    }
  };
  const doBatchMeta = async (patch, label) => {
    if (!selIds.length || busy) return;
    setBusy("__batch__");
    try {
      await postJSON("/archived-sessions/meta/set", { sessionIds: selIds, patch });
      setSessions((s) => s && s.map((x) => selIds.includes(String(x.sessionId)) ? { ...x, ...patch } : x));
      showToast(`\u5DF2\u4E3A ${selIds.length} \u4E2A\u4F1A\u8BDD${label}`);
    } catch (e) {
      showToast(`\u6279\u91CF${label}\u5931\u8D25\uFF1A` + String(e && e.message || e));
    } finally {
      setBusy(null);
    }
  };
  const exportMarkdown = async (it) => {
    if (mdBusy) return;
    setMdBusy(it.sessionId);
    try {
      const res = await fetch("/archived-sessions/export-md?sessionId=" + encodeURIComponent(it.sessionId));
      if (!res.ok) throw new Error("HTTP " + res.status);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "dsh-session-" + it.sessionId + ".md";
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      showToast("\u5DF2\u5BFC\u51FA Markdown");
    } catch (e) {
      showToast("\u5BFC\u51FA\u5931\u8D25\uFF1A" + String(e && e.message || e));
    } finally {
      setMdBusy(null);
    }
  };
  (0, import_react.useEffect)(() => {
    if (openDetails === null || zipChecked.current) return;
    zipChecked.current = true;
    fetch("/api/session.export?sessionId=probe&includeDescendants=false", { method: "HEAD" }).then((res) => setZipOk(res.status !== 501)).catch(() => setZipOk(true));
  }, [openDetails]);
  (0, import_react.useEffect)(() => {
    if (openMenu === null) return;
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setOpenMenu(null);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [openMenu]);
  (0, import_react.useEffect)(() => {
    if (!delTarget && !purgeTarget) return;
    const previous = document.activeElement;
    const onKey = (e) => {
      if (e.key === "Escape") {
        setDelTarget(null);
        setPurgeTarget(null);
      }
    };
    document.addEventListener("keydown", onKey);
    requestAnimationFrame(() => dialogRef.current && dialogRef.current.querySelector("button")?.focus());
    return () => {
      document.removeEventListener("keydown", onKey);
      if (previous && typeof previous.focus === "function") previous.focus();
    };
  }, [delTarget, purgeTarget]);
  const wsPath = (id) => {
    const w = workspaces.find((x) => x.workspaceId === id);
    return w ? w.path : "";
  };
  const actionCapability = (name, legacy) => {
    const source = capabilities && capabilities.actions;
    return source && (source[name] || legacy && source[legacy]) || { available: false, reason: "\u6B63\u5728\u68C0\u67E5\u5F53\u524D DSH \u7684\u517C\u5BB9\u80FD\u529B\u2026" };
  };
  const canPurge = actionCapability("physicalPurge", "purge");
  const canMove = actionCapability("relocateSession", "move");
  const canRestoreTrash = actionCapability("restoreIndexedSession", "restoreTrash");
  const isSubagentItem = (0, import_react.useCallback)((item) => {
    const li = item ? lineage[String(item.sessionId)] : null;
    return !!(li && li.origin === "subagent");
  }, [lineage]);
  const wsFoldKeys = wsArch.keys;
  const wsPeekKey = workspaceFilter !== "all" && !isWorkspaceSentinel(workspaceFilter) ? workspaceFilter : "";
  const visibleSessions = (0, import_react.useMemo)(
    () => visibleItemsAfterWorkspaceFold(sessions, wsFoldKeys, wsPeekKey),
    [sessions, wsFoldKeys, wsPeekKey]
  );
  const { archivedAll, activeAll, starredAll, reviewAll, emptyAll } = (0, import_react.useMemo)(() => ({
    archivedAll: visibleSessions ? visibleSessions.filter((x) => x.archived) : [],
    activeAll: visibleSessions ? visibleSessions.filter((x) => !x.archived) : [],
    starredAll: starredOf(visibleSessions),
    // v0.1 元数据层：待回看视图（与收藏同型，正交于活动/归档状态）。
    reviewAll: reviewOf(visibleSessions),
    // issue #6 之三：空白会话单分一类。空白判定来自宿主血缘快照（sizeBytes 阈值
    // 实测校准），与侧栏「空白」标记同源——两处永远不会各说各话。
    emptyAll: visibleSessions ? visibleSessions.filter((x) => {
      const li = lineage[String(x.sessionId)];
      return !!(li && li.empty);
    }) : []
  }), [visibleSessions, lineage]);
  const topOnly = (0, import_react.useCallback)((arr) => groupByLineage ? arr.filter((x) => !isSubagentItem(x)) : arr, [groupByLineage, isSubagentItem]);
  const archivedList = (0, import_react.useMemo)(() => topOnly(archivedAll), [topOnly, archivedAll]);
  const activeList = (0, import_react.useMemo)(() => topOnly(activeAll), [topOnly, activeAll]);
  const starredList = (0, import_react.useMemo)(() => topOnly(starredAll), [topOnly, starredAll]);
  const reviewList = (0, import_react.useMemo)(() => topOnly(reviewAll), [topOnly, reviewAll]);
  const emptyList = (0, import_react.useMemo)(() => topOnly(emptyAll), [topOnly, emptyAll]);
  const totalTopCount = (0, import_react.useMemo)(() => topOnly(visibleSessions || []).length, [topOnly, visibleSessions]);
  const list = (0, import_react.useMemo)(() => {
    if (filter === "trash") return [];
    const base = filter === "archived" ? archivedAll : filter === "active" ? activeAll : filter === "starred" ? starredAll : filter === "review" ? reviewAll : filter === "empty" ? emptyAll : visibleSessions || [];
    const tagPassed = applyTagFilter(base, tagsReady ? tagFilter : "");
    const needle = query.trim().toLocaleLowerCase();
    const filtered = tagPassed.filter((item) => {
      if (!matchWorkspaceFilter(item, workspaceFilter)) return false;
      if (!needle) return true;
      return [effectiveTitleOf(item, dsmAuthoritativeTitles), item.sessionId, item.workspaceTitle, item.workspacePath].some((value) => String(value || "").toLocaleLowerCase().includes(needle));
    });
    return [...filtered].sort((a, b) => {
      if (sortBy === "oldest") return Number(a.createdAt || 0) - Number(b.createdAt || 0);
      if (sortBy === "title") return effectiveTitleOf(a, dsmAuthoritativeTitles).localeCompare(effectiveTitleOf(b, dsmAuthoritativeTitles), "zh-CN");
      if (sortBy === "priority") return ascPriority(a, b);
      return Number(b.createdAt || 0) - Number(a.createdAt || 0);
    });
  }, [visibleSessions, archivedAll, activeAll, starredAll, reviewAll, emptyAll, filter, query, workspaceFilter, sortBy, tagFilter, tagsReady, dsmAuthoritativeTitles]);
  const selIds = Object.keys(selected).filter((k) => selected[k]);
  const showSessionList = filter !== "trash";
  const { topList, kidsOf, foldedCount, branchGroupsOf, branchFolded, branchGroupCount, orphanSubagents } = (0, import_react.useMemo)(() => {
    if (!groupByLineage) return { topList: list, kidsOf: /* @__PURE__ */ new Map(), foldedCount: 0, branchGroupsOf: /* @__PURE__ */ new Map(), branchFolded: 0, branchGroupCount: 0, orphanSubagents: [] };
    const kids = foldSubagents(list, lineage);
    const br = foldBranches(kids.topList, lineage);
    const { rows, orphans } = foldOrphanSubagents(br.topList, lineage);
    return { topList: rows, kidsOf: kids.kidsOf, foldedCount: kids.foldedCount, branchGroupsOf: br.branchGroupsOf, branchFolded: br.foldedCount, branchGroupCount: br.groupCount, orphanSubagents: orphans };
  }, [list, lineage, groupByLineage]);
  const matchIds = (0, import_react.useMemo)(() => {
    const needle = query.trim().toLocaleLowerCase();
    if (!needle) return null;
    return new Set((sessions || []).filter((item) => [effectiveTitleOf(item, dsmAuthoritativeTitles), item.sessionId, item.workspaceTitle, item.workspacePath].some((v) => String(v || "").toLocaleLowerCase().includes(needle))).map((i) => String(i.sessionId)));
  }, [sessions, query]);
  const kidsHit = (parentId) => !!(matchIds && (kidsOf.get(String(parentId)) || []).some((k) => matchIds.has(String(k.sessionId))));
  const branchHit = (rootId) => !!(matchIds && (branchGroupsOf.get(String(rootId)) || []).some((m) => matchIds.has(String(m.sessionId))));
  const orphanHit = !!(matchIds && orphanSubagents.some((k) => matchIds.has(String(k.sessionId))));
  const orphanOpen = openOrphans || orphanHit;
  const syntheticCount = groupByLineage ? topList.reduce((n, it) => n + (it && it.syntheticRoot ? 1 : 0), 0) : 0;
  const kidsBadge = (sessionId) => {
    if (!groupByLineage) return null;
    const kids = kidsOf.get(String(sessionId)) || [];
    if (!kids.length) return null;
    const open = !!openKids[sessionId] || kidsHit(sessionId);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "dsm-kids-toggle",
        "aria-expanded": open,
        title: (open ? "\u6536\u8D77" : "\u5C55\u5F00") + " " + kids.length + " \u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD",
        onClick: () => setOpenKids((s) => ({ ...s, [sessionId]: !s[sessionId] })),
        children: [
          open ? "\u25BE" : "\u25B8",
          " ",
          kids.length,
          " \u5B50\u4EE3\u7406"
        ]
      }
    );
  };
  const sessionsById = (0, import_react.useMemo)(() => new Map((sessions || []).map((x) => [String(x.sessionId), x])), [sessions]);
  const delCascadeCount = (0, import_react.useMemo)(() => {
    if (!delTarget) return 0;
    const childMap = /* @__PURE__ */ new Map();
    for (const [id, li] of Object.entries(lineage || {})) {
      if (!li || li.origin !== "subagent" || !li.parentSession) continue;
      const p = String(li.parentSession);
      if (!childMap.has(p)) childMap.set(p, []);
      childMap.get(p).push(String(id));
    }
    const seen = /* @__PURE__ */ new Set([String(delTarget.sessionId)]);
    const queue = [String(delTarget.sessionId)];
    let n = 0;
    while (queue.length) {
      const cur = queue.shift();
      for (const kid of childMap.get(cur) || []) {
        if (seen.has(kid)) continue;
        seen.add(kid);
        n++;
        queue.push(kid);
      }
    }
    return n;
  }, [delTarget, lineage]);
  const branchBadge = (sessionId) => {
    const li = lineage[String(sessionId)];
    if (!li || li.origin === "subagent" || !li.parentSession) return null;
    const parent = sessionsById.get(String(li.parentSession));
    const label = parent && parent.title ? `\u5206\u652F\u4E8E\uFF1A${parent.title}` : `\u5206\u652F\u4F1A\u8BDD\uFF08\u6765\u6E90\uFF1A${shortId(li.parentSession)}\uFF09`;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-branch-chip", title: label, children: "\u2442 \u5206\u652F" });
  };
  const emptyBadge = (sessionId) => {
    const li = lineage[String(sessionId)];
    if (!li || !li.empty) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-empty-chip", title: "\u65E0\u5185\u5BB9\u7684\u7A7A\u767D\u4F1A\u8BDD", children: "\u7A7A\u767D" });
  };
  const tagChips = (sessionId) => {
    if (!tagsReady) return null;
    const ids = Array.isArray(assignments[String(sessionId)]) ? assignments[String(sessionId)] : [];
    const names = [];
    for (const id of ids) {
      const n = tagMap.get(String(id));
      if (n) names.push(n);
    }
    if (!names.length) return null;
    const shown = names.slice(0, 3);
    const rest = names.slice(3);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      shown.map((n, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-tagchip", title: "\u6807\u7B7E\uFF1A" + n, children: n }, i)),
      rest.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-tagchip dsm-tagchip-more", title: "\u53E6\u6709\u6807\u7B7E\uFF1A" + rest.join("\u3001"), children: [
        "+",
        rest.length
      ] })
    ] });
  };
  const renderKids = (parentId, depth) => {
    const kids = kidsOf.get(String(parentId)) || [];
    if (!kids.length || !(openKids[parentId] || kidsHit(parentId))) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-kids", children: kids.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-kid-name", title: k.title || k.sessionId, children: k.title || "(\u65E0\u6807\u9898)" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-meta", children: [
          k.archived ? "\u5DF2\u5F52\u6863" : "\u6D3B\u52A8",
          fmtDate(k.createdAt) ? ` \xB7 ${fmtDate(k.createdAt)}` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-acts", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, title: "\u5207\u6362\u5230\u8FD9\u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF08\u8BBE\u7F6E\u9762\u677F\u6321\u7740\u4F1A\u8BDD\u533A\uFF0C\u5173\u6389\u5373\u53EF\u770B\u5230\uFF09", onClick: async () => {
            const name = k.title || String(k.sessionId).slice(0, 8) + "\u2026";
            const res = await dsmOpenSessionById(k.sessionId, parentId);
            const msg = openSubagentToast(res, name, "panel");
            showToast(msg.text, msg.kind);
          }, children: "\u6253\u5F00" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => act(k.archived ? "restore" : "archive", k), children: k.archived ? "\u6062\u590D" : "\u5F52\u6863" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: busy !== null, title: "\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D", onClick: () => setDelTarget(k), children: "\u5220\u9664" })
        ] })
      ] }),
      (depth || 0) < 4 && renderKids(k.sessionId, (depth || 0) + 1)
    ] }, k.sessionId)) });
  };
  const branchGroupBadge = (sessionId) => {
    if (!groupByLineage) return null;
    const members = branchGroupsOf.get(String(sessionId)) || [];
    if (!members.length) return null;
    const open = !!openBranches[sessionId] || branchHit(sessionId);
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
      "button",
      {
        type: "button",
        className: "dsm-kids-toggle",
        "aria-expanded": open,
        title: (open ? "\u6536\u8D77 " : "\u5C55\u5F00 ") + members.length + " \u4E2A\u5206\u652F\u4F1A\u8BDD",
        onClick: () => toggleBranch(sessionId),
        children: [
          open ? "\u25BE" : "\u25B8",
          " ",
          members.length,
          " \u5206\u652F"
        ]
      }
    );
  };
  const renderBranchGroup = (rootId) => {
    const members = branchGroupsOf.get(String(rootId)) || [];
    if (!members.length || !(openBranches[rootId] || branchHit(rootId))) return null;
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-kids", "aria-label": "\u5206\u652F\u4F1A\u8BDD", children: members.map((k) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-kid-name", title: k.title || k.sessionId, children: k.title || "(\u65E0\u6807\u9898)" }),
        branchBadge(k.sessionId),
        emptyBadge(k.sessionId),
        kidsBadge(k.sessionId),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-meta", children: [
          k.archived ? "\u5DF2\u5F52\u6863" : "\u6D3B\u52A8",
          fmtDate(k.createdAt) ? ` \xB7 ${fmtDate(k.createdAt)}` : ""
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-acts", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, title: "\u5207\u6362\u5230\u8FD9\u4E2A\u5206\u652F\u4F1A\u8BDD\uFF08\u8BBE\u7F6E\u9762\u677F\u6321\u7740\u4F1A\u8BDD\u533A\uFF0C\u5173\u6389\u5373\u53EF\u770B\u5230\uFF09", onClick: async () => {
            const name = k.title || String(k.sessionId).slice(0, 8) + "\u2026";
            const li = lineage[String(k.sessionId)];
            const res = await dsmOpenSessionById(k.sessionId, li && li.parentSession || rootId);
            const msg = openSubagentToast(res, name, "panel");
            showToast(msg.text, msg.kind);
          }, children: "\u6253\u5F00" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => act(k.archived ? "restore" : "archive", k), children: k.archived ? "\u6062\u590D" : "\u5F52\u6863" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: busy !== null, title: "\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D", onClick: () => setDelTarget(k), children: "\u5220\u9664" })
        ] })
      ] }),
      renderKids(k.sessionId, 1)
    ] }, k.sessionId)) });
  };
  const toggle = (id) => setSelected((s) => ({ ...s, [id]: !s[id] }));
  const clearSel = () => setSelected({});
  const selectAll = () => {
    const o = {};
    topList.forEach((x) => {
      if (x && x.sessionId != null && !x.syntheticRoot) o[x.sessionId] = true;
    });
    setSelected(o);
  };
  const act = (action, it) => {
    if (busy) return;
    setBusy(it.sessionId);
    postJSON("/archived-sessions/" + action, { sessionId: it.sessionId }).then(() => {
      setBusy(null);
      const n = it.title || it.sessionId;
      showToast(action === "archive" ? `\u5DF2\u5F52\u6863\u300C${n}\u300D` : `\u5DF2\u6062\u590D\u300C${n}\u300D`);
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, archived: action === "archive" } : x));
    }).catch((e) => {
      setBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const doDeleteConfirmed = () => {
    if (!delTarget || busy) return;
    setBusy(delTarget.sessionId);
    postJSON("/archived-sessions/delete", { sessionId: delTarget.sessionId, cascadeSubagents: cascadeSub }).then((r) => {
      setBusy(null);
      const n = delTarget.title || delTarget.sessionId;
      const cascaded = Number(r && r.cascaded || 0);
      showToast(`\u5DF2\u5220\u9664 ${n}${cascaded ? `\uFF08\u8FDE\u540C ${cascaded} \u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF09` : ""}\uFF08\u5DF2\u79FB\u5165\u56DE\u6536\u7AD9\uFF09`);
      const gone = /* @__PURE__ */ new Set([String(delTarget.sessionId), ...(r && r.cascadedIds || []).map(String)]);
      setDelTarget(null);
      setSessions((s) => s && s.filter((x) => !gone.has(String(x.sessionId))));
      loadTrash();
      dsmLoadTrashIds();
    }).catch((e) => {
      setBusy(null);
      setDelTarget(null);
      setError(String(e && e.message || e));
    });
  };
  const loadTrash = () => {
    postJSON("/archived-sessions/trash/list", {}).then((r) => {
      setTrash(r.items || []);
      setTrashSettings(r.settings || { retentionDays: 0 });
    }).catch(() => {
    });
  };
  const updateRetention = (days) => {
    setTrashBusy("__settings");
    postJSON("/archived-sessions/trash/settings", { retentionDays: Number(days) }).then((r) => {
      setTrashBusy(null);
      setTrashSettings(r.settings);
      showToast("\u5DF2\u66F4\u65B0\u81EA\u52A8\u6E05\u7406\u7B56\u7565");
    }).catch((e) => {
      setTrashBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const verifyTrash = () => {
    setTrashBusy("__verify");
    postJSON("/archived-sessions/trash/verify", {}).then((r) => {
      setTrashBusy(null);
      setTrashCheck(r);
      if (r.missing) showToast(`\u53D1\u73B0 ${r.missing} \u6761\u65E5\u5FD7\u7F3A\u5931`);
      else if (r.unverified) showToast(`${r.unverified} \u6761\u65E5\u5FD7\u4F4D\u7F6E\u7531\u5F53\u524D Runtime \u7BA1\u7406\uFF0C\u65E0\u6CD5\u76F4\u63A5\u6838\u9A8C`);
      else showToast("\u56DE\u6536\u7AD9\u6821\u9A8C\u901A\u8FC7");
    }).catch((e) => {
      setTrashBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const loadStorage = () => {
    setStorageBusy(true);
    setStorageError(null);
    postJSON("/archived-sessions/storage", { topN: 10 }).then((r) => {
      setStorageBusy(false);
      setStorage(r);
      storageDirty.current = false;
    }).catch((e) => {
      setStorageBusy(false);
      setStorageError(String(e && e.message || e));
    });
  };
  const applyAa = (r) => setAa({ settings: r.settings || { inactiveDays: 0, skipStarred: true }, lastRunAt: r.lastRunAt ?? null, lastArchivedCount: r.lastArchivedCount || 0 });
  const loadAutoArchive = () => {
    postJSON("/archived-sessions/auto-archive/settings", {}).then(applyAa).catch(() => {
    });
  };
  const updateAutoArchive = (patch) => {
    if (aaBusy) return;
    setAaBusy(true);
    postJSON("/archived-sessions/auto-archive/settings", patch).then((r) => {
      setAaBusy(false);
      applyAa(r);
      showToast("\u5DF2\u66F4\u65B0\u81EA\u52A8\u5F52\u6863\u7B56\u7565");
    }).catch((e) => {
      setAaBusy(false);
      setError(String(e && e.message || e));
    });
  };
  const runAutoArchive = () => {
    if (aaBusy) return;
    setAaBusy(true);
    postJSON("/archived-sessions/auto-archive/run", {}).then((r) => {
      setAaBusy(false);
      applyAa(r);
      const n = r.archived || 0;
      if (r.skipped === "disabled") showToast("\u81EA\u52A8\u5F52\u6863\u672A\u542F\u7528");
      else {
        showToast(`\u5DF2\u81EA\u52A8\u5F52\u6863 ${n} \u4E2A\u4F1A\u8BDD`);
        if (n > 0) refresh();
      }
    }).catch((e) => {
      setAaBusy(false);
      setError(String(e && e.message || e));
    });
  };
  const applyWsArch = (r) => {
    const items = Array.isArray(r && r.items) ? r.items : [];
    const keys = Array.isArray(r && r.keys) ? r.keys.map((k) => String(k)) : items.map((x) => String(x && x.key || ""));
    setWsArch({ items, keys: keys.filter(Boolean) });
    dsmArchivedWsKeys = new Set(keys.filter(Boolean));
    if (dsmRepaintDots) dsmRepaintDots();
  };
  const loadWsArch = () => {
    postJSON("/archived-sessions/workspace-archives", {}).then(applyWsArch).catch(() => {
    });
  };
  const runWsArch = (action, path, doneMsg) => {
    if (wsArchBusy) return;
    setWsArchBusy(true);
    postJSON("/archived-sessions/workspace-archives", action === "archive" ? { action, path } : { action }).then((r) => {
      setWsArchBusy(false);
      applyWsArch(r);
      showToast(r && r.changed ? doneMsg : "\u6CA1\u6709\u53D8\u5316");
      refresh();
    }).catch((e) => {
      setWsArchBusy(false);
      setError(String(e && e.message || e));
    });
  };
  const applyRouter = (target, op, doneMsg) => {
    if (routerBusy) return;
    setRouterBusy(true);
    setRouterErr("");
    postJSON("/archived-sessions/router/apply", { target, op }).then((r) => {
      setRouterBusy(false);
      if (r && r.snapshot) setRouterSnap(r.snapshot);
      setRouterNote(r && r.changed ? doneMsg : "\u6CA1\u6709\u53D8\u5316");
    }).catch((e) => {
      setRouterBusy(false);
      setRouterErr(String(e && e.message || e));
    });
  };
  const splitChain = (text) => String(text || "").split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  const openRouterEdit = (route) => {
    setRouterEdit(route.id);
    setRouterDraft({
      id: route.id,
      name: route.name || "",
      chain: route.chain.map((c) => c.reasoningEffort ? `${c.provider}/${c.model}@${c.reasoningEffort}` : `${c.provider}/${c.model}`).join("\n")
    });
  };
  const restoreTrash = (sid) => {
    if (trashBusy) return;
    setTrashBusy(sid);
    postJSON("/archived-sessions/trash/restore", { sessionId: sid }).then((r) => {
      setTrashBusy(null);
      const cascaded = Number(r && r.cascaded || 0);
      const base = r && r.workspaceGone ? "\u5DF2\u6062\u590D\u4F1A\u8BDD\uFF08\u539F\u5DE5\u4F5C\u533A\u5DF2\u5220\u9664\uFF0C\u4F1A\u8BDD\u6682\u5F52\u300C\u672A\u5206\u7EC4\u300D\uFF09" : "\u5DF2\u6062\u590D\u4F1A\u8BDD";
      showToast(base + (cascaded ? `\uFF0C\u8FDE\u540C ${cascaded} \u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD` : ""));
      loadTrash();
      refresh();
    }).catch((e) => {
      setTrashBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const purgeTrash = (sid) => {
    if (trashBusy) return;
    setTrashBusy(sid);
    postJSON("/archived-sessions/trash/purge", { sessionId: sid }).then(() => {
      setTrashBusy(null);
      showToast("\u5DF2\u5F7B\u5E95\u5220\u9664");
      dsmMarkPurged([sid]);
      dsmLoadTrashIds();
      loadTrash();
    }).catch((e) => {
      setTrashBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const purgeAllTrash = () => {
    if (trashBusy || !trash.length) return;
    setTrashBusy("__all");
    const all = trash.map((t) => t.sessionId);
    postJSON("/archived-sessions/trash/purge-many", { sessionIds: all }).then((result) => {
      setTrashBusy(null);
      const rows = result.results || [];
      const succeeded = rows.filter((item) => item.ok).map((item) => item.sessionId);
      const failed = rows.filter((item) => !item.ok);
      if (succeeded.length) dsmMarkPurged(succeeded);
      dsmLoadTrashIds();
      loadTrash();
      if (failed.length) {
        const first = failed[0];
        setError(`\u6E05\u7406\u5B8C\u6210 ${succeeded.length} \u6761\uFF0C\u5931\u8D25 ${failed.length} \u6761\uFF1A${first.error || first.sessionId}`);
      } else showToast("\u5DF2\u6E05\u7A7A\u56DE\u6536\u7AD9");
    }).catch((e) => {
      setTrashBusy(null);
      setError(String(e && e.message || e));
    });
  };
  const doMove = (it) => {
    if (!canMove.available) {
      setError(canMove.reason || "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u8DE8\u5DE5\u4F5C\u533A\u79FB\u52A8");
      return;
    }
    const targetPath = moveMode === "new" ? newPath.trim() : wsPath(targetWs);
    if (!targetPath) {
      setError("\u8BF7\u9009\u62E9\u5DF2\u6709\u5DE5\u4F5C\u533A\u6216\u8F93\u5165\u65B0\u7684\u76EE\u6807\u76EE\u5F55\u8DEF\u5F84");
      return;
    }
    setBusy(it.sessionId);
    setError(null);
    postActiveAware("/archived-sessions/move", { sessionId: it.sessionId, targetPath }).then((r) => {
      setBusy(null);
      setOpenMove(null);
      setMoveMode("existing");
      setNewPath("");
      if (r && r.queued) {
        showToast(r.notes && r.notes.length ? r.notes.join(" ") : "\u4F1A\u8BDD\u6B63\u88AB DSH \u6253\u5F00\uFF0C\u5DF2\u6392\u961F\u5F85\u79FB\u52A8\u3002", "err");
        setRetry(null);
        refresh();
        return;
      }
      showToast(`\u5DF2\u628A\u300C${it.title || it.sessionId}\u300D\u79FB\u5230 ${r.workspaceTitle || targetPath}`);
      if (Array.isArray(r.notes) && r.notes.length > 0) showToast(r.notes.join(" "), "err");
      setSessions((s) => s && s.map((x) => x.sessionId === it.sessionId ? { ...x, workspacePath: r.workspacePath || targetPath, workspaceTitle: r.workspaceTitle || targetPath } : x));
      setRetry(null);
    }).catch((e) => {
      setBusy(null);
      setError(String(e && e.message || e));
      setRetry(e && e.code === BUSY_CODE ? { run: () => doMove(it) } : null);
    });
  };
  const doBatch = (action) => {
    if (!selIds.length || busy) return;
    if (action === "delete-many") {
      if (!confirmBatch) {
        setConfirmBatch(true);
        return;
      }
      setConfirmBatch(false);
    }
    setBusy("__batch__");
    postJSON("/archived-sessions/" + action, { sessionIds: selIds }).then((r) => {
      setBusy(null);
      const n = r && (r.archived || r.restored || r.deleted) || selIds.length;
      const cascaded = Number(r && r.cascaded || 0);
      showToast(`\u5DF2\u5904\u7406 ${n} \u4E2A\u4F1A\u8BDD${cascaded ? `\uFF08\u8FDE\u540C ${cascaded} \u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF09` : ""}`);
      refresh();
    }).catch((e) => {
      setBusy(null);
      setConfirmBatch(false);
      setError(String(e && e.message || e));
    });
  };
  const doBatchMove = (retryIds) => {
    const ids = Array.isArray(retryIds) && retryIds.length ? retryIds : selIds;
    if (!ids.length || busy) return;
    if (!canMove.available) {
      setError(canMove.reason || "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u8DE8\u5DE5\u4F5C\u533A\u79FB\u52A8");
      return;
    }
    const targetPath = moveMode === "new" ? newPath.trim() : wsPath(targetWs);
    if (!targetPath) {
      setError("\u8BF7\u9009\u62E9\u5DF2\u6709\u5DE5\u4F5C\u533A\u6216\u8F93\u5165\u65B0\u7684\u76EE\u6807\u76EE\u5F55\u8DEF\u5F84");
      return;
    }
    setBusy("__batch__");
    setError(null);
    setRetry(null);
    postActiveAware("/archived-sessions/move-many", { sessionIds: ids, targetPath }).then((r) => {
      setBusy(null);
      setBatchMoveOpen(false);
      setMoveMode("existing");
      setNewPath("");
      const moved = r && r.moved || 0;
      const failed = r && Array.isArray(r.failed) ? r.failed : [];
      const queued = r && Array.isArray(r.queued) ? r.queued : [];
      if (queued.length) {
        showToast(`${queued.length} \u4E2A\u4F1A\u8BDD\u5DF2\u6392\u961F\uFF08\u6B63\u88AB DSH \u6253\u5F00\uFF09\uFF0C\u91CD\u542F DSH \u540E\u81EA\u52A8\u5B8C\u6210\uFF1B\u8BF7\u5148\u522B\u6253\u5F00\u5B83\u4EEC\u3002`, "err");
      }
      if (failed.length) {
        const firstReason = failed[0] && failed[0].error ? `\uFF0C\u9996\u4E2A\u539F\u56E0\uFF1A${failed[0].error.split("\n")[0]}` : "";
        setError(`\u5DF2\u79FB\u52A8 ${moved} \u4E2A\u4F1A\u8BDD\uFF0C${failed.length} \u4E2A\u5931\u8D25\uFF08${failed.map((f) => shortId(f.sessionId)).join("\u3001")}\uFF09${firstReason}`);
        const busyIds = failed.filter((f) => f.code === BUSY_CODE).map((f) => f.sessionId);
        setRetry(busyIds.length ? { run: () => doBatchMove(busyIds) } : null);
      } else if (moved > 0) {
        showToast(`\u5DF2\u628A ${moved} \u4E2A\u4F1A\u8BDD\u79FB\u5230 ${targetPath}`);
        setRetry(null);
      } else {
        setRetry(null);
      }
      clearSel();
      refresh();
    }).catch((e) => {
      setBusy(null);
      setError(String(e && e.message || e));
      setRetry(e && e.code === BUSY_CODE ? { run: () => doBatchMove(ids) } : null);
    });
  };
  const openMoveFor = (it) => {
    if (!canMove.available) {
      setError(canMove.reason || "\u5F53\u524D\u73AF\u5883\u4E0D\u652F\u6301\u8DE8\u5DE5\u4F5C\u533A\u79FB\u52A8");
      return;
    }
    if (openMove === it.sessionId) {
      setOpenMove(null);
      return;
    }
    setOpenTags(null);
    setTargetWs(workspaces.length ? targetWs || workspaces[0].workspaceId : "");
    setMoveMode("existing");
    setNewPath("");
    setOpenMove(it.sessionId);
  };
  const pickDirectory = async () => {
    if (!workspacesSvc || picking) return;
    setPicking(true);
    try {
      const p = await workspacesSvc.pickDirectory();
      if (p) {
        setNewPath(p);
        setMoveMode("new");
      }
    } catch (e) {
      setError(String(e && e.message || e));
    } finally {
      setPicking(false);
    }
  };
  const toggleDetails = (it) => {
    if (openDetails === it.sessionId) {
      setOpenDetails(null);
      return;
    }
    if (details[it.sessionId]) {
      setOpenDetails(it.sessionId);
      const at = detailsAt.current[it.sessionId] || 0;
      if (Date.now() - at > 3e4) {
        postJSON("/archived-sessions/details", { sessionId: it.sessionId }).then((d) => {
          detailsAt.current[it.sessionId] = Date.now();
          setDetails((m) => ({ ...m, [it.sessionId]: d }));
        }).catch(() => {
        });
      }
      return;
    }
    setDetailsLoading(it.sessionId);
    postJSON("/archived-sessions/details", { sessionId: it.sessionId }).then((d) => {
      detailsAt.current[it.sessionId] = Date.now();
      setDetails((m) => ({ ...m, [it.sessionId]: d }));
      setDetailsLoading(null);
      setOpenDetails(it.sessionId);
    }).catch((e) => {
      setDetailsLoading(null);
      setError(String(e && e.message || e));
    });
  };
  const workspaceTag = (it) => {
    if (it.hasWorkspace && it.workspaceGone) {
      return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "archv-wtag archv-wgone", title: (it.workspacePath || "") + "\uFF08\u539F\u5DE5\u4F5C\u533A\u5DF2\u5220\u9664\uFF09", children: [
        "\u5DE5\u4F5C\u533A\u5DF2\u5220 \xB7 ",
        pathName(it.workspacePath) || "?"
      ] });
    }
    const wName = it.workspaceTitle || pathName(it.workspacePath);
    if (wName) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-wtag", title: it.workspacePath || "", children: wName });
    return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-wtag", children: "\u672A\u5206\u7EC4" });
  };
  const openTagsFor = (it) => {
    if (!tagsReady) {
      showToast(tagsState === "failed" ? "\u6807\u7B7E\u6570\u636E\u672A\u80FD\u52A0\u8F7D\uFF0C\u6682\u65F6\u65E0\u6CD5\u7F16\u8F91\u6807\u7B7E\uFF1B\u91CD\u65B0\u6253\u5F00\u8BBE\u7F6E\u9762\u677F\u53EF\u91CD\u8BD5" : "\u6807\u7B7E\u6570\u636E\u8FD8\u5728\u52A0\u8F7D\u4E2D\uFF0C\u7A0D\u5019\u518D\u8BD5", "err");
      return;
    }
    if (openTags === it.sessionId) {
      setOpenTags(null);
      return;
    }
    setOpenMove(null);
    setCardTagName("");
    setOpenTags(it.sessionId);
  };
  const runMenu = (id, it) => {
    setOpenMenu(null);
    if (id === "restore") act("restore", it);
    else if (id === "archive") act("archive", it);
    else if (id === "delete") setDelTarget(it);
    else if (id === "move") openMoveFor(it);
    else if (id === "tags") openTagsFor(it);
    else if (id === "details") toggleDetails(it);
  };
  const rowMenu = (it) => {
    const items = it.archived ? [
      ["restore", "\u6062\u590D"],
      ["move", openMove === it.sessionId ? "\u6536\u8D77\u79FB\u52A8" : "\u79FB\u52A8"],
      ["tags", "\u6807\u7B7E"],
      ["details", openDetails === it.sessionId ? "\u6536\u8D77\u8BE6\u60C5" : "\u8BE6\u60C5"],
      ["delete", "\u5220\u9664"]
    ] : [["archive", "\u5F52\u6863"], ["move", "\u79FB\u52A8"], ["tags", openTags === it.sessionId ? "\u6536\u8D77\u6807\u7B7E" : "\u6807\u7B7E"], ["details", "\u8BE6\u60C5"], ["delete", "\u5220\u9664"]];
    return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: openMenu === it.sessionId ? menuRef : null, className: "more-wrap", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "more-btn",
          "aria-label": "\u66F4\u591A\u64CD\u4F5C",
          "aria-haspopup": "true",
          "aria-expanded": openMenu === it.sessionId,
          onClick: (e) => {
            e.stopPropagation();
            setOpenMenu(openMenu === it.sessionId ? null : it.sessionId);
          },
          children: "\u22EF"
        }
      ),
      openMenu === it.sessionId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "more-menu", role: "menu", children: items.map(([id, label]) => {
        const blocked = id === "move" && !canMove.available || id === "tags" && !tagsReady;
        const blockedTitle = id === "move" ? canMove.reason : id === "tags" ? tagsBlockedTitle : void 0;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
          "button",
          {
            type: "button",
            role: "menuitem",
            className: "more-item" + (id === "delete" ? " more-item-danger" : ""),
            disabled: blocked,
            title: blocked ? blockedTitle : void 0,
            onClick: () => runMenu(id, it),
            children: label
          },
          id
        );
      }) })
    ] });
  };
  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv", role: "region", "aria-label": "\u4F1A\u8BDD\u7BA1\u7406", children: [
    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("style", { children: CSS }),
    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-head", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h2", { className: "archv-title", children: "\u4F1A\u8BDD\u7BA1\u7406" }),
      capabilities && capabilities.buildStamp ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
        "span",
        {
          className: "archv-stamp",
          role: "button",
          "aria-label": "\u590D\u5236\u5B8C\u6574\u7248\u672C\u53F7",
          title: capabilities.buildStamp,
          onClick: copyBuildStamp,
          children: [
            "v",
            String(capabilities.buildStamp).split("+")[0]
          ]
        }
      ) : null,
      sessions !== null && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-count", title: groupByLineage ? "\u5B50\u4EE3\u7406\u4F1A\u8BDD\u6298\u53E0\u5728\u7236\u4F1A\u8BDD\u4E0B\uFF0C\u4E0D\u8BA1\u5165\u6B64\u6570" : void 0, "aria-label": `${totalTopCount} \u4E2A\u4F1A\u8BDD`, children: totalTopCount })
    ] }),
    error && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-err", role: "alert", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: error }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
        "button",
        {
          type: "button",
          className: "archv-errretry",
          title: retry ? "\u628A\u521A\u624D\u5931\u8D25\u7684\u64CD\u4F5C\u539F\u6837\u518D\u505A\u4E00\u6B21\uFF08\u4F8B\u5982\u5148\u5207\u8D70\u88AB\u5360\u7528\u7684\u4F1A\u8BDD\u540E\u91CD\u8BD5\uFF09" : "\u91CD\u65B0\u52A0\u8F7D\u4F1A\u8BDD\u5217\u8868",
          onClick: () => {
            const run = retry && retry.run;
            setRetry(null);
            if (run) run();
            else refresh();
          },
          children: "\u91CD\u8BD5"
        }
      )
    ] }),
    sessions === null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-skel", "aria-label": "\u52A0\u8F7D\u4E2D", children: [0, 1, 2].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-skel-card" }, i)) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
      (() => {
        const navTabs = [
          { id: "all", label: "\u5168\u90E8", count: totalTopCount },
          { id: "active", label: "\u6D3B\u52A8", count: activeList.length },
          { id: "archived", label: "\u5DF2\u5F52\u6863", count: archivedList.length },
          { id: "starred", label: "\u5DF2\u6536\u85CF", count: starredAll.length },
          { id: "__settings", label: "\u8BBE\u7F6E", count: null },
          { id: "__more", label: "\u66F4\u591A", count: null }
        ];
        const MORE_VIEWS = [
          { id: "review", label: "\u5F85\u56DE\u770B", count: reviewList.length },
          { id: "empty", label: "\u7A7A\u767D", count: emptyList.length },
          { id: "trash", label: "\u56DE\u6536\u7AD9", count: trash.length }
        ];
        const isOn = (id) => id === "__settings" ? settingsOpen : id === "__more" ? moreOpen : !settingsOpen && !moreOpen && filter === id;
        return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-navwrap", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-nav", role: "tablist", "aria-label": "\u4F1A\u8BDD\u4E0E\u8BBE\u7F6E", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DsmNavGlider, { active: settingsOpen ? "__settings" : filter === "starred" || filter === "review" || filter === "empty" || filter === "trash" ? "__more" : filter }),
            navTabs.map((tab) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                type: "button",
                role: "tab",
                "aria-selected": isOn(tab.id),
                "data-dsm-nav": tab.id,
                className: "dsm-navtab" + (isOn(tab.id) ? " dsm-navtab-on" : ""),
                onClick: () => {
                  if (tab.id === "__settings") {
                    setSettingsOpen(!settingsOpen);
                    return;
                  }
                  if (settingsOpen) setSettingsOpen(false);
                  if (tab.id === "__more") {
                    setMoreOpen(!moreOpen);
                    return;
                  }
                  setFilter(tab.id);
                  clearSel();
                  setConfirmBatch(false);
                },
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-navtab-label", children: tab.label }),
                  tab.count == null ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-navtab-num", children: tab.count }),
                  tab.id === "__more" ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-navtab-num", children: moreOpen ? "\u25B4" : "\u25BE" }) : null
                ]
              },
              tab.id
            ))
          ] }),
          moreOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-more", role: "menu", "aria-label": "\u66F4\u591A\u89C6\u56FE", children: MORE_VIEWS.map((v) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
            "button",
            {
              type: "button",
              role: "menuitemradio",
              "aria-checked": !settingsOpen && filter === v.id,
              className: "dsm-more-item" + (!settingsOpen && filter === v.id ? " dsm-more-on" : ""),
              onClick: () => {
                setMoreOpen(false);
                if (settingsOpen) setSettingsOpen(false);
                setFilter(v.id);
                clearSel();
                setConfirmBatch(false);
              },
              children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: v.label }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-more-num", children: v.count })
              ]
            },
            v.id
          )) })
        ] });
      })(),
      settingsOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsm-settings-page", "aria-label": "\u63D2\u4EF6\u8BBE\u7F6E", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-nav dsm-subnav", role: "tablist", "aria-label": "\u8BBE\u7F6E\u5206\u533A", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DsmNavGlider, { active: settingsTab, rootSel: ".dsm-subnav", attr: "data-dsm-sub", cls: "dsm-navglider" }),
          DSM_SETTINGS_TABS.map((g) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              role: "tab",
              "aria-selected": settingsTab === g.id,
              "data-dsm-sub": g.id,
              className: "dsm-navtab" + (settingsTab === g.id ? " dsm-navtab-on" : ""),
              onClick: () => setSettingsTab(g.id),
              children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-navtab-label", children: g.label })
            },
            g.id
          ))
        ] }),
        settingsTab === "appearance" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(import_jsx_runtime.Fragment, { children: settingsOpen && qaStyleOpen && (() => {
          void qaStyleTick;
          const qaPrefs = readQaStyle();
          const setPref = (patch) => {
            writeQaStyle(patch);
            setQaStyleTick((n) => n + 1);
          };
          const following = qaPrefs.preset === FOLLOW_PRESET;
          const capsuleSnap = following ? readCapsuleSnapshot() : null;
          const capsuleInfo = following ? capsuleFollowInfo(capsuleSnap) : null;
          const presetVars = following ? { label: "\u8DDF\u968F\u6B4C\u8BCD\u80F6\u56CA", vars: qaVarsFromCapsule(capsuleSnap, { radius: qaPrefs.radius, blur: qaPrefs.blur, opacity: qaPrefs.opacity, width: qaPrefs.width }) } : QA_STYLE_PRESETS[qaPrefs.preset] || QA_STYLE_PRESETS["dark-glass"];
          const presetNum = (name, fallback) => {
            const m = /(-?[\d.]+)(px)?$/.exec(String(presetVars.vars[name] || ""));
            return m ? Number(m[1]) : fallback;
          };
          const presetAlpha = () => {
            const m = /([\d.]+)\)$/.exec(String(presetVars.vars["--dsmqa-bg"] || ""));
            return m ? Number(m[1]) : 0.86;
          };
          const curRadius = qaPrefs.radius != null ? qaPrefs.radius : presetNum("--dsmqa-radius", 14);
          const curBlur = qaPrefs.blur != null ? qaPrefs.blur : presetNum("--dsmqa-blur", 14);
          const curOpacity = qaPrefs.opacity != null ? qaPrefs.opacity : presetAlpha();
          const curWidth = qaPrefs.width != null ? qaPrefs.width : presetNum("--dsmqa-width", 760);
          const widthFull = following && qaPrefs.width == null;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u9762\u677F\u5916\u89C2", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u5FEB\u6377\u9762\u677F\u5916\u89C2" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setQaStyleOpen(false), children: "\xD7" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-qa-preset", children: "\u4E3B\u9898\u9884\u8BBE" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-qa-preset", value: qaPrefs.preset, onChange: (e) => setPref({ preset: e.target.value }), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: FOLLOW_PRESET, children: "\u8DDF\u968F\u6B4C\u8BCD\u80F6\u56CA\uFF08netease-lyrics\uFF09" }),
                Object.entries(QA_STYLE_PRESETS).map(([key, p]) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: key, children: p.label }, key))
              ] })
            ] }),
            following ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: capsuleSnap ? `\u5F53\u524D\u80F6\u56CA\uFF1A${capsuleInfo.label}${capsuleInfo.ready ? "" : "\uFF08\u672C\u63D2\u4EF6\u6682\u6309 " + capsuleInfo.fallback + " \u8FD1\u4F3C\uFF0C\u6B63\u5F0F\u79FB\u690D\u5F85\u540E\u7EED\uFF09"}` : "\u6CA1\u8BFB\u5230\u6B4C\u8BCD\u63D2\u4EF6\u7684\u80F6\u56CA\u8BBE\u7F6E\uFF1A\u8981\u4E48\u6CA1\u88C5 netease-lyrics\uFF0C\u8981\u4E48\u5B83\u8FD8\u6CA1\u5199\u8FC7\u504F\u597D\u3002\u6B64\u65F6\u6309 shadcn \u6697\u8272\u73BB\u7483\uFF08\u9ED8\u8BA4\u80F6\u56CA\uFF09\u8D70\u3002" }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-radius", children: [
                "\u5706\u89D2\uFF08",
                curRadius,
                "px\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dsm-qa-radius", type: "range", min: 0, max: 24, step: 1, value: curRadius, onChange: (e) => setPref({ radius: Number(e.target.value) }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-blur", children: [
                "\u80CC\u666F\u6A21\u7CCA\uFF08",
                curBlur,
                "px\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dsm-qa-blur", type: "range", min: 0, max: 28, step: 1, value: curBlur, onChange: (e) => setPref({ blur: Number(e.target.value) }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-opacity", children: [
                "\u4E0D\u900F\u660E\u5EA6\uFF08",
                Math.round(curOpacity * 100),
                "%\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dsm-qa-opacity", type: "range", min: 0.3, max: 1, step: 0.02, value: curOpacity, onChange: (e) => setPref({ opacity: Number(e.target.value) }) })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-width", children: [
                "\u9762\u677F\u5BBD\u5EA6\uFF08",
                widthFull ? "\u94FA\u6EE1\u6574\u533A" : curWidth + "px",
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dsm-qa-width", type: "range", min: 480, max: 1200, step: 20, value: curWidth, onChange: (e) => setPref({ width: Number(e.target.value) }) }),
              widthFull ? null : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", style: { marginTop: 8 }, onClick: () => setPref({ width: null }), children: "\u6539\u56DE\u94FA\u6EE1\u6574\u533A" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-qa-ctl", children: "\u63A7\u4EF6\u914D\u8272\uFF08\u4E0B\u62C9 / \u8F93\u5165\u6846\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-qa-ctl", value: qaPrefs.controlScheme || "auto", onChange: (e) => setPref({ controlScheme: e.target.value }), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "auto", children: "\u8DDF\u968F\u5BBF\u4E3B\u4E3B\u9898\uFF08\u81EA\u52A8\u914D\u5BF9\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "light", children: "\u56FA\u5B9A\u4EAE\u8272\uFF08\u767D\u5E95\u6DF1\u5B57\uFF09" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "dark", children: "\u56FA\u5B9A\u6697\u8272\uFF08\u6DF1\u5E95\u6D45\u5B57\uFF09" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u5217\u8868\u9879\u770B\u4E0D\u6E05\u65F6\uFF0C\u5148\u8BD5\u300C\u8DDF\u968F\u5BBF\u4E3B\u4E3B\u9898\u300D\uFF1B\u4ECD\u4E0D\u5BF9\u5C31\u56FA\u5B9A\u6210\u4E0E\u5F53\u524D\u4E3B\u9898\u76F8\u53CD\u7684\u90A3\u4E2A\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-fontsize", children: [
                "\u6587\u5B57\u5927\u5C0F\uFF08",
                qaPrefs.fontSize != null ? qaPrefs.fontSize + "px" : "\u8DDF\u968F\u5BBF\u4E3B",
                "\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  id: "dsm-qa-fontsize",
                  type: "range",
                  min: 12,
                  max: 16,
                  step: 1,
                  value: qaPrefs.fontSize != null ? qaPrefs.fontSize : 13,
                  onChange: (e) => setPref({ fontSize: Number(e.target.value) })
                }
              ),
              qaPrefs.fontSize != null ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", style: { marginTop: 8 }, onClick: () => setPref({ fontSize: null }), children: "\u6062\u590D\u8DDF\u968F\u5BBF\u4E3B\u5B57\u53F7" }) : null
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-qa-fontfamily", children: "\u5B57\u4F53\uFF08font-family\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  id: "dsm-qa-fontfamily",
                  type: "text",
                  placeholder: "\u4F8B\u5982\uFF1AOzCaramel\u3001\u601D\u6E90\u9ED1\u4F53\u3001system-ui",
                  value: qaPrefs.fontFamily || "",
                  onChange: (e) => setPref({ fontFamily: e.target.value })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u586B\u672C\u673A\u5DF2\u88C5\u5B57\u4F53\u7684\u540D\u79F0\uFF1B\u7559\u7A7A\u5219\u8DDF\u968F\u5BBF\u4E3B\u3002\u586B\u9519\u4F1A\u81EA\u52A8\u56DE\u843D\u5230\u9ED8\u8BA4\u5B57\u4F53\uFF0C\u4E0D\u4F1A\u767D\u5C4F\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-field-label", htmlFor: "dsm-qa-pagelimit", children: [
                "\u9ED8\u8BA4\u663E\u793A\u4F1A\u8BDD\u6570\uFF08",
                loadPageLimit(),
                " \u6761\uFF09"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  id: "dsm-qa-pagelimit",
                  type: "range",
                  min: 20,
                  max: 200,
                  step: 10,
                  value: loadPageLimit(),
                  onChange: (e) => setPref({ pageLimit: Number(e.target.value) })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u4F5C\u4E3A\u9996\u5C4F\u4E0A\u9650\u4E0E\u300C\u518D\u663E\u793A\u300D\u6B65\u957F\uFF1B\u66F4\u5C11\u7684\u6761\u6570\u5207\u6362\u66F4\u5FEB\u3002" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-foot", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => setPref({ preset: "dark-glass", radius: null, blur: null, opacity: null, width: null }), children: "\u6062\u590D\u9ED8\u8BA4" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-note", children: "\u6539\u52A8\u5373\u65F6\u751F\u6548\u5E76\u4FDD\u5B58\uFF1B\u7EC6\u53C2\u6570\u5728\u9884\u8BBE\u4E4B\u4E0A\u53E0\u52A0\uFF0C\u5207\u6362\u9884\u8BBE\u4F1A\u4FDD\u7559\u5B83\u4EEC\uFF08\u300C\u6062\u590D\u9ED8\u8BA4\u300D\u5168\u90E8\u6E05\u7A7A\uFF09\u3002" })
            ] })
          ] });
        })() }),
        settingsTab === "archive" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          settingsOpen && aaOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u81EA\u52A8\u5F52\u6863\u8BBE\u7F6E", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u81EA\u52A8\u5F52\u6863" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setAaOpen(false), children: "\xD7" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-aa-days", children: "\u5C06\u591A\u4E45\u672A\u6D3B\u8DC3\u7684\u4F1A\u8BDD\u81EA\u52A8\u5F52\u6863" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-aa-days", value: aa.settings.inactiveDays, disabled: aaBusy, onChange: (e) => updateAutoArchive({ inactiveDays: Number(e.target.value) }), children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "0", children: "\u4E0D\u81EA\u52A8\u5F52\u6863" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "30", children: "30 \u5929\u672A\u6D3B\u8DC3" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "60", children: "60 \u5929\u672A\u6D3B\u8DC3" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "90", children: "90 \u5929\u672A\u6D3B\u8DC3" })
              ] })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "aa-check", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: aa.settings.skipStarred !== false, disabled: aaBusy, onChange: (e) => updateAutoArchive({ skipStarred: e.target.checked }) }),
              "\u8DF3\u8FC7\u5DF2\u6536\u85CF\u7684\u4F1A\u8BDD"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mv-foot", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: aaBusy || !aa.settings.inactiveDays, onClick: runAutoArchive, children: aaBusy ? "\u68C0\u67E5\u4E2D\u2026" : "\u7ACB\u5373\u68C0\u67E5" }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u81EA\u52A8\u5F52\u6863\u53EA\u662F\u628A\u4F1A\u8BDD\u6536\u8FDB\u300C\u5DF2\u5F52\u6863\u300D\uFF0C\u4E0D\u5220\u9664\u4EFB\u4F55\u6570\u636E\uFF0C\u968F\u65F6\u53EF\u6062\u590D\u3002\u5F53\u524D\u6B63\u5728\u4F7F\u7528\u7684\u4F1A\u8BDD\u6C38\u8FDC\u4E0D\u4F1A\u88AB\u81EA\u52A8\u5F52\u6863\u3002\u68C0\u67E5\u5728\u6253\u5F00\u672C\u9762\u677F\u65F6\u89E6\u53D1\uFF0C\u6BCF\u5929\u6700\u591A\u4E00\u6B21\u3002" })
          ] }),
          settingsOpen && wsArchOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u5DE5\u4F5C\u533A\u5F52\u6863", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u5DE5\u4F5C\u533A\u5F52\u6863" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-actions", children: [
                wsArch.keys.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: wsArchBusy, onClick: () => runWsArch("clear", null, "\u5DF2\u6062\u590D\u5168\u90E8\u5DE5\u4F5C\u533A"), children: wsArchBusy ? "\u5904\u7406\u4E2D\u2026" : "\u5168\u90E8\u6062\u590D" }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setWsArchOpen(false), children: "\xD7" })
              ] })
            ] }),
            workspaces.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "ws-arch-list", children: workspaces.map((ws) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "ws-arch-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "ws-arch-name", title: String(ws.path || ""), children: String(ws.title || pathTail(ws.path) || ws.path || "\uFF08\u672A\u547D\u540D\u5DE5\u4F5C\u533A\uFF09") }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "archv-btn" + (ws.archived ? " archv-go" : ""),
                  disabled: wsArchBusy,
                  onClick: () => runWsArch(ws.archived ? "unarchive" : "archive", ws.path, ws.archived ? "\u5DF2\u6062\u590D\u8BE5\u5DE5\u4F5C\u533A" : "\u5DF2\u5F52\u6863\u8BE5\u5DE5\u4F5C\u533A"),
                  children: ws.archived ? "\u6062\u590D" : "\u5F52\u6863"
                }
              )
            ] }, String(ws.workspaceId || ws.path))) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-empty", children: "\u5F53\u524D\u5BBF\u4E3B\u6CA1\u6709\u5DF2\u6CE8\u518C\u7684\u5DE5\u4F5C\u533A" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u5F52\u6863\u53EA\u662F\u628A\u6574\u4E2A\u5DE5\u4F5C\u533A\u4ECE\u4FA7\u680F\u5206\u7EC4\u548C\u4F1A\u8BDD\u5217\u8868\u91CC\u6298\u53E0\u8D77\u6765\uFF0C\u4E0D\u52A8\u4F1A\u8BDD\u81EA\u8EAB\u7684\u5F52\u6863\u72B6\u6001\uFF0C\u300C\u5DF2\u5F52\u6863\u300D\u89C6\u56FE\u4E5F\u4E0D\u4F1A\u88AB\u585E\u6EE1\uFF1B\u70B9\u300C\u6062\u590D\u300D\u7ACB\u523B\u5168\u90E8\u56DE\u6765\u3002\u540C\u4E00\u4E2A\u5DE5\u4F5C\u533A\u76EE\u5F55\u91CD\u65B0\u521B\u5EFA\u65F6\uFF0C\u5F52\u6863\u8BB0\u5F55\u4FDD\u7559\u3002" })
          ] })
        ] }),
        settingsTab === "storage" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          settingsOpen && storageOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u5B58\u50A8\u5360\u7528", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u5B58\u50A8\u5360\u7528" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-actions", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: storageBusy, onClick: loadStorage, children: storageBusy ? "\u7EDF\u8BA1\u4E2D\u2026" : "\u91CD\u65B0\u7EDF\u8BA1" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setStorageOpen(false), children: "\xD7" })
              ] })
            ] }),
            storageError ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-err", role: "alert", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: storageError }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-errretry", onClick: loadStorage, children: "\u91CD\u8BD5" })
            ] }) : !storage ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-empty", children: "\u7EDF\u8BA1\u4E2D\u2026" }) : storage.sessionCount === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-empty", children: "\u6682\u65E0\u4F1A\u8BDD\uFF0C\u6CA1\u6709\u53EF\u7EDF\u8BA1\u7684\u5B58\u50A8\u5360\u7528\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-storage-sum", children: [
                "\u5171 ",
                fmtBytes(storage.totalBytes) || "0 B",
                " \xB7 ",
                storage.sessionCount,
                " \u4E2A\u4F1A\u8BDD",
                storage.unknownSessions ? ` \xB7 ${storage.unknownSessions} \u4E2A\u5927\u5C0F\u672A\u77E5` : ""
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-storage-list", children: storage.workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-storage-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-name", title: w.path || "\u672A\u5206\u7EC4", children: w.title || (w.path ? pathName(w.path) : "\u672A\u5206\u7EC4") }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-bar", "aria-hidden": "true", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-fill", style: { width: `${Math.round((w.share || 0) * 100)}%` } }) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-size", children: fmtBytes(w.bytes) || "\u2014" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-storage-count", children: [
                  w.sessions,
                  " \u4E2A"
                ] })
              ] }, w.key)) }),
              storage.top.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u5360\u7528\u6700\u5927\u7684\u4F1A\u8BDD" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-storage-list", children: storage.top.map((s) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-storage-row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-name", title: s.sessionId, children: s.title || s.sessionId }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-size", children: fmtBytes(s.sizeBytes) || "\u2014" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-storage-count", children: s.workspaceTitle || (s.workspacePath ? pathName(s.workspacePath) : "\u672A\u5206\u7EC4") })
                ] }, s.sessionId)) })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u7EDF\u8BA1\u7684\u662F\u4F1A\u8BDD\u65E5\u5FD7\u6587\u4EF6\u7684\u78C1\u76D8\u5360\u7528\uFF08\u538B\u7F29\u540E\u7684\u5B9E\u9645\u5927\u5C0F\uFF09\uFF0C\u53EA\u8BFB\uFF0C\u4E0D\u4FEE\u6539\u4EFB\u4F55\u6570\u636E\u3002" })
            ] })
          ] }),
          settingsOpen && openTagMgr && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u6807\u7B7E\u7BA1\u7406", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
                "\u6807\u7B7E\u7BA1\u7406 \xB7 ",
                tagDefs.length
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => {
                setOpenTagMgr(false);
                setRenamingTagId(null);
              }, children: "\xD7" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-tag-new", children: "\u65B0\u5EFA\u6807\u7B7E" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-browse-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    id: "dsm-tag-new",
                    type: "text",
                    value: mgrTagName,
                    disabled: mgrBusy,
                    maxLength: 32,
                    placeholder: "\u6807\u7B7E\u540D\uFF08\u4E0D\u80FD\u542B\u659C\u6760\uFF0C\u6700\u957F 32 \u5B57\uFF09",
                    onChange: (e) => setMgrTagName(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        createTag();
                      }
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mgrBusy || !mgrTagName.trim(), onClick: createTag, children: "\u65B0\u5EFA" })
              ] })
            ] }),
            tagDefs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u8FD8\u6CA1\u6709\u6807\u7B7E\u3002\u5728\u4E0A\u65B9\u8F93\u5165\u540D\u5B57\u5373\u53EF\u521B\u5EFA\uFF1B\u7ED9\u4F1A\u8BDD\u8D34\u6807\u7B7E\u4E5F\u53EF\u4EE5\u5728\u4F1A\u8BDD\u5361\u7247\u7684\u300C\u22EF \u2192 \u6807\u7B7E\u300D\u91CC\u8FDB\u884C\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { children: tagDefs.map((t) => {
              const others = tagDefs.filter((o) => String(o.id) !== String(t.id));
              return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-tagrow", children: renamingTagId === String(t.id) ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "input",
                  {
                    className: "dsm-tag-input",
                    type: "text",
                    value: renameTagValue,
                    disabled: mgrBusy,
                    maxLength: 32,
                    "aria-label": "\u91CD\u547D\u540D\u6807\u7B7E " + t.name,
                    autoFocus: true,
                    onChange: (e) => setRenameTagValue(e.target.value),
                    onKeyDown: (e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        commitTagRename(t);
                      }
                      if (e.key === "Escape") setRenamingTagId(null);
                    }
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-tag-acts", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-go", disabled: mgrBusy || !renameTagValue.trim(), onClick: () => commitTagRename(t), children: "\u4FDD\u5B58" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mgrBusy, onClick: () => setRenamingTagId(null), children: "\u53D6\u6D88" })
                ] })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-tag-name", title: t.name, children: t.name }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "maint-note", children: [
                  tagUsage[String(t.id)] || 0,
                  " \u4E2A\u4F1A\u8BDD"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-tag-acts", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mgrBusy || renamingTagId !== null, title: "\u91CD\u547D\u540D\u8FD9\u4E2A\u6807\u7B7E", onClick: () => {
                    setRenamingTagId(String(t.id));
                    setRenameTagValue(t.name);
                  }, children: "\u91CD\u547D\u540D" }),
                  others.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "select",
                      {
                        "aria-label": "\u628A\u6807\u7B7E\u300C" + t.name + "\u300D\u5E76\u5165",
                        value: mergeTarget[String(t.id)] || "",
                        disabled: mgrBusy,
                        title: "\u628A\u8FD9\u4E2A\u6807\u7B7E\u7684\u6240\u6709\u4F1A\u8BDD\u5E76\u5165\u53E6\u4E00\u4E2A\u6807\u7B7E\uFF08\u5E76\u5165\u540E\u672C\u6807\u7B7E\u5220\u9664\uFF09",
                        onChange: (e) => setMergeTarget((m) => Object.assign({}, m, { [String(t.id)]: e.target.value })),
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\u5E76\u5165\u2026" }),
                          others.map((o) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: String(o.id), children: o.name }, String(o.id)))
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mgrBusy || !mergeTarget[String(t.id)], title: mergeTarget[String(t.id)] ? "\u786E\u8BA4\u5E76\u5165\u6240\u9009\u6807\u7B7E" : "\u5148\u5728\u5DE6\u4FA7\u9009\u62E9\u5E76\u5165\u7684\u76EE\u6807\u6807\u7B7E", onClick: () => mergeTag(t), children: "\u786E\u8BA4" })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: mgrBusy, title: "\u5220\u9664\u6807\u7B7E\uFF08\u53EA\u5220\u6807\u7B7E\uFF0C\u4E0D\u4F1A\u5220\u9664\u4F1A\u8BDD\uFF09", onClick: () => deleteTag(t), children: "\u5220\u9664" })
                ] })
              ] }) }, String(t.id));
            }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u6807\u7B7E\u662F\u4F1A\u8BDD\u7684\u81EA\u5B9A\u4E49\u6807\u8BB0\uFF1A\u65B0\u5EFA\u3001\u91CD\u547D\u540D\u3001\u5408\u5E76\u3001\u5220\u9664\u90FD\u53EA\u6539\u6807\u8BB0\u672C\u8EAB\uFF0C\u4E0D\u4F1A\u5220\u9664\u6216\u79FB\u52A8\u4EFB\u4F55\u4F1A\u8BDD\u3002\u5355\u4E2A\u4F1A\u8BDD\u7684\u6807\u7B7E\u6570\u91CF\u4E0E\u6807\u7B7E\u603B\u6570\u90FD\u6709\u670D\u52A1\u7AEF\u4E0A\u9650\uFF0C\u8D85\u9650\u65F6\u4F1A\u63D0\u793A\u5E76\u81EA\u52A8\u56DE\u9000\u672C\u5730\u6539\u52A8\u3002" })
          ] })
        ] }),
        settingsTab === "host" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          settingsOpen && mcpOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "MCP \u670D\u52A1\u5668", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "MCP \u670D\u52A1\u5668" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setMcpOpen(false), children: "\xD7" })
            ] }),
            mcpErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note mcp-err", children: mcpErr }) : null,
            !mcpRows ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: mcpBusy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5C1A\u672A\u8BFB\u53D6\u3002" }) : mcpRows.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: "\u8FD9\u4E2A profile \u7684 cordis.patch.yml \u91CC\u6CA1\u6709 MCP \u884C\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-list", children: mcpRows.map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-meta", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-name", children: r.serverName || r.id }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-sub", children: [
                  r.id,
                  " \xB7 ",
                  r.transport || "unknown",
                  r.target ? " \xB7 " + r.target : ""
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "archv-btn mcp-sw" + (r.enabled ? " mcp-sw-on" : ""),
                  "aria-pressed": !!r.enabled,
                  disabled: mcpBusy,
                  onClick: async () => {
                    setMcpBusy(true);
                    setMcpErr("");
                    try {
                      const d = await postJSON("/archived-sessions/mcp/toggle", { id: r.id, enabled: !r.enabled });
                      if (d && Array.isArray(d.rows)) setMcpRows(d.rows);
                      setMcpNote(d && d.changed ? "\u5DF2\u5199\u5165\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548\u3002" : "\u72B6\u6001\u672A\u53D8\u5316\u3002");
                    } catch (e) {
                      setMcpErr(String(e && e.message || e));
                    } finally {
                      setMcpBusy(false);
                    }
                  },
                  children: r.enabled ? "\u5DF2\u542F\u7528" : "\u5DF2\u505C\u7528"
                }
              )
            ] }, r.id)) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: mcpNote || "\u6539\u52A8\u5199\u5165\u5F53\u524D profile \u7684 cordis.patch.yml\uFF08\u5199\u5165\u524D\u81EA\u52A8\u5907\u4EFD\u4E3A .bak-mcpui-*\uFF09\uFF0C\u91CD\u542F DSH \u540E\u751F\u6548\u3002" })
          ] }),
          settingsOpen && routerOpen && (() => {
            const snap = routerSnap || {};
            const llm = snap.llm || {};
            const sub = snap.subagent || {};
            const check = snap.check || { dangling: [], unusedRoutes: [] };
            const routes = Array.isArray(llm.routes) ? llm.routes : [];
            const cands = Array.isArray(sub.candidates) ? sub.candidates : [];
            const rowBusy = routerBusy;
            return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u6A21\u578B\u8DEF\u7531", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u6A21\u578B\u8DEF\u7531" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setRouterOpen(false), children: "\xD7" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-seg", role: "tablist", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", role: "tab", "aria-selected": routerTab === "llm", className: "mv-segbtn" + (routerTab === "llm" ? " mv-segbtn-on" : ""), onClick: () => {
                  setRouterTab("llm");
                  setRouterEdit("");
                }, children: [
                  "LLM \u8DEF\u7531\uFF08",
                  routes.length,
                  "\uFF09"
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", role: "tab", "aria-selected": routerTab === "subagent", className: "mv-segbtn" + (routerTab === "subagent" ? " mv-segbtn-on" : ""), onClick: () => {
                  setRouterTab("subagent");
                  setRouterEdit("");
                }, children: [
                  "\u5B50\u4EE3\u7406\u5019\u9009\uFF08",
                  cands.length,
                  "\uFF09"
                ] })
              ] }),
              routerErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note mcp-err", children: routerErr }) : null,
              !routerSnap ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: routerBusy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5C1A\u672A\u8BFB\u53D6\u3002" }) : routerTab === "llm" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                llm.missing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-note", children: [
                  "\u6CA1\u8BFB\u5230 ",
                  llm.file,
                  "\uFF1A\u8981\u4E48\u6CA1\u88C5 llm-router\uFF0C\u8981\u4E48\u5B83\u8FD8\u6CA1\u5199\u8FC7\u914D\u7F6E\u3002\u4E0B\u9762\u7684\u6539\u52A8\u4F1A\u65B0\u5EFA\u8FD9\u4E2A\u6587\u4EF6\u3002"
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-router-enabled", children: "\u603B\u5F00\u5173" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-row-inline", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "button",
                      {
                        type: "button",
                        id: "dsm-router-enabled",
                        className: "archv-btn" + (llm.enabled !== false ? " archv-go" : ""),
                        "aria-pressed": llm.enabled !== false,
                        disabled: rowBusy,
                        onClick: () => applyRouter("llm", { action: "set-enabled", enabled: llm.enabled === false }, llm.enabled === false ? "\u5DF2\u542F\u7528\u8DEF\u7531" : "\u5DF2\u505C\u7528\u8DEF\u7531"),
                        children: llm.enabled !== false ? "\u5DF2\u542F\u7528" : "\u5DF2\u505C\u7528"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "select",
                      {
                        value: llm.announce || "switch",
                        disabled: rowBusy,
                        "aria-label": "\u6362\u5019\u9009\u65F6\u7684\u63D0\u793A\u65B9\u5F0F",
                        onChange: (e) => applyRouter("llm", { action: "set-announce", mode: e.target.value }, "\u5DF2\u6539\u63D0\u793A\u65B9\u5F0F"),
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "off", children: "\u4E0D\u63D0\u793A" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "switch", children: "\u6362\u5019\u9009\u65F6\u63D0\u793A" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "always", children: "\u6BCF\u6B21\u90FD\u63D0\u793A" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "select",
                      {
                        value: llm.defaultStrategy || "fallback",
                        disabled: rowBusy,
                        "aria-label": "\u9ED8\u8BA4\u7B56\u7565",
                        onChange: (e) => applyRouter("llm", { action: "set-default-strategy", strategy: e.target.value }, "\u5DF2\u6539\u9ED8\u8BA4\u7B56\u7565"),
                        children: [
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "fallback", children: "fallback\uFF08\u987A\u5E8F\u91CD\u8BD5\uFF09" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "round-robin", children: "round-robin\uFF08\u8F6E\u6D41\uFF09" })
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                      "\u7C98\u6027",
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "input",
                        {
                          type: "number",
                          min: "1",
                          max: "100",
                          value: llm.stickyLimit == null ? 1 : llm.stickyLimit,
                          disabled: rowBusy,
                          "aria-label": "\u5168\u5C40\u7C98\u6027\u6B21\u6570",
                          onChange: (e) => applyRouter("llm", { action: "set-global-sticky", stickyLimit: Number(e.target.value) }, "\u5DF2\u6539\u5168\u5C40\u7C98\u6027")
                        }
                      )
                    ] })
                  ] })
                ] }),
                routes.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: "\u8FD8\u6CA1\u6709\u4EFB\u4F55\u8DEF\u7531\u7EC4\u3002\u65B0\u5EFA\u4E00\u6761\u5C31\u80FD\u5728\u6A21\u578B\u4E0B\u62C9\u6846\u91CC\u770B\u5230\u5B83\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-list", children: routes.map((route, at) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-row router-row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-meta", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-name", children: [
                      route.name || route.id,
                      route.name && route.name !== route.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-id", children: [
                        " \xB7 ",
                        route.id
                      ] }) : null
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-sub router-chain", children: [
                      route.chain.map((c, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-hop", children: [
                        i > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "router-arrow", children: "\u2192" }) : null,
                        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-hop-t", children: [
                          c.provider,
                          "/",
                          c.model,
                          c.reasoningEffort ? `@${c.reasoningEffort}` : ""
                        ] }),
                        route.chain.length > 1 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-hop-acts", children: [
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "router-mini", "aria-label": `\u628A\u7B2C ${i + 1} \u4E2A\u5019\u9009\u4E0A\u79FB`, disabled: rowBusy || i === 0, onClick: () => applyRouter("llm", { action: "move-candidate", id: route.id, from: i + 1, to: i }, "\u5DF2\u4E0A\u79FB"), children: "\u2191" }),
                          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "router-mini", "aria-label": `\u628A\u7B2C ${i + 1} \u4E2A\u5019\u9009\u4E0B\u79FB`, disabled: rowBusy || i === route.chain.length - 1, onClick: () => applyRouter("llm", { action: "move-candidate", id: route.id, from: i + 1, to: i + 2 }, "\u5DF2\u4E0B\u79FB"), children: "\u2193" })
                        ] }) : null
                      ] }, `${route.id}-${i}`)),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-over", children: [
                        route.strategy || llm.defaultStrategy || "fallback",
                        " \xB7 \u7C98\u6027 ",
                        route.stickyLimit,
                        route.announce ? ` \xB7 ${route.announce}` : ""
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-acts", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: rowBusy, onClick: () => routerEdit === route.id ? setRouterEdit("") : openRouterEdit(route), children: routerEdit === route.id ? "\u6536\u8D77" : "\u7F16\u8F91" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn router-del", disabled: rowBusy, onClick: () => applyRouter("llm", { action: "remove-route", id: route.id }, `\u5DF2\u5220\u9664 ${route.id}`), children: "\u5220\u9664" })
                  ] }),
                  routerEdit === route.id ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-edit", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                      "\u663E\u793A\u540D",
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "text", value: routerDraft.name, disabled: rowBusy, onChange: (e) => setRouterDraft({ ...routerDraft, name: e.target.value }) })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                      "\u5019\u9009\uFF08\u4E00\u884C\u4E00\u4E2A provider/model\uFF0C\u53EF\u9009 @effort\uFF09",
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { rows: "4", value: routerDraft.chain, disabled: rowBusy, spellCheck: false, onChange: (e) => setRouterDraft({ ...routerDraft, chain: e.target.value }) })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-edit-foot", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: rowBusy, onClick: () => setRouterEdit(""), children: "\u53D6\u6D88" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "button",
                        {
                          type: "button",
                          className: "archv-btn archv-go",
                          disabled: rowBusy,
                          onClick: () => applyRouter("llm", { action: "update-route", id: route.id, patch: { name: routerDraft.name, chain: splitChain(routerDraft.chain) } }, "\u5DF2\u4FDD\u5B58"),
                          children: "\u4FDD\u5B58"
                        }
                      )
                    ] })
                  ] }) : null
                ] }, route.id)) }),
                routerNew.open ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "router-new", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-edit", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                    "id\uFF08\u6A21\u578B\u4E0B\u62C9\u6846\u91CC\u663E\u793A\u7684\u540D\u5B57\uFF0C\u4E0D\u80FD\u6709\u7A7A\u683C\u4E0E\u659C\u6760\uFF09",
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "text", value: routerNew.id, disabled: rowBusy, placeholder: "\u4F8B\u5982 GLM5.3", onChange: (e) => setRouterNew({ ...routerNew, id: e.target.value }) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                    "\u663E\u793A\u540D\uFF08\u53EF\u7559\u7A7A\uFF09",
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "text", value: routerNew.name, disabled: rowBusy, onChange: (e) => setRouterNew({ ...routerNew, name: e.target.value }) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "mv-inline-label", children: [
                    "\u5019\u9009\uFF08\u4E00\u884C\u4E00\u4E2A provider/model\uFF09",
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("textarea", { rows: "4", value: routerNew.chain, disabled: rowBusy, spellCheck: false, placeholder: "buddy/glm-5.3\ntrae/glm-5.3", onChange: (e) => setRouterNew({ ...routerNew, chain: e.target.value }) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-edit-foot", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: rowBusy, onClick: () => setRouterNew({ open: false, id: "", name: "", chain: "" }), children: "\u53D6\u6D88" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "archv-btn archv-go",
                        disabled: rowBusy,
                        onClick: () => applyRouter("llm", { action: "add-route", id: routerNew.id, name: routerNew.name, chain: splitChain(routerNew.chain) }, `\u5DF2\u65B0\u5EFA ${routerNew.id}`),
                        children: "\u65B0\u5EFA"
                      }
                    )
                  ] })
                ] }) }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mv-foot", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: rowBusy, onClick: () => setRouterNew({ open: true, id: "", name: "", chain: "" }), children: "\u65B0\u5EFA\u8DEF\u7531\u7EC4" }) })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                sub.missing ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-note", children: [
                  "\u6CA1\u8BFB\u5230 ",
                  sub.file,
                  "\uFF1A\u8981\u4E48\u6CA1\u88C5 subagent-router\uFF0C\u8981\u4E48\u5B83\u8FD8\u6CA1\u5199\u8FC7\u914D\u7F6E\u3002"
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", children: "\u603B\u5F00\u5173" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-row-inline", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "button",
                      {
                        type: "button",
                        className: "archv-btn" + (sub.enabled !== false ? " archv-go" : ""),
                        "aria-pressed": sub.enabled !== false,
                        disabled: rowBusy,
                        onClick: () => applyRouter("subagent", { action: "set-enabled", enabled: sub.enabled === false }, sub.enabled === false ? "\u5DF2\u542F\u7528" : "\u5DF2\u505C\u7528"),
                        children: sub.enabled !== false ? "\u5DF2\u542F\u7528" : "\u5DF2\u505C\u7528"
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                      "button",
                      {
                        type: "button",
                        className: "archv-btn" + (sub.guidance !== false ? " archv-go" : ""),
                        "aria-pressed": sub.guidance !== false,
                        disabled: rowBusy,
                        onClick: () => applyRouter("subagent", { action: "set-guidance", guidance: sub.guidance === false }, sub.guidance === false ? "\u5DF2\u5F00\u542F\u5F15\u5BFC" : "\u5DF2\u5173\u95ED\u5F15\u5BFC"),
                        children: [
                          "\u5F15\u5BFC\u6587\u6848",
                          sub.guidance !== false ? "\u5F00" : "\u5173"
                        ]
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: rowBusy, onClick: () => applyRouter("subagent", { action: "reload-from-router" }, "\u5DF2\u628A LLM \u8DEF\u7531\u7EC4\u8865\u8FDB\u6765"), children: "\u4ECE LLM \u8DEF\u7531\u8865\u5168" })
                  ] })
                ] }),
                sub.note ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-note", children: [
                  "\u5907\u6CE8\uFF1A",
                  sub.note
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-list", children: cands.map((c, at) => {
                  const id = `${c.provider}/${c.model}`;
                  const dangling = c.provider === "llm-router" && check.dangling.includes(id);
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-row router-row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-meta", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-name", children: [
                        c.label || c.model,
                        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "router-id", children: [
                          " \xB7 ",
                          id
                        ] })
                      ] }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-sub", children: [
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "router-tier router-tier-" + (c.tier || "light"), children: c.tier === "heavy" ? "\u91CD" : "\u8F7B" }),
                        dangling ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "router-warn", children: "\u8DEF\u7531\u7EC4\u5DF2\u4E0D\u5B58\u5728" }) : null,
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { style: { marginLeft: 8 }, children: id })
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "router-acts", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "router-mini", "aria-label": "\u4E0A\u79FB", disabled: rowBusy || at === 0, onClick: () => applyRouter("subagent", { action: "move-candidate", from: at + 1, to: at }, "\u5DF2\u4E0A\u79FB"), children: "\u2191" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "router-mini", "aria-label": "\u4E0B\u79FB", disabled: rowBusy || at === cands.length - 1, onClick: () => applyRouter("subagent", { action: "move-candidate", from: at + 1, to: at + 2 }, "\u5DF2\u4E0B\u79FB"), children: "\u2193" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "button",
                        {
                          type: "button",
                          className: "archv-btn",
                          disabled: rowBusy,
                          "aria-pressed": c.tier === "heavy",
                          onClick: () => applyRouter("subagent", { action: "update-candidate", provider: c.provider, model: c.model, patch: { tier: c.tier === "heavy" ? "light" : "heavy" } }, "\u5DF2\u6539\u6863\u4F4D"),
                          children: c.tier === "heavy" ? "\u91CD" : "\u8F7B"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn router-del", disabled: rowBusy, onClick: () => applyRouter("subagent", { action: "remove-candidate", provider: c.provider, model: c.model }, `\u5DF2\u5220\u9664 ${c.model}`), children: "\u5220\u9664" })
                    ] })
                  ] }, id);
                }) }),
                check.unusedRoutes && check.unusedRoutes.length > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-note", children: [
                  "\u6CA1\u88AB\u5B50\u4EE3\u7406\u5019\u9009\u5F15\u7528\u7684\u8DEF\u7531\u7EC4\uFF1A",
                  check.unusedRoutes.join("\u3001"),
                  "\uFF08\u4E0D\u5F71\u54CD\u4F7F\u7528\uFF0C\u53EA\u662F\u63D0\u9192\uFF09"
                ] }) : null
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: routerNote || "\u8FD9\u4E9B\u6539\u52A8\u5199\u7684\u662F\u4E24\u4E2A\u63D2\u4EF6\u5404\u81EA\u7684 settings.json\uFF08\u5199\u5165\u524D\u81EA\u52A8\u5907\u4EFD\u4E3A .bak-routerui-*\uFF09\u3002\u5B83\u4EEC\u90FD\u9760\u6587\u4EF6\u4FEE\u6539\u65F6\u95F4 5 \u79D2\u8F6E\u8BE2\uFF0C\u6240\u4EE5\u6539\u5B8C\u6700\u591A 5 \u79D2\u81EA\u5DF1\u751F\u6548\u2014\u2014\u4E0D\u7528\u91CD\u542F DSH\uFF0C\u4E5F\u4E0D\u5F71\u54CD /router\u3001/subagent-router \u4E0E llm_router \u5DE5\u5177\u7EE7\u7EED\u4F7F\u7528\u3002" })
            ] });
          })(),
          settingsOpen && skillOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "Skill \u5217\u8868", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
                "Skill \u5217\u8868",
                skillData ? ` \xB7 ${skillData.skills.length}` : ""
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setSkillOpen(false), children: "\xD7" })
            ] }),
            skillErr ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note mcp-err", children: skillErr }) : null,
            !skillData ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: skillBusy ? "\u8BFB\u53D6\u4E2D\u2026" : "\u5C1A\u672A\u8BFB\u53D6\u3002" }) : skillData.skills.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: "\u6CA1\u6709\u626B\u63CF\u5230 skill\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-list", children: skillData.skills.map((s) => {
              const segs = skillData.modes.map((m) => ({ m, label: skillData.modeLabels[m] }));
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-row skill-row", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-meta", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-name", children: [
                    s.name,
                    !s.writable ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "skill-tag", children: "\u53EA\u8BFB" }) : null
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-sub", title: s.dir, children: [
                    s.rootLabel,
                    s.description ? ` \xB7 ${s.description}` : ""
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mv-seg skill-seg", role: "group", "aria-label": `${s.name} \u7684\u542F\u7528\u72B6\u6001`, children: segs.map((x) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "mv-segbtn" + (s.mode === x.m ? " mv-segbtn-on" : ""),
                    "aria-pressed": s.mode === x.m,
                    disabled: skillBusy || !!!s.writable,
                    onClick: async () => {
                      setSkillBusy(true);
                      setSkillErr("");
                      try {
                        const d = await postJSON("/archived-sessions/skills/mode", { dir: s.dir, mode: x.m, name: s.name });
                        if (d && Array.isArray(d.skills)) setSkillData((prev) => prev ? { ...prev, skills: d.skills } : prev);
                        setSkillNote(d && d.changed ? `\u300C${s.name}\u300D\u2192 ${skillData.modeLabels[x.m]}\uFF0C\u5DF2\u751F\u6548\u3002` : "\u72B6\u6001\u672A\u53D8\u5316\u3002");
                      } catch (e) {
                        setSkillErr(String(e && e.message || e));
                      } finally {
                        setSkillBusy(false);
                      }
                    },
                    children: x.label
                  },
                  x.m
                )) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "archv-btn skill-act",
                    disabled: skillBusy,
                    title: "\u5BFC\u51FA\u4E3A zip",
                    onClick: async () => {
                      setSkillErr("");
                      try {
                        const res = await fetch(`/archived-sessions/skills/export?dir=${encodeURIComponent(s.dir)}`);
                        const type = res.headers.get("content-type") || "";
                        if (!res.ok || !type.includes("zip")) {
                          const d = await res.json().catch(() => null);
                          throw new Error(d && (d.error || d.message) || `\u5BFC\u51FA\u5931\u8D25 (${res.status})`);
                        }
                        const blob = await res.blob();
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement("a");
                        a.href = url;
                        a.download = `${s.dirName || s.name}.zip`;
                        document.body.appendChild(a);
                        a.click();
                        a.remove();
                        URL.revokeObjectURL(url);
                        setSkillNote(`\u5DF2\u5BFC\u51FA ${s.name}.zip`);
                      } catch (e) {
                        setSkillErr(String(e && e.message || e));
                      }
                    },
                    children: "\u5BFC\u51FA"
                  }
                ),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                  "button",
                  {
                    type: "button",
                    className: "archv-btn skill-act skill-danger",
                    disabled: skillBusy || !!!s.writable,
                    title: "\u5220\u9664\u8FD9\u4E2A skill \u76EE\u5F55\uFF08\u4E0D\u53EF\u6062\u590D\uFF09",
                    onClick: async () => {
                      if (!window.confirm(`\u5220\u9664 skill\u300C${s.name}\u300D\uFF1F

\u76EE\u5F55\uFF1A${s.dir}

\u8FD9\u4F1A\u76F4\u63A5\u5220\u6389\u78C1\u76D8\u4E0A\u7684\u6574\u4E2A\u76EE\u5F55\uFF0C\u4E0D\u53EF\u6062\u590D\u3002`)) return;
                      setSkillBusy(true);
                      setSkillErr("");
                      try {
                        const d = await postJSON("/archived-sessions/skills/delete", { dir: s.dir, name: s.name });
                        if (d && Array.isArray(d.skills)) setSkillData((prev) => prev ? { ...prev, skills: d.skills } : prev);
                        setSkillNote(`\u5DF2\u5220\u9664\u300C${s.name}\u300D\uFF08${d.files} \u4E2A\u6587\u4EF6\uFF09\u3002`);
                      } catch (e) {
                        setSkillErr(String(e && e.message || e));
                      } finally {
                        setSkillBusy(false);
                      }
                    },
                    children: "\u5220\u9664"
                  }
                )
              ] }, s.dir);
            }) }),
            skillData ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "skill-import", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "mcp-note", children: "\u5BFC\u5165 zip \u5230" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "select",
                {
                  className: "skill-root",
                  value: skillImportRoot,
                  onChange: (e) => setSkillImportRoot(e.target.value),
                  disabled: skillBusy,
                  children: (skillData.roots || []).filter((r) => r.scope !== "bundled").map((r) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: r.path, children: r.label || r.path }, r.path))
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  ref: skillFileRef,
                  type: "file",
                  accept: ".zip,application/zip",
                  style: { display: "none" },
                  onChange: async (e) => {
                    const file = e.target.files && e.target.files[0];
                    e.target.value = "";
                    if (!file || !skillImportRoot) return;
                    setSkillBusy(true);
                    setSkillErr("");
                    try {
                      const buf = await file.arrayBuffer();
                      const overwrite = window.confirm(
                        "\u5982\u679C\u5DF2\u5B58\u5728\u540C\u540D skill\uFF0C\u662F\u5426\u8986\u76D6\uFF1F\n\n\u786E\u5B9A = \u8986\u76D6\uFF08\u65E7\u76EE\u5F55\u4F1A\u6539\u540D\u4FDD\u7559\u4E3A <name>.replaced-<\u65F6\u95F4>\uFF09\n\u53D6\u6D88 = \u9047\u5230\u540C\u540D\u5C31\u62A5\u9519\uFF0C\u4E0D\u8986\u76D6"
                      );
                      const qs = `root=${encodeURIComponent(skillImportRoot)}` + (overwrite ? "&overwrite=1" : "");
                      const res = await fetch(`/archived-sessions/skills/import?${qs}`, {
                        method: "POST",
                        headers: { "content-type": "application/zip" },
                        body: buf
                      });
                      const d = await res.json().catch(() => null);
                      if (!res.ok || !d || d.ok === false) throw new Error(d && (d.error || d.message) || `\u5BFC\u5165\u5931\u8D25 (${res.status})`);
                      if (Array.isArray(d.skills)) setSkillData((prev) => prev ? { ...prev, skills: d.skills } : prev);
                      setSkillNote(`\u5DF2\u5BFC\u5165\u300C${d.name}\u300D\u3002`);
                    } catch (err) {
                      setSkillErr(String(err && err.message || err));
                    } finally {
                      setSkillBusy(false);
                    }
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: skillBusy || !skillImportRoot, onClick: () => skillFileRef.current && skillFileRef.current.click(), children: "\u9009\u62E9 zip \u5BFC\u5165" })
            ] }) : null,
            skillData && skillData.broken && skillData.broken.length ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("details", { className: "skill-broken", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("summary", { className: "mcp-note", children: [
                "\u5DF2\u5FFD\u7565\u7684\u76EE\u5F55\uFF08",
                skillData.broken.length,
                "\uFF09"
              ] }),
              skillData.broken.map((b) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mcp-note skill-broken-row", title: b.dir, children: [
                b.rootLabel || b.dir,
                " \xB7 ",
                b.reason
              ] }, b.dir))
            ] }) : null,
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mcp-note", children: skillNote || "\u4E09\u6001\uFF1A\u542F\u7528 / \u4EC5 / \u8C03\u7528\uFF08\u6A21\u578B\u770B\u4E0D\u5230\uFF0C\u659C\u6760\u547D\u4EE4\u4ECD\u53EF\u7528\uFF09/ \u505C\u7528\uFF08\u6A21\u578B\u4E0E\u659C\u6760\u90FD\u4E0D\u53EF\u7528\uFF09\u3002\u6539\u52A8\u5199 SKILL.md \u7684 frontmatter\uFF0C\u5199\u5165\u524D\u81EA\u52A8\u5907\u4EFD\u4E3A .bak-skill-*\uFF1B\u5BBF\u4E3B\u76D1\u542C\u6587\u4EF6\u53D8\u5316\uFF0C\u4E0B\u4E00\u6B21\u5BF9\u8BDD\u5373\u751F\u6548\u3002" })
          ] }),
          pendingQueue.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", "aria-label": "\u5F85\u79FB\u52A8\u961F\u5217", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "mv-sheet-head", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
              "\u5F85\u79FB\u52A8\u961F\u5217 \xB7 ",
              pendingQueue.length
            ] }) }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u8FD9\u4E9B\u4F1A\u8BDD\u6B63\u88AB DSH \u6253\u5F00\u7740\uFF0C\u5B98\u65B9\u53EA\u5728\u8FDB\u7A0B\u9000\u51FA\u65F6\u91CA\u653E\u5199\u6743\u9650\uFF1B\u91CA\u653E\u540E\u63D2\u4EF6\u4F1A\u81EA\u52A8\u5B8C\u6210\u79FB\u52A8\uFF0C\u4E5F\u53EF\u91CD\u542F DSH \u8BA9\u5B83\u5728\u542F\u52A8\u5934\u51E0\u79D2\u62A2\u5148\u8865\u8DD1\u3002" }),
            pendingQueue.map((q) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-name", title: `${q.sessionId} \u2192 ${q.targetPath || ""}`, children: [
                shortId(q.sessionId),
                "\u2026 \u2192 ",
                pathTail(q.targetPath) || "\u76EE\u6807\u5DE5\u4F5C\u533A"
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-acts", children: [
                Number.isSafeInteger(q.attempts) && q.attempts > 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "maint-note", children: [
                  "\u5DF2\u5931\u8D25 ",
                  q.attempts,
                  " \u6B21"
                ] }) : null,
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => cancelQueuedMove(q.sessionId), children: "\u53D6\u6D88" })
              ] })
            ] }, String(q.sessionId)))
          ] })
        ] })
      ] }),
      !settingsOpen && showSessionList && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-tools sess-tools-5", "aria-label": "\u67E5\u627E\u548C\u6574\u7406\u4F1A\u8BDD", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-search", children: "\u641C\u7D22\u4F1A\u8BDD" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { id: "dsm-search", type: "search", value: query, onChange: (e) => setQuery(e.target.value), placeholder: "\u6807\u9898\u3001\u4F1A\u8BDD ID \u6216\u5DE5\u4F5C\u533A" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-workspace-filter", children: "\u5DE5\u4F5C\u533A" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-workspace-filter", value: workspaceFilter, onChange: (e) => setWorkspaceFilter(e.target.value), children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "all", children: "\u5168\u90E8\u5DE5\u4F5C\u533A" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: WS_UNGROUPED, children: "\u672A\u5206\u7EC4\uFF08\u6CA1\u6709\u5DE5\u4F5C\u533A\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: WS_GONE, children: "\u5DE5\u4F5C\u533A\u5DF2\u5220" }),
              workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: w.path, children: [
                w.title,
                w.archived ? "\uFF08\u5DF2\u5F52\u6863\uFF09" : ""
              ] }, w.workspaceId)),
              workspaceFilter !== "all" && !isWorkspaceSentinel(workspaceFilter) && !workspaces.some((w) => w.path === workspaceFilter) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: workspaceFilter, children: [
                "\u5DF2\u5220\u5DE5\u4F5C\u533A \xB7 ",
                pathName(workspaceFilter) || "?"
              ] })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-tag-filter", children: "\u6807\u7B7E" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "select",
              {
                id: "dsm-tag-filter",
                value: tagFilter,
                disabled: !tagsReady,
                title: !tagsReady ? tagsBlockedTitle : tagFilter ? "\u5F53\u524D\u6309\u300C" + (tagMap.get(tagFilter) || "\u6240\u9009\u6807\u7B7E") + "\u300D\u7B5B\u9009\uFF1B\u591A\u9009\u7EC4\u5408\u53EF\u7528\u300C\u4FDD\u5B58\u5F53\u524D\u7B5B\u9009\u300D\u56FA\u5316" : "\u6309\u6807\u7B7E\u7B5B\u9009\uFF08\u5355\u9009\uFF09",
                onChange: (e) => setTagFilter(e.target.value),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\u5168\u90E8\u6807\u7B7E" }),
                  tagDefs.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: t.id, children: t.name }, t.id)),
                  tagFilter && !tagMap.has(tagFilter) && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: tagFilter, children: "\uFF08\u5DF2\u5220\u6807\u7B7E\uFF09" })
                ]
              }
            )
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-sort", children: "\u6392\u5E8F" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-sort", value: sortBy, onChange: (e) => setSortBy(e.target.value), children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "newest", children: "\u6700\u65B0\u521B\u5EFA" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "oldest", children: "\u6700\u65E9\u521B\u5EFA" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "title", children: "\u6807\u9898 A\u2013Z" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "priority", children: "\u4F18\u5148\u7EA7" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-group", children: "\u5206\u7EC4" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-group", value: groupByLineage ? "lineage" : "flat", onChange: (e) => setGroupByLineage(e.target.value === "lineage"), title: "\u8840\u7F18\u5206\u7EC4\uFF1A\u5B50\u4EE3\u7406\u6298\u53E0\u3001\u5206\u652F\u805A\u62E2\u6210\u7EC4\uFF1B\u5E73\u94FA\uFF1A\u4E0E DSH \u539F\u751F\u4E00\u81F4\uFF0C\u5168\u90E8\u5E76\u5217", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "lineage", children: "\u8840\u7F18\uFF08\u6298\u53E0\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "flat", children: "\u5E73\u94FA\uFF08\u5E76\u5217\uFF09" })
            ] })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-results", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "sess-results-main", role: "status", children: [
            "\u663E\u793A ",
            topList.length - syntheticCount,
            " \u4E2A\u4F1A\u8BDD",
            foldedCount || branchFolded ? `\uFF0C\u53E6\u6709 ${[foldedCount ? `${foldedCount} \u4E2A\u5B50\u4EE3\u7406\u6298\u53E0\u5728\u7236\u4F1A\u8BDD\u4E0B` : "", branchFolded ? `${branchFolded} \u4E2A\u5206\u652F\u805A\u6210 ${branchGroupCount} \u7EC4` : ""].filter(Boolean).join("\u3001")}` : query || workspaceFilter !== "all" || tagFilter ? `\uFF0C\u5171 ${filter === "archived" ? archivedList.length : filter === "active" ? activeList.length : filter === "starred" ? starredList.length : filter === "review" ? reviewList.length : filter === "empty" ? emptyList.length : totalTopCount} \u4E2A` : topList.length !== list.length ? `\uFF0C\u5171 ${list.length} \u4E2A` : ""
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-fbar", children: [
            saveFilterOpen ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "text",
                  value: saveFilterName,
                  maxLength: 40,
                  placeholder: "\u7B5B\u9009\u540D\u79F0",
                  "aria-label": "\u4E3A\u5F53\u524D\u7B5B\u9009\u547D\u540D",
                  autoFocus: true,
                  disabled: mgrBusy,
                  onChange: (e) => setSaveFilterName(e.target.value),
                  onKeyDown: (e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      saveCurrentFilter();
                    }
                    if (e.key === "Escape") {
                      setSaveFilterOpen(false);
                      setSaveFilterName("");
                    }
                  }
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-go", disabled: mgrBusy || !saveFilterName.trim(), onClick: saveCurrentFilter, children: "\u4FDD\u5B58" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mgrBusy, onClick: () => {
                setSaveFilterOpen(false);
                setSaveFilterName("");
              }, children: "\u53D6\u6D88" })
            ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                className: "archv-btn",
                title: "\u628A\u5F53\u524D\u89C6\u56FE / \u5DE5\u4F5C\u533A / \u6807\u7B7E / \u6392\u5E8F\u5B58\u4E3A\u4E00\u4E2A\u53EF\u590D\u7528\u7684\u7B5B\u9009",
                onClick: () => {
                  setSaveFilterOpen(true);
                  setSaveFilterName("");
                },
                children: "\u4FDD\u5B58\u5F53\u524D\u7B5B\u9009"
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "select",
              {
                "aria-label": "\u5DF2\u5B58\u7B5B\u9009",
                value: savedFilters.some((f) => String(f.id) === appliedSavedId) ? appliedSavedId : "",
                disabled: !savedFilters.length || mgrBusy,
                title: !savedFilters.length ? "\u8FD8\u6CA1\u6709\u5DF2\u5B58\u7B5B\u9009\uFF1B\u70B9\u5DE6\u4FA7\u300C\u4FDD\u5B58\u5F53\u524D\u7B5B\u9009\u300D\u521B\u5EFA" : "\u9009\u62E9\u4E00\u4E2A\u5DF2\u5B58\u7B5B\u9009\u5E76\u7ACB\u5373\u5E94\u7528\uFF1B\u9009\u4E2D\u540E\u53F3\u4FA7\u53EF\u5220\u9664",
                onChange: (e) => applySavedFilter(e.target.value),
                children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: savedFilters.length ? "\u5DF2\u5B58\u7B5B\u9009\u2026" : "\u65E0\u5DF2\u5B58\u7B5B\u9009" }),
                  savedFilters.map((f) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: f.id, children: f.name }, f.id))
                ]
              }
            ),
            appliedSavedId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
              "button",
              {
                type: "button",
                className: "archv-btn archv-del",
                disabled: mgrBusy,
                title: "\u5220\u9664\u5DF2\u5B58\u7B5B\u9009\u300C" + ((savedFilters.find((f) => String(f.id) === appliedSavedId) || {}).name || appliedSavedId) + "\u300D\uFF08\u53EA\u5220\u8FD9\u6761\u4FDD\u5B58\u7684\u7B5B\u9009\uFF0C\u4E0D\u52A8\u4F1A\u8BDD\uFF09",
                onClick: () => deleteSavedFilter(appliedSavedId),
                children: "\u5220\u9664"
              }
            )
          ] })
        ] })
      ] }),
      !settingsOpen && showSessionList && (topList.length > 0 || orphanSubagents.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-batch" + (selIds.length > 0 ? " sess-batch-pin" : ""), children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "sess-btntext", children: selIds.length ? `\u5DF2\u9009 ${selIds.length} \u9879` : filter === "archived" ? `\u5171 ${archivedList.length} \u4E2A\u5F52\u6863\u4F1A\u8BDD` : filter === "starred" ? `\u5171 ${starredList.length} \u4E2A\u6536\u85CF\u4F1A\u8BDD` : filter === "review" ? `\u5171 ${reviewList.length} \u4E2A\u5F85\u56DE\u770B\u4F1A\u8BDD` : `\u5171 ${totalTopCount} \u4E2A\u4F1A\u8BDD\uFF08\u6D3B\u52A8 ${activeList.length} / \u5DF2\u5F52\u6863 ${archivedList.length}\uFF09` }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: topList.length === 0, title: groupByLineage ? "\u9009\u4E2D\u5F53\u524D\u5217\u8868\u7684\u4F1A\u8BDD\u884C\uFF08\u6298\u53E0\u4E2D\u7684\u5B50\u4EE3\u7406\u4E0E\u5206\u652F\u6210\u5458\u4E0D\u4F1A\u88AB\u9009\u4E2D\uFF09" : void 0, onClick: selectAll, children: "\u5168\u9009" }),
        !settingsOpen && selIds.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
          filter === "archived" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => doBatch("restore-many"), children: "\u6062\u590D\u6240\u9009" }),
          filter !== "archived" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => doBatch("archive-many"), children: "\u5F52\u6863\u6240\u9009" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: busy !== null, title: "\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D", onClick: () => doBatch("delete-many"), children: confirmBatch ? "\u786E\u8BA4\u5220\u9664\u6240\u9009?" : "\u5220\u9664\u6240\u9009" }),
          canMove.available && /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "archv-btn",
              disabled: busy !== null,
              "aria-expanded": batchMoveOpen,
              onClick: () => setBatchMoveOpen(!batchMoveOpen),
              children: "\u79FB\u52A8\u6240\u9009\u2026"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
            "button",
            {
              type: "button",
              className: "archv-btn",
              disabled: busy !== null,
              "aria-expanded": batchMetaOpen,
              title: "\u6279\u91CF\u8BBE\u7F6E\u4F18\u5148\u7EA7 / \u5F85\u56DE\u770B",
              onClick: () => setBatchMetaOpen(!batchMetaOpen),
              children: "\u6807\u6CE8\u6240\u9009\u2026"
            }
          ),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: clearSel, children: "\u53D6\u6D88\u9009\u62E9" })
        ] }),
        !settingsOpen && selIds.length > 0 && batchMoveOpen && canMove.available && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", role: "region", "aria-label": "\u6279\u91CF\u79FB\u52A8\u5230\u5DE5\u4F5C\u533A", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
              "\u6279\u91CF\u79FB\u52A8 ",
              selIds.length,
              " \u4E2A\u4F1A\u8BDD"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setBatchMoveOpen(false), children: "\xD7" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-seg", role: "tablist", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", role: "tab", "aria-selected": moveMode === "existing", className: "mv-segbtn" + (moveMode === "existing" ? " mv-segbtn-on" : ""), onClick: () => setMoveMode("existing"), children: "\u5DF2\u6709\u5DE5\u4F5C\u533A" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", role: "tab", "aria-selected": moveMode === "new", className: "mv-segbtn" + (moveMode === "new" ? " mv-segbtn-on" : ""), onClick: () => setMoveMode("new"), children: "\u65B0\u5EFA\u76EE\u5F55" })
          ] }),
          moveMode === "existing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "mv-batch-ws", children: "\u76EE\u6807\u5DE5\u4F5C\u533A" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "mv-batch-ws", value: targetWs, onChange: (e) => setTargetWs(e.target.value), children: [
              workspaces.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\uFF08\u6682\u65E0\u5DE5\u4F5C\u533A\uFF09" }),
              workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: w.workspaceId, children: [
                w.title,
                " \xB7 ",
                w.path
              ] }, w.workspaceId))
            ] })
          ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "mv-batch-path", children: "\u65B0\u5DE5\u4F5C\u533A\u76EE\u5F55\u8DEF\u5F84" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-browse-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  id: "mv-batch-path",
                  type: "text",
                  value: newPath,
                  onChange: (e) => setNewPath(e.target.value),
                  placeholder: "\u4F8B\u5982 /Users/you/Projects/demo \u6216 ~/demo"
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "archv-btn",
                  onClick: pickDirectory,
                  disabled: busy !== null || picking || !workspacesSvc,
                  title: !workspacesSvc ? "\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u4E0D\u652F\u6301\u7CFB\u7EDF\u76EE\u5F55\u9009\u62E9" : "\u6253\u5F00\u7CFB\u7EDF\u76EE\u5F55\u9009\u62E9\u7A97\u53E3",
                  children: picking ? "\u9009\u62E9\u4E2D\u2026" : "\u6D4F\u89C8\u2026"
                }
              )
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-foot", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => setBatchMoveOpen(false), children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "archv-btn archv-go", disabled: busy !== null, onClick: () => doBatchMove(), children: [
              busy === "__batch__" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-spin", "aria-hidden": "true" }),
              "\u786E\u8BA4\u79FB\u52A8"
            ] })
          ] })
        ] }),
        !settingsOpen && selIds.length > 0 && batchMetaOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", role: "region", "aria-label": "\u6279\u91CF\u6807\u6CE8", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
              "\u6279\u91CF\u6807\u6CE8 ",
              selIds.length,
              " \u4E2A\u4F1A\u8BDD"
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setBatchMetaOpen(false), children: "\xD7" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "mv-batch-prio", children: "\u4F18\u5148\u7EA7" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "mv-batch-prio", value: batchPrio, onChange: (e) => setBatchPrio(e.target.value), children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\uFF08\u4E0D\u4FEE\u6539\uFF09" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "1", children: "1 \xB7 \u6700\u9AD8" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "2", children: "2 \xB7 \u9AD8" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "3", children: "3 \xB7 \u6B63\u5E38" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "4", children: "4 \xB7 \u4F4E" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "5", children: "5 \xB7 \u6700\u4F4E" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "clear", children: "\u6E05\u9664\u4F18\u5148\u7EA7" })
            ] })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-foot", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => setBatchMetaOpen(false), children: "\u53D6\u6D88" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
              "button",
              {
                type: "button",
                className: "archv-btn archv-go",
                disabled: busy !== null || !batchPrio,
                onClick: () => {
                  doBatchMeta({ priority: batchPrio === "clear" ? null : Number(batchPrio) }, batchPrio === "clear" ? "\u6E05\u9664\u4F18\u5148\u7EA7" : `\u8BBE\u7F6E\u4F18\u5148\u7EA7 ${batchPrio}`);
                  setBatchPrio("");
                  setBatchMetaOpen(false);
                },
                children: [
                  busy === "__batch__" && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-spin", "aria-hidden": "true" }),
                  "\u5E94\u7528\u4F18\u5148\u7EA7"
                ]
              }
            ),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => {
              doBatchMeta({ review: true }, "\u6807\u8BB0\u5F85\u56DE\u770B");
              setBatchMetaOpen(false);
            }, children: "\u6807\u8BB0\u5F85\u56DE\u770B" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => {
              doBatchMeta({ review: false }, "\u53D6\u6D88\u5F85\u56DE\u770B");
              setBatchMetaOpen(false);
            }, children: "\u53D6\u6D88\u5F85\u56DE\u770B" })
          ] }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u300C\uFF08\u4E0D\u4FEE\u6539\uFF09\u300D\u65F6\u4E0D\u6539\u4F18\u5148\u7EA7\uFF1B\u300C\u6E05\u9664\u300D\u4E3A\u663E\u5F0F\u53D6\u6D88\u8BBE\u7F6E\uFF08\u6392\u5E8F\u56DE\u843D 3 \u6B63\u5E38\uFF09\u3002\u5907\u6CE8\u4E0E\u6807\u7B7E\u8BF7\u9010\u4F1A\u8BDD\u7F16\u8F91\u3002" })
        ] })
      ] }),
      !settingsOpen && showSessionList && topList.length === 0 && orphanSubagents.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-empty", children: query || workspaceFilter !== "all" || tagFilter ? "\u6CA1\u6709\u5339\u914D\u7684\u4F1A\u8BDD\u3002\u8BF7\u8C03\u6574\u641C\u7D22\u8BCD\u3001\u6807\u7B7E\u6216\u5DE5\u4F5C\u533A\u7B5B\u9009\u3002" : filter === "archived" ? "\u76EE\u524D\u6CA1\u6709\u5F52\u6863\u4F1A\u8BDD\u3002\u5728\u201C\u5168\u90E8\u201D\u91CC\u9009\u4E2D\u4F1A\u8BDD\u70B9\u201C\u5F52\u6863\u201D\u5373\u53EF\u6536\u7EB3\u8FDB\u6765\u3002" : filter === "active" ? "\u76EE\u524D\u6CA1\u6709\u6D3B\u52A8\u4F1A\u8BDD\u3002" : filter === "starred" ? "\u8FD8\u6CA1\u6709\u6536\u85CF\u7684\u4F1A\u8BDD\u3002\u70B9\u51FB\u4F1A\u8BDD\u5DE6\u4FA7\u7684\u661F\u6807\u5373\u53EF\u6536\u85CF\u3002" : filter === "review" ? "\u8FD8\u6CA1\u6709\u5F85\u56DE\u770B\u7684\u4F1A\u8BDD\u3002\u6253\u5F00\u4F1A\u8BDD\u884C\u4E0A\u7684\u300C\u5F85\u56DE\u770B\u300D\u5F00\u5173\u5373\u53EF\u6536\u8FDB\u6765\u3002" : filter === "empty" ? "\u6CA1\u6709\u7A7A\u767D\u4F1A\u8BDD\u3002\u65B0\u5F00\u4F1A\u8BDD\u8FD8\u6CA1\u4EA7\u751F\u5185\u5BB9\u65F6\u4F1A\u5F52\u5230\u8FD9\u91CC\uFF0C\u4FA7\u680F\u4F1A\u81EA\u52A8\u9690\u85CF\u5B83\u4EEC\u3002" : "\u6682\u65E0\u53EF\u7BA1\u7406\u7684\u4F1A\u8BDD\u3002" }) : !settingsOpen && showSessionList ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-list", role: "list", children: [
        topList.slice(0, visibleCount).map((it) => {
          if (it && it.syntheticRoot) {
            const root = String(it.syntheticRoot);
            const members = branchGroupsOf.get(root) || [];
            const open = !!openBranches[root] || branchHit(root);
            const srcTitle = dsmAuthoritativeTitles.get(root);
            return (
              // issue #18 第 2 条：合成头先前在这里提前 return，只渲染按钮与
              // 「来源：」，展开时什么都不会出现（成员列表只挂在普通卡片的
              // renderBranchGroup 上）。这里补上同一个成员渲染器——按钮、
              // 展开状态、搜索命中展开都复用分支组的既有语义。
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_react.default.Fragment, { children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-src-head", role: "listitem", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                    "button",
                    {
                      type: "button",
                      className: "dsm-kids-toggle",
                      "aria-expanded": open,
                      title: (open ? "\u6536\u8D77 " : "\u5C55\u5F00 ") + members.length + " \u4E2A\u5206\u652F\u4F1A\u8BDD\uFF08\u6765\u6E90\u4F1A\u8BDD\u4E0D\u5728\u5F53\u524D\u5217\u8868\uFF09",
                      onClick: () => toggleBranch(root),
                      children: [
                        open ? "\u25BE" : "\u25B8",
                        " ",
                        members.length,
                        " \u5206\u652F"
                      ]
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-src-name", title: root, children: "\u6765\u6E90\uFF1A" + (srcTitle || shortId(root)) })
                ] }),
                renderBranchGroup(root)
              ] }, it.sessionId)
            );
          }
          const date = fmtDate(it.createdAt);
          const expanded = openMove === it.sessionId || openTags === it.sessionId;
          return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-card" + (expanded ? " archv-card-exp" : ""), role: "listitem", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "input",
                {
                  type: "checkbox",
                  className: "archv-check",
                  checked: !!selected[it.sessionId],
                  onChange: () => toggle(it.sessionId),
                  "aria-label": "\u9009\u62E9 " + (it.title || it.sessionId)
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "archv-star" + (it.starred ? " archv-star-on" : ""),
                  "aria-pressed": !!it.starred,
                  "aria-label": (it.starred ? "\u53D6\u6D88\u6536\u85CF " : "\u6536\u85CF ") + (it.title || it.sessionId),
                  title: it.starred ? "\u53D6\u6D88\u6536\u85CF" : "\u6536\u85CF",
                  onClick: (e) => {
                    e.stopPropagation();
                    toggleStar(it);
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M12 2.5l2.9 5.9 6.6.9-4.8 4.6 1.2 6.5-5.9-3.1-5.9 3.1 1.2-6.5L2.5 9.3l6.6-.9z" }) })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                "button",
                {
                  type: "button",
                  className: "archv-review" + (it.review ? " archv-review-on" : ""),
                  "aria-pressed": !!it.review,
                  "aria-label": (it.review ? "\u53D6\u6D88\u5F85\u56DE\u770B " : "\u6807\u8BB0\u5F85\u56DE\u770B ") + (it.title || it.sessionId),
                  title: it.review ? "\u53D6\u6D88\u5F85\u56DE\u770B" : "\u6807\u8BB0\u5F85\u56DE\u770B",
                  onClick: (e) => {
                    e.stopPropagation();
                    toggleReview(it);
                  },
                  children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("svg", { viewBox: "0 0 24 24", width: "18", height: "18", "aria-hidden": "true", focusable: "false", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M6 2h12a1 1 0 0 1 1 1v19l-7-4.7L5 22V3a1 1 0 0 1 1-1z" }) })
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                "select",
                {
                  className: "archv-prio" + (Number.isInteger(it.priority) ? " archv-prio-set" : ""),
                  value: Number.isInteger(it.priority) ? String(it.priority) : "",
                  "aria-label": "\u4F18\u5148\u7EA7\uFF1A" + (it.title || it.sessionId),
                  title: "\u4F18\u5148\u7EA7\uFF081 \u6700\u9AD8 \u2192 5 \u6700\u4F4E\uFF1B\u672A\u8BBE\u7F6E\u6309 3 \u6B63\u5E38\u53C2\u4E0E\u6392\u5E8F\uFF09",
                  onClick: (e) => e.stopPropagation(),
                  onChange: (e) => {
                    e.stopPropagation();
                    setPriority(it, e.target.value);
                  },
                  children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\u2014" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "1", children: "P1" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "2", children: "P2" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "3", children: "P3" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "4", children: "P4" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "5", children: "P5" })
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-body", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-main", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-titlerow", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-name", title: it.title || "", children: it.title || "(\u65E0\u6807\u9898)" }),
                    branchBadge(it.sessionId),
                    emptyBadge(it.sessionId),
                    tagChips(it.sessionId),
                    kidsBadge(it.sessionId),
                    branchGroupBadge(it.sessionId),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-id" + (copiedId === it.sessionId ? " archv-id-copied" : ""), title: it.sessionId + "\uFF08\u70B9\u51FB\u590D\u5236\u5B8C\u6574 ID\uFF09", "aria-label": "\u590D\u5236\u4F1A\u8BDD ID " + it.sessionId, onClick: (e) => {
                      e.stopPropagation();
                      copySessionId(it.sessionId);
                    }, children: copiedId === it.sessionId ? "\u5DF2\u590D\u5236" : shortId(it.sessionId) })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-meta", children: [
                    it.archived ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-wtag archv-wgone", children: "\u5DF2\u5F52\u6863" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-wtag archv-active", children: "\u6D3B\u52A8" }),
                    workspaceTag(it),
                    date && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(import_jsx_runtime.Fragment, { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-dot", children: "\xB7" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-date", children: date })
                    ] })
                  ] })
                ] }),
                rowMenu(it)
              ] })
            ] }),
            groupByLineage && renderKids(it.sessionId, 0),
            groupByLineage && renderBranchGroup(it.sessionId),
            expanded && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", role: "region", "aria-label": "\u79FB\u52A8\u5230\u5DE5\u4F5C\u533A", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "mv-sheet-title", children: "\u79FB\u52A8\u5230\u5DE5\u4F5C\u533A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setOpenMove(null), children: "\xD7" })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-seg", role: "tablist", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", role: "tab", "aria-selected": moveMode === "existing", className: "mv-segbtn" + (moveMode === "existing" ? " mv-segbtn-on" : ""), onClick: () => setMoveMode("existing"), children: "\u5DF2\u6709\u5DE5\u4F5C\u533A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", role: "tab", "aria-selected": moveMode === "new", className: "mv-segbtn" + (moveMode === "new" ? " mv-segbtn-on" : ""), onClick: () => setMoveMode("new"), children: "\u65B0\u5EFA\u76EE\u5F55" })
              ] }),
              moveMode === "existing" ? /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "mv-target-ws", children: "\u76EE\u6807\u5DE5\u4F5C\u533A" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "mv-target-ws", value: targetWs, onChange: (e) => setTargetWs(e.target.value), children: [
                  workspaces.length === 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "", children: "\uFF08\u6682\u65E0\u5DE5\u4F5C\u533A\uFF09" }),
                  workspaces.map((w) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("option", { value: w.workspaceId, children: [
                    w.title,
                    " \xB7 ",
                    w.path
                  ] }, w.workspaceId))
                ] })
              ] }) : /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "mv-new-path", children: "\u65B0\u5DE5\u4F5C\u533A\u76EE\u5F55\u8DEF\u5F84" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-browse-row", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "input",
                    {
                      id: "mv-new-path",
                      type: "text",
                      value: newPath,
                      onChange: (e) => setNewPath(e.target.value),
                      placeholder: "\u4F8B\u5982 /Users/you/Projects/demo \u6216 ~/demo"
                    }
                  ),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                    "button",
                    {
                      type: "button",
                      className: "archv-btn",
                      onClick: pickDirectory,
                      disabled: busy !== null || picking || !workspacesSvc,
                      title: !workspacesSvc ? "\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u4E0D\u652F\u6301\u7CFB\u7EDF\u76EE\u5F55\u9009\u62E9" : "\u6253\u5F00\u7CFB\u7EDF\u76EE\u5F55\u9009\u62E9\u7A97\u53E3",
                      children: picking ? "\u9009\u62E9\u4E2D\u2026" : "\u6D4F\u89C8\u2026"
                    }
                  )
                ] })
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-foot", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => setOpenMove(null), children: "\u53D6\u6D88" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("button", { type: "button", className: "archv-btn archv-go", disabled: busy !== null, onClick: () => doMove(it), children: [
                  busy === it.sessionId && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-spin", "aria-hidden": "true" }),
                  "\u786E\u8BA4\u79FB\u52A8"
                ] })
              ] })
            ] }),
            openTags === it.sessionId && (() => {
              const cur = Array.isArray(assignments[String(it.sessionId)]) ? assignments[String(it.sessionId)] : [];
              const locked = tagBusy !== null || !tagsReady;
              return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet", role: "region", "aria-label": "\u4F1A\u8BDD\u6807\u7B7E", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-sheet-head", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { className: "mv-sheet-title", children: [
                    "\u4F1A\u8BDD\u6807\u7B7E \xB7 ",
                    it.title || shortId(it.sessionId)
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED", onClick: () => setOpenTags(null), children: "\xD7" })
                ] }),
                tagDefs.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u8FD8\u6CA1\u6709\u6807\u7B7E\uFF0C\u5728\u4E0B\u65B9\u65B0\u5EFA\u7B2C\u4E00\u4E2A\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-taglist", children: tagDefs.map((t) => {
                  const checked = cur.some((id) => String(id) === String(t.id));
                  return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "dsm-tagcheck", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked, disabled: locked, onChange: () => toggleTagFor(it.sessionId, t.id) }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-tagcheck-name", title: t.name, children: t.name })
                  ] }, String(t.id));
                }) }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-field", children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { className: "mv-field-label", htmlFor: "dsm-tag-attach-" + String(it.sessionId), children: "\u65B0\u5EFA\u6807\u7B7E\u5E76\u8D34\u4E0A" }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-browse-row", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "input",
                      {
                        id: "dsm-tag-attach-" + String(it.sessionId),
                        type: "text",
                        value: cardTagName,
                        disabled: locked,
                        maxLength: 32,
                        placeholder: "\u6807\u7B7E\u540D\uFF08\u4E0D\u80FD\u542B\u659C\u6760\uFF0C\u6700\u957F 32 \u5B57\uFF09",
                        onChange: (e) => setCardTagName(e.target.value),
                        onKeyDown: (e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            createTagAndAttach(it.sessionId);
                          }
                        }
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: locked || !cardTagName.trim(), title: locked && !tagsReady ? "\u6807\u7B7E\u6570\u636E\u672A\u80FD\u52A0\u8F7D\uFF0C\u6682\u65F6\u65E0\u6CD5\u65B0\u5EFA\u6807\u7B7E" : "\u65B0\u5EFA\u8FD9\u4E2A\u6807\u7B7E\u5E76\u7ACB\u5373\u8D34\u5230\u5F53\u524D\u4F1A\u8BDD", onClick: () => createTagAndAttach(it.sessionId), children: "\u8D34\u4E0A" })
                  ] })
                ] }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u52FE\u9009\u5373\u65F6\u751F\u6548\uFF1B\u5355\u4E2A\u4F1A\u8BDD\u7684\u6807\u7B7E\u6570\u91CF\u4EE5\u670D\u52A1\u7AEF\u4E0A\u9650\u4E3A\u51C6\uFF0C\u8D85\u65F6\u4F1A\u63D0\u793A\u5E76\u56DE\u9000\u3002" })
              ] });
            })(),
            openDetails === it.sessionId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sheet", role: "region", "aria-label": "\u4F1A\u8BDD\u8BE6\u60C5", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sheet-head", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "dtl-sheet-title", children: "\u4F1A\u8BDD\u8BE6\u60C5" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "mv-sheet-close", "aria-label": "\u5173\u95ED\u8BE6\u60C5", onClick: () => setOpenDetails(null), children: "\xD7" })
              ] }),
              detailsLoading === it.sessionId ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-skel", "aria-label": "\u52A0\u8F7D\u4E2D", children: [0, 1].map((i) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-skel-card" }, i)) }) : (() => {
                const d = details[it.sessionId];
                if (!d) return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-paths", children: "\u6682\u65E0\u8BE6\u60C5" });
                const st = d.stats || {};
                const tools = st.toolCounts ? Object.entries(st.toolCounts).sort((a, b) => b[1] - a[1]).slice(0, 10) : [];
                return /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-grid", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u78C1\u76D8\u5360\u7528" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-v", children: fmtBytes(d.sizeBytes) || "\u2014" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u8F6E\u6B21 / \u6B65\u9AA4" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dtl-v", children: [
                        st.turns ?? 0,
                        " / ",
                        st.steps ?? 0
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u7528\u6237 / \u52A9\u624B" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dtl-v", children: [
                        st.userMessages ?? 0,
                        " / ",
                        st.assistantMessages ?? 0
                      ] })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u5DE5\u5177\u8C03\u7528" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-v", children: st.toolCalls ?? 0 })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u56FE\u7247\u9644\u4EF6" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-v", children: st.attachments ?? 0 })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-cell", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-k", children: "\u521B\u5EFA / \u66F4\u65B0" }),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dtl-v", children: [
                        fmtDate(d.createdAt) || "\u2014",
                        " \xB7 ",
                        fmtDate(d.updatedAt) || "\u2014"
                      ] })
                    ] })
                  ] }),
                  tools.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u5DE5\u5177\u4F7F\u7528" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-tags", children: tools.map(([t, c]) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dtl-tag", children: [
                      t,
                      " \xD7",
                      c
                    ] }, t)) })
                  ] }),
                  st.fetches && st.fetches.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u641C\u7D22 / \u6293\u53D6" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dtl-list", children: st.fetches.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
                      f.tool,
                      f.query ? ` \u300C${f.query}\u300D` : ""
                    ] }, i)) })
                  ] }),
                  d.files && d.files.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec-t", children: [
                      "\u5199\u8FC7\u7684\u6587\u4EF6\uFF08",
                      d.files.length,
                      "\uFF09"
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("ul", { className: "dtl-list", children: d.files.map((f, i) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("li", { children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: f.path }),
                      " ",
                      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dtl-filetool", children: [
                        "(",
                        f.tool,
                        ")"
                      ] })
                    ] }, i)) })
                  ] }),
                  d.lineage && (d.lineage.parentSessionId || d.lineage.children && d.lineage.children.length > 0 || d.lineage.subagents && d.lineage.subagents.length > 0) && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u8840\u7F18" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-paths", children: [
                      d.lineage.parentSessionId && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                        "\u7236\u4F1A\u8BDD: ",
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: d.lineage.parentSessionId })
                      ] }),
                      d.lineage.children && d.lineage.children.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                        "\u5B50\u4F1A\u8BDD (",
                        d.lineage.children.length,
                        "): ",
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: d.lineage.children.join(", ") })
                      ] }),
                      d.lineage.subagents && d.lineage.subagents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { children: [
                        "\u5B50\u4EE3\u7406 (",
                        d.lineage.subagents.length,
                        "): ",
                        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("code", { children: d.lineage.subagents.join(", ") })
                      ] })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u5907\u6CE8" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                      "textarea",
                      {
                        className: "archv-note",
                        value: Object.prototype.hasOwnProperty.call(noteDrafts, it.sessionId) ? noteDrafts[it.sessionId] : it.note || "",
                        maxLength: 2e3,
                        rows: 3,
                        placeholder: "\u7ED9\u8FD9\u4E2A\u4F1A\u8BDD\u5199\u70B9\u4EC0\u4E48\uFF08\u8DDF\u968F\u4F1A\u8BDD\u6301\u4E45\u4FDD\u5B58\uFF0C\u91CD\u542F\u4E0D\u4E22\uFF09",
                        "aria-label": "\u4F1A\u8BDD\u5907\u6CE8",
                        onChange: (e) => {
                          setNoteDrafts((m) => ({ ...m, [it.sessionId]: e.target.value }));
                        }
                      }
                    ),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "mv-foot", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "button",
                        {
                          type: "button",
                          className: "archv-btn archv-go",
                          disabled: busy !== null,
                          onClick: async () => {
                            const text = Object.prototype.hasOwnProperty.call(noteDrafts, it.sessionId) ? noteDrafts[it.sessionId] : it.note || "";
                            const ok = await saveNote(it, text);
                            if (ok) setNoteDrafts((m) => {
                              const next = { ...m };
                              delete next[it.sessionId];
                              return next;
                            });
                          },
                          children: "\u4FDD\u5B58\u5907\u6CE8"
                        }
                      ),
                      Object.prototype.hasOwnProperty.call(noteDrafts, it.sessionId) && noteDrafts[it.sessionId] !== (it.note || "") && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dtl-note", children: "\u6709\u672A\u4FDD\u5B58\u7684\u4FEE\u6539" })
                    ] })
                  ] }),
                  /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-sec", children: [
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-sec-t", children: "\u5BFC\u51FA" }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dtl-export", children: [
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)(
                        "a",
                        {
                          className: "archv-btn",
                          href: `/api/session.export?sessionId=${encodeURIComponent(it.sessionId)}&includeDescendants=true`,
                          onClick: (e) => e.stopPropagation(),
                          style: zipOk ? void 0 : { pointerEvents: "none", opacity: 0.45 },
                          title: zipOk ? "\u542B\u5B50\u4F1A\u8BDD\u4E0E\u9644\u4EF6\uFF0C\u7531 DSH \u63D0\u4F9B" : "\u5F53\u524D\u6301\u4E45\u5316\u540E\u7AEF\u4E0D\u652F\u6301\u539F\u59CB\u65E5\u5FD7\u5BFC\u51FA",
                          children: "\u4E0B\u8F7D\u539F\u59CB\u65E5\u5FD7 (ZIP)"
                        }
                      ),
                      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: mdBusy === it.sessionId, onClick: () => exportMarkdown(it), children: mdBusy === it.sessionId ? "\u751F\u6210\u4E2D\u2026" : "\u5BFC\u51FA Markdown" })
                    ] }),
                    /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "ZIP \u542B\u5B50\u4F1A\u8BDD\u4E0E\u9644\u4EF6\uFF0C\u7531 DSH \u63D0\u4F9B \xB7 Markdown \u4E3A\u672C\u63D2\u4EF6\u751F\u6210\u7684\u53EF\u8BFB\u5BF9\u8BDD\u8BB0\u5F55" })
                  ] })
                ] });
              })()
            ] })
          ] }, it.sessionId);
        }),
        groupByLineage && orphanSubagents.length > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-card dsm-orphan-card", role: "listitem", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-row", children: /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-body", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-main", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-titlerow", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
                "button",
                {
                  type: "button",
                  className: "dsm-kids-toggle",
                  "aria-expanded": orphanOpen,
                  title: (orphanOpen ? "\u6536\u8D77 " : "\u5C55\u5F00 ") + orphanSubagents.length + " \u4E2A\u672A\u5F52\u5C5E\u7684\u5B50\u4EE3\u7406\u4F1A\u8BDD",
                  onClick: () => setOpenOrphans(!openOrphans),
                  children: [
                    orphanOpen ? "\u25BE" : "\u25B8",
                    " ",
                    orphanSubagents.length,
                    " \u5B50\u4EE3\u7406"
                  ]
                }
              ),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-name", children: "\u672A\u5F52\u5C5E\u7684\u5B50\u4EE3\u7406\u4F1A\u8BDD" })
            ] }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-meta", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-wtag archv-wgone", children: "\u7236\u4F1A\u8BDD\u4E0D\u5728\u5F53\u524D\u5217\u8868" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-dot", children: "\xB7" }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "archv-date", children: "\u4E0D\u518D\u6DF7\u8FDB\u4E0A\u9762\u7684\u4F1A\u8BDD\u5217\u8868\uFF1B\u5C55\u5F00\u540E\u53EF\u6253\u5F00 / \u5F52\u6863 / \u5220\u9664" })
            ] })
          ] }) }) }),
          orphanOpen && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-kids", "aria-label": "\u672A\u5F52\u5C5E\u5B50\u4EE3\u7406\u4F1A\u8BDD", children: orphanSubagents.map((k) => {
            const li = lineage[String(k.sessionId)];
            return /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-kid", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-kid-row", children: [
              /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-kid-name", title: k.title || k.sessionId, children: k.title || "(\u65E0\u6807\u9898)" }),
              emptyBadge(k.sessionId),
              tagChips(k.sessionId),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-meta", children: [
                k.archived ? "\u5DF2\u5F52\u6863" : "\u6D3B\u52A8",
                fmtDate(k.createdAt) ? ` \xB7 ${fmtDate(k.createdAt)}` : ""
              ] }),
              /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-kid-acts", children: [
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, title: "\u5207\u6362\u5230\u8FD9\u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF08\u8BBE\u7F6E\u9762\u677F\u6321\u7740\u4F1A\u8BDD\u533A\uFF0C\u5173\u6389\u5373\u53EF\u770B\u5230\uFF09", onClick: async () => {
                  const name = k.title || String(k.sessionId).slice(0, 8) + "\u2026";
                  const res = await dsmOpenSessionById(k.sessionId, li && li.parentSession || null);
                  const msg = openSubagentToast(res, name, "panel");
                  showToast(msg.text, msg.kind);
                }, children: "\u6253\u5F00" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => act(k.archived ? "restore" : "archive", k), children: k.archived ? "\u6062\u590D" : "\u5F52\u6863" }),
                /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: busy !== null, title: "\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D", onClick: () => setDelTarget(k), children: "\u5220\u9664" })
              ] })
            ] }) }, k.sessionId);
          }) })
        ] }),
        topList.length > visibleCount && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-loadmore", children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)(
          "button",
          {
            type: "button",
            className: "archv-btn",
            onClick: () => setVisibleCount((n) => n + DSM_PAGE_SIZE),
            children: [
              "\u518D\u663E\u793A ",
              Math.min(DSM_PAGE_SIZE, topList.length - visibleCount),
              " \u4E2A\uFF08\u8FD8\u6709 ",
              topList.length - visibleCount,
              " \u4E2A\uFF09"
            ]
          }
        ) })
      ] }) : null
    ] }),
    toast && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "archv-status" + (toast.kind === "err" ? " archv-status-err" : "") + (String(toast.msg).length > 28 ? " archv-status-long" : ""), role: "status", title: "\u70B9\u51FB\u5173\u95ED", onClick: () => setToast(null), children: toast.msg }),
    delTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dlg-backdrop", onClick: () => setDelTarget(null), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: dialogRef, className: "dlg", role: "alertdialog", "aria-modal": "true", "aria-label": "\u5220\u9664\u4F1A\u8BDD", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { className: "dlg-title", children: "\u5220\u9664\u4F1A\u8BDD" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("p", { className: "dlg-text", children: [
        "\u786E\u8BA4\u5220\u9664\u300C",
        delTarget.title || delTarget.sessionId,
        "\u300D\uFF1F\u5C06\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u672C\u9875\u5E95\u90E8\u300C\u56DE\u6536\u7AD9\u300D\u4E2D\u6062\u590D\u6216\u5F7B\u5E95\u5220\u9664\u3002"
      ] }),
      delCascadeCount > 0 && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("label", { className: "dlg-check", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("input", { type: "checkbox", checked: cascadeSub, disabled: busy !== null, onChange: (e) => setCascadeSub(e.target.checked) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { children: [
          "\u540C\u65F6\u5220\u9664\u5B83\u7684 ",
          delCascadeCount,
          " \u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD\uFF08\u5B50\u4EE3\u7406\u751F\u547D\u5468\u671F\u8DDF\u968F\u7236\u4F1A\u8BDD\uFF09\u3002\u53D6\u6D88\u52FE\u9009\u5219\u4FDD\u7559\uFF0C\u5B83\u4EEC\u4F1A\u6536\u8FDB\u300C\u672A\u5F52\u5C5E\u7684\u5B50\u4EE3\u7406\u4F1A\u8BDD\u300D\u5361\u7247\uFF0C\u4ECD\u53EF\u5355\u72EC\u5904\u7406\u3002"
        ] })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dlg-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: busy !== null, onClick: () => setDelTarget(null), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: busy !== null, onClick: doDeleteConfirmed, children: "\u79FB\u5165\u56DE\u6536\u7AD9" })
      ] })
    ] }) }),
    !settingsOpen && filter === "trash" && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("section", { className: "dsm-trash", "aria-label": "\u56DE\u6536\u7AD9", children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-trash-h", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("h3", { children: "\u56DE\u6536\u7AD9" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-trash-count", children: trash.length ? `\uFF08${trash.length} \u4E2A\u5F85\u6E05\u7406\uFF09` : "\uFF08\u7A7A\uFF09" })
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-tools", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { htmlFor: "dsm-retention", children: "\u81EA\u52A8\u6E05\u7406" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("select", { id: "dsm-retention", value: trashSettings.retentionDays || 0, disabled: trashBusy !== null, onChange: (e) => updateRetention(e.target.value), children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "0", children: "\u4E0D\u81EA\u52A8\u6E05\u7406" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "7", children: "\u4FDD\u7559 7 \u5929" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "30", children: "\u4FDD\u7559 30 \u5929" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("option", { value: "90", children: "\u4FDD\u7559 90 \u5929" })
          ] })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "\u6570\u636E\u68C0\u67E5" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: trashBusy !== null, onClick: verifyTrash, children: trashBusy === "__verify" ? "\u6821\u9A8C\u4E2D\u2026" : "\u6821\u9A8C\u65E5\u5FD7\u5B8C\u6574\u6027" })
        ] }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "sess-field", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("label", { children: "\u6C38\u4E45\u6E05\u7406" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: trashBusy !== null || !trash.length || !canPurge.available, "aria-disabled": !canPurge.available, title: !canPurge.available ? canPurge.reason : "\u7269\u7406\u5220\u9664\u8FD9\u4E9B\u65E5\u5FD7\uFF0C\u91CA\u653E\u78C1\u76D8\u7A7A\u95F4", onClick: () => setPurgeTarget("__all"), children: "\u6E05\u7A7A\u56DE\u6536\u7AD9" })
        ] })
      ] }),
      !canPurge.available && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "archv-empty", role: "status", children: [
        canPurge.reason,
        "\u3002\u56DE\u6536\u7AD9\u6761\u76EE\u4F1A\u4E00\u76F4\u4FDD\u7559\uFF0C\u53EF\u968F\u65F6\u6062\u590D\uFF1B\u5F53\u524D DSH \u7248\u672C\u4E0B\u79FB\u5165\u56DE\u6536\u7AD9",
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("b", { children: "\u4E0D\u4F1A\u91CA\u653E\u78C1\u76D8\u7A7A\u95F4" }),
        "\uFF0C\u4F1A\u8BDD\u65E5\u5FD7\u4ECD\u5B8C\u6574\u4FDD\u7559\u5728\u539F\u5DE5\u4F5C\u533A\u76EE\u5F55\u3002"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dtl-note", children: "\u56DE\u6536\u7AD9\u662F\u8F6F\u5220\u9664\uFF1A\u65E5\u5FD7\u4ECD\u7559\u5728\u539F\u5DE5\u4F5C\u533A\u76EE\u5F55\uFF0C\u300C\u5F7B\u5E95\u5220\u9664\u300D\u624D\u662F\u771F\u6B63\u91CA\u653E\u78C1\u76D8\u7A7A\u95F4\u7684\u4E00\u6B65\uFF08\u5F53\u524D\u7248\u672C\u672A\u652F\u6301\u65F6\u4F1A\u4FDD\u6301\u7981\u7528\uFF09\u3002" }),
      trashCheck && /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: trashCheck.missing ? "archv-err" : "archv-empty", role: "status", children: [
        "\u6821\u9A8C\u5B8C\u6210\uFF1A",
        trashCheck.healthy,
        " \u6761\u6B63\u5E38\uFF0C",
        trashCheck.missing,
        " \u6761\u65E5\u5FD7\u7F3A\u5931\uFF0C",
        trashCheck.unverified || 0,
        " \u6761\u65E0\u6CD5\u76F4\u63A5\u6838\u9A8C\u3002"
      ] }),
      trash.length === 0 ? /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-trash-empty", children: "\u56DE\u6536\u7AD9\u4E3A\u7A7A\u3002\u5220\u9664\u7684\u4F1A\u8BDD\u4F1A\u5148\u8FDB\u5165\u8FD9\u91CC\uFF0C\u53EF\u6062\u590D\u6216\u5F7B\u5E95\u5220\u9664\u3002" }) : /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dsm-trash-list", children: trash.map((t) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dsm-trash-row", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-trash-name", title: t.sessionId, children: t.title || t.sessionId }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { className: "dsm-trash-date", children: fmtDate(t.deletedAt) }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("span", { className: "dsm-trash-actions", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", disabled: trashBusy !== null || !canRestoreTrash.available, title: !canRestoreTrash.available ? canRestoreTrash.reason : "\u6062\u590D\u5230\u5220\u9664\u524D\u7684\u4F4D\u7F6E\u4E0E\u5F52\u6863\u72B6\u6001", onClick: () => restoreTrash(t.sessionId), children: "\u6062\u590D" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", disabled: trashBusy !== null || !canPurge.available, title: !canPurge.available ? canPurge.reason : void 0, onClick: () => setPurgeTarget(t.sessionId), children: "\u5F7B\u5E95\u5220\u9664" })
        ] })
      ] }, t.sessionId)) })
    ] }),
    purgeTarget && /* @__PURE__ */ (0, import_jsx_runtime.jsx)("div", { className: "dlg-backdrop", onClick: () => setPurgeTarget(null), children: /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { ref: dialogRef, className: "dlg", role: "alertdialog", "aria-modal": "true", "aria-labelledby": "dsm-purge-title", onClick: (e) => e.stopPropagation(), children: [
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("h3", { id: "dsm-purge-title", className: "dlg-title", children: [
        "\u6C38\u4E45\u5220\u9664",
        purgeTarget === "__all" ? "\u5168\u90E8\u56DE\u6536\u7AD9\u4F1A\u8BDD" : "\u8FD9\u4E2A\u4F1A\u8BDD",
        "\uFF1F"
      ] }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsx)("p", { className: "dlg-text", children: "\u6B64\u64CD\u4F5C\u4F1A\u7269\u7406\u5220\u9664\u65E5\u5FD7\u5E76\u91CA\u653E\u78C1\u76D8\u7A7A\u95F4\uFF0C\u65E0\u6CD5\u6062\u590D\u3002\u5F52\u6863\u3001\u7B5B\u9009\u548C\u91CD\u65B0\u5B89\u88C5\u63D2\u4EF6\u90FD\u4E0D\u80FD\u627E\u56DE\u8FD9\u4E9B\u6570\u636E\u3002" }),
      /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("div", { className: "dlg-actions", children: [
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn", onClick: () => setPurgeTarget(null), children: "\u53D6\u6D88" }),
        /* @__PURE__ */ (0, import_jsx_runtime.jsx)("button", { type: "button", className: "archv-btn archv-del", onClick: () => {
          const target = purgeTarget;
          setPurgeTarget(null);
          target === "__all" ? purgeAllTrash() : purgeTrash(target);
        }, children: "\u786E\u8BA4\u6C38\u4E45\u5220\u9664" })
      ] })
    ] }) })
  ] });
}
var SIDEBAR_AUG_CSS = `
.dsm-backdrop{position:fixed;inset:0;z-index:2147483600;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px}
.dsm-dlg{width:min(420px,92vw);background:var(--dsw-alias-bg-layer-2);border:1px solid var(--dsw-alias-border-l3);border-radius:14px;padding:18px;box-shadow:0 16px 48px rgb(0 0 0/.28);display:flex;flex-direction:column;gap:12px}
.dsm-title{font-size:15px;font-weight:650;color:var(--dsw-alias-label-primary);margin:0}
.dsm-text{font-size:13px;line-height:1.6;color:var(--dsw-alias-label-secondary);margin:0;word-break:break-all}
.dsm-body{display:flex;flex-direction:column;gap:4px;max-height:280px;overflow:auto}
.dsm-loading,.dsm-empty{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:4px 2px}
.dsm-err{font-size:12px;color:var(--dsw-alias-state-error-primary);padding:4px 2px}
.dsm-opt{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;padding:9px 11px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-primary);border-radius:9px;font-size:12.5px;cursor:pointer;text-align:left}
.dsm-opt:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover);border-color:var(--dsw-alias-border-l4)}
.dsm-opt:disabled{opacity:.55;cursor:default}
.dsm-opt-cur{border-color:color-mix(in srgb,var(--dsw-alias-state-business-primary) 45%,transparent);color:var(--dsw-alias-state-business-primary)}
.dsm-opt-name{font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:1;min-width:0}
.dsm-opt-sub{font-size:11px;color:var(--dsw-alias-label-tertiary);white-space:nowrap;flex:none;margin-left:8px}
.dsm-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:2px}
.dsm-btn{appearance:none;min-height:32px;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-subtle);color:var(--dsw-alias-label-secondary);border-radius:9px;font-size:12px;font-weight:500;cursor:pointer}
.dsm-btn:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsm-del{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 45%,transparent)}
.dsm-del:hover{background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 10%,transparent);color:var(--dsw-alias-state-error-primary)}
.dsm-toast{position:fixed;bottom:20px;left:50%;transform:translateX(-50%);z-index:2147483601;background:Canvas;color:CanvasText;border:1px solid color-mix(in srgb,CanvasText 25%,transparent);padding:9px 16px;border-radius:999px;font-size:12px;box-shadow:0 8px 24px rgb(0 0 0/.25);max-width:min(92vw,460px);cursor:pointer}
.dsm-toast-long{border-radius:14px;text-align:left;line-height:18px}
.dsm-toast-err{background:#4A1D1D;color:#FFD9D9;border:1px solid var(--dsw-alias-state-error-primary)}
.dsm-sub{position:fixed;z-index:1100;box-sizing:border-box;min-width:190px;max-width:320px;padding:4px;display:flex;flex-direction:column;gap:0;background:var(--dsw-specific-menu);backdrop-filter:var(--dsw-menu-backdrop-filter,blur(40px) saturate(150%));border:1px solid var(--dsw-alias-border-inverted);border-radius:12px;box-shadow:var(--dsw-shadow-lv3)}
.dsm-sub-loading,.dsm-sub-empty{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:6px 10px}
.dsm-sub-err{font-size:12px;color:var(--dsw-alias-state-error-primary);padding:6px 10px}
.dsm-sub-item{display:flex;align-items:center;gap:8px;width:100%;min-height:36px;padding:6px 10px;border:none;border-radius:8px;background:transparent;cursor:pointer;font-size:13px;line-height:18px;color:var(--dsw-alias-label-primary);text-align:left}
.dsm-sub-item:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover)}
.dsm-sub-item:disabled{opacity:.5;cursor:default}
.dsm-sub-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-sub-cur{font-size:11px;color:var(--dsw-alias-state-business-primary);flex:none;margin-left:8px}
.dsm-dot{position:absolute;left:6px;top:50%;transform:translateY(-50%);width:8px;height:8px;border-radius:50%;box-sizing:border-box;cursor:pointer;pointer-events:auto;z-index:1}
.dsm-dot-unread-manual{background:var(--dsw-alias-state-business-primary)}
.dsm-dot-waiting{background:var(--dsw-alias-state-warn-primary,#F59E0B)}
.dsm-dot-unread{background:var(--dsw-alias-state-success-primary)}
.dsm-drag-source{opacity:.48}
.dsm-drop-target{position:relative;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent)!important;outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px;border-radius:8px}
.dsm-drop-target::after{content:'\u79FB\u52A8\u5230\u8FD9\u91CC';position:absolute;right:8px;top:50%;transform:translateY(-50%);padding:1px 6px;border-radius:4px;background:var(--dsw-alias-state-business-primary);color:var(--dsw-alias-label-inverted);font-size:10px;font-weight:600;line-height:16px;pointer-events:none}
.dsm-drag-busy{cursor:progress!important}
.dsm-trash{margin-top:18px;border-top:1px solid var(--dsw-alias-border-l2);padding-top:14px}
.dsm-trash-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:8px}
.dsm-trash-h h3{font-size:13px;font-weight:600;color:var(--dsw-alias-label-primary);margin:0}
.dsm-trash-count{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dsm-trash-list{display:flex;flex-direction:column;gap:6px;max-height:260px;overflow:auto}
.dsm-trash-row{display:flex;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-fill-elevated)}
.dsm-trash-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--dsw-alias-label-primary)}
.dsm-trash-date{font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;white-space:nowrap}
.dsm-trash-actions{display:flex;gap:6px;flex:none}.dsm-trash-actions .archv-btn{min-width:72px}
.dsm-trash-empty{font-size:12px;color:var(--dsw-alias-label-tertiary);padding:6px 2px}
.dsm-storage-sum{font-size:12px;color:var(--dsw-alias-label-secondary);margin-bottom:10px}
.dsm-storage-list{display:flex;flex-direction:column;gap:6px}
.dsm-storage-row{display:flex;align-items:center;gap:10px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:9px;background:var(--dsw-alias-fill-elevated)}
.dsm-storage-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;color:var(--dsw-alias-label-primary)}
/* v3.18.0\uFF1A\u9876\u90E8\u7EDF\u4E00\u5BFC\u822A\uFF08\u5168\u90E8 / \u6D3B\u52A8 / \u5DF2\u5F52\u6863 / \u8BBE\u7F6E / \u56DE\u6536\u7AD9\uFF09\u3002
   \u53C2\u8003\u6837\u5F0F\uFF1A\u4E00\u6761\u5706\u89D2\u5BB9\u5668\uFF0C\u9009\u4E2D\u9879 = \u80F6\u56CA\u5E95\u8272 + \u5E95\u90E8\u8272\u6761\uFF0C\u7D27\u51D1\u9760\u5DE6\u3001\u4E0D\u6491\u6EE1\u3002 */
/* v3.18.1\uFF1A\u6309 ofm \u63D2\u4EF6\u7684\u5BFC\u822A\u5916\u89C2\u91CD\u505A\u3002\u5B83\u7684\u5173\u952E\u662F**\u4E24\u7EA7**\u7ED3\u6784\u2014\u2014
   \u5916\u5C42\u662F\u4E00\u5F20\u6BDB\u73BB\u7483\u5361\u7247\uFF08blur + saturate + \u5927\u9634\u5F71 + \u5185\u9AD8\u5149\uFF09\uFF0C\u5185\u5C42\u624D\u662F\u5206\u6BB5\u5BB9\u5668\u3002
   \u53EA\u505A\u5185\u5C42\u7684\u8BDD\uFF0C\u5728\u5BBF\u4E3B\u7684\u534A\u900F\u660E\u9762\u677F\u4E0A\u5C31\u53EA\u5269\u4E00\u5708\u7EC6\u8FB9\u6846\uFF0C\u663E\u5F97\u5E73\u3001\u548C\u522B\u5904\u4E0D\u642D\u3002 */
/* \u4E0D\u7528 sticky\uFF1A\u672C\u9762\u677F\u4E0D\u4E00\u5B9A\u662F\u6700\u5916\u5C42\u6EDA\u52A8\u5BB9\u5668\uFF0C\u5438\u9876\u4F1A\u76D6\u4F4F\u6807\u9898\u4E14\u65E0\u53EF\u9884\u671F\u6536\u76CA\u3002 */
.dsm-navwrap{position:relative;margin:0 0 12px;padding:8px;
  border-radius:16px;
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 82%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 62%,transparent);
  backdrop-filter:blur(20px) saturate(160%);
  -webkit-backdrop-filter:blur(20px) saturate(160%);
  box-shadow:inset 0 1px 0 rgb(255 255 255 / 7%),0 8px 26px rgb(0 0 0 / 10%)}
.dsm-nav{position:relative;display:flex;flex-wrap:wrap;align-items:center;gap:2px;
  width:fit-content;max-width:100%;padding:3px;border-radius:13px;
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 80%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-1) 62%,transparent);
  box-shadow:inset 0 1px 2px rgb(0 0 0 / 4%)}
.dsm-navglider{position:absolute;top:0;left:0;border-radius:10px;pointer-events:none;
  background:linear-gradient(150deg,color-mix(in srgb,var(--dsw-alias-bg-layer-3) 92%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent));
  box-shadow:0 3px 10px rgb(0 0 0 / 14%),inset 0 1px 0 rgb(255 255 255 / 9%);
  transition:transform .34s cubic-bezier(.22,.61,.36,1),width .34s cubic-bezier(.22,.61,.36,1),height .34s cubic-bezier(.22,.61,.36,1)}
@media (prefers-reduced-motion:reduce){.dsm-navglider{transition:none}}
.dsm-navtab{position:relative;z-index:1;appearance:none;display:inline-flex;align-items:baseline;gap:6px;
  flex:none;padding:6px 13px;border:0;border-radius:10px;background:transparent;
  color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12px;font-weight:600;
  white-space:nowrap;cursor:pointer;transition:color .2s ease}
.dsm-navtab:hover{color:var(--dsw-alias-label-primary)}
.dsm-navtab-on{color:var(--dsw-alias-label-primary)}
/* \u5E95\u90E8\u8272\u6761\uFF1A\u4E0E\u53C2\u8003\u5B9E\u73B0\u540C\u6B3E\uFF0C\u9009\u4E2D\u9879\u7684\u89C6\u89C9\u4E3B\u7EBF\u3002 */
.dsm-navtab-on::after{content:'';position:absolute;left:13px;right:13px;bottom:2px;height:2px;border-radius:2px;
  background:var(--dsw-alias-state-business-primary);opacity:.85;
  transition:opacity .18s cubic-bezier(.32,.72,0,1)}
.dsm-navtab-num{font-variant-numeric:tabular-nums;font-weight:600;font-size:11px;
  color:var(--dsw-alias-label-tertiary)}
.dsm-navtab-on .dsm-navtab-num{color:var(--dsw-alias-label-secondary)}
.dsm-navtab:focus-visible{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:1px}
/* v3.18.2\uFF1A\u8BBE\u7F6E\u9875\u73B0\u5728\u662F\u300C\u5E73\u94FA\u5206\u533A\u300D\u800C\u4E0D\u662F\u4E24\u5C42\u5BFC\u822A\uFF0C\u6BCF\u533A\u4E00\u4E2A\u6807\u9898\u3002 */
.dsm-settings-section{display:flex;flex-direction:column;gap:8px;min-width:0;
  padding:12px;border-radius:12px;
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 78%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 42%,transparent)}
/* v3.18.3\uFF1A\u8BBE\u7F6E\u9875\u5185\u90E8\u7684\u5C0F\u5BFC\u822A\uFF08\u72EC\u7ACB\u4E8E\u9876\u90E8\u5BFC\u822A\uFF09\uFF0C\u4E0E\u9876\u90E8\u540C\u6B3E\u5F0F\u3002 */
/* v3.19.0\uFF1A\u9876\u680F\u300C\u66F4\u591A \u25BE\u300D\u4E0B\u62C9\uFF08\u5F85\u56DE\u770B / \u7A7A\u767D / \u56DE\u6536\u7AD9\uFF09\u3002
   \u7528\u7EDD\u5BF9\u5B9A\u4F4D\u6302\u5728\u5BFC\u822A\u53F3\u7AEF\u4E0B\u65B9\uFF0C\u70B9\u5916\u90E8\u5173\u95ED\u7531 document \u76D1\u542C\u8D1F\u8D23\u3002 */
.dsm-more{position:absolute;top:calc(100% + 6px);right:0;z-index:40;min-width:168px;
  display:flex;flex-direction:column;gap:2px;padding:5px;border-radius:12px;
  border:1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 85%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 94%,transparent);
  backdrop-filter:blur(18px) saturate(160%);
  box-shadow:0 10px 30px rgb(0 0 0 / 22%),inset 0 1px 0 rgb(255 255 255 / 7%)}
.dsm-more-item{appearance:none;display:flex;align-items:center;justify-content:space-between;gap:14px;
  padding:7px 10px;border:0;border-radius:8px;background:transparent;
  color:var(--dsw-alias-label-secondary);font-family:inherit;font-size:12.5px;
  text-align:left;cursor:pointer;white-space:nowrap}
.dsm-more-item:hover{background:var(--dsw-alias-interactive-bg-hover);color:var(--dsw-alias-label-primary)}
.dsm-more-on{color:var(--dsw-alias-label-primary);font-weight:600}
.dsm-more-num{font-variant-numeric:tabular-nums;font-size:11px;color:var(--dsw-alias-label-tertiary)}
.dsm-subnav{margin:0 0 4px}
/* v3.18.4\uFF1A\u5206\u533A\u5185\u4E0D\u518D\u6709\u300C\u70B9\u51FB\u5C55\u5F00\u300D\u6309\u94AE\uFF0C\u9762\u677F\u76F4\u63A5\u94FA\u5F00\uFF1B\u5360\u4F4D\u5757\u53EA\u8D1F\u8D23\u7559\u767D\u3002 */
.dsm-panel-open{display:none}
.dsm-settings-h{margin:0;font-size:12px;font-weight:700;letter-spacing:.02em;color:var(--dsw-alias-label-secondary)}
.dsm-loadmore{display:flex;justify-content:center;padding:12px 0 4px}
  color:var(--dsw-alias-label-secondary)}
.dsm-filter-links{flex-wrap:wrap}
.dsm-storage-bar{flex:0 0 96px;height:6px;border-radius:999px;background:var(--dsw-alias-fill-subtle);overflow:hidden}
.dsm-storage-fill{display:block;height:100%;border-radius:999px;background:var(--dsw-alias-state-business-primary)}
.dsm-storage-size{font-size:12px;color:var(--dsw-alias-label-secondary);flex:none;white-space:nowrap}
.dsm-storage-count{font-size:11px;color:var(--dsw-alias-label-tertiary);flex:none;white-space:nowrap;max-width:32%;overflow:hidden;text-overflow:ellipsis}
.maint-bar{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:10px 14px;margin:0 0 8px}
.maint-group{display:flex;align-items:center;gap:10px;flex-wrap:wrap;min-width:0}
.maint-right{display:flex;flex-direction:column;align-items:stretch;gap:8px;min-width:104px}
/* v3.17.0\uFF1A\u9762\u677F\u5185\u8BBE\u7F6E\u3002\u9876\u90E8\u53EA\u7559\u4E00\u4E2A\u300C\u2699 \u8BBE\u7F6E\u300D\u6309\u94AE\uFF1B\u70B9\u5F00\u540E\u662F**\u72EC\u7ACB\u6574\u9875**
   \uFF08.dsm-settings-page\uFF09\uFF0C\u9876\u90E8\u4E00\u6761\u5206\u7EC4\u5BFC\u822A\uFF0C\u6BCF\u9875\u53EA\u6E32\u67D3\u81EA\u5DF1\u90A3\u7EC4\u5185\u5BB9\u3002
   \u4E0E\u53C2\u8003\u5B9E\u73B0\uFF08ofm \u63D2\u4EF6\uFF09\u540C\u6784\uFF1A\u5BFC\u822A\u662F role=tablist\uFF0C\u5185\u5BB9\u662F\u6574\u5757\u5207\u6362\uFF0C\u4E0D\u662F\u6298\u53E0\u3002 */
.dsm-settings-page{display:flex;flex-direction:column;gap:14px;min-width:0;animation:dsm-page-in .2s cubic-bezier(.16,1,.3,1)}
@keyframes dsm-page-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.dsm-settings-page{animation:none}}
/* \u5BFC\u822A\u6761\uFF1A\u5206\u6BB5\u63A7\u4EF6 + \u6ED1\u5757\u6307\u793A\u5668\uFF08\u4E0E ofm \u63D2\u4EF6\u7684\u8BBE\u7F6E\u9875\u540C\u4E00\u5957\u505A\u6CD5\uFF09\u3002
   \u6ED1\u5757\u7528\u7EDD\u5BF9\u5B9A\u4F4D + transform \u79FB\u52A8\uFF0C\u5207\u6362\u65F6\u662F\u6A2A\u5411\u6ED1\u52A8\u800C\u4E0D\u662F\u95EA\u4E00\u4E0B\u3002 */

.dsm-settings-tools{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0;padding:10px 12px;
  border-radius:11px;border:1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 85%,transparent);
  background:color-mix(in srgb,var(--dsw-alias-bg-layer-2) 55%,transparent)}
.dsm-settings-tools .maint-group{flex-wrap:wrap;gap:8px}
.dsm-settings-tools:empty{display:none}
.maint-right .archv-btn{white-space:nowrap}
@media (max-width:640px){.maint-bar{display:flex;flex-direction:column;align-items:stretch}.maint-right{flex-direction:row;flex-wrap:wrap;justify-content:flex-start}}
.maint-note{font-size:11px;color:var(--dsw-alias-label-tertiary)}
.mv-sheet-actions{display:flex;align-items:center;gap:6px}
.aa-check{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--dsw-alias-label-secondary);cursor:pointer}
.aa-check input{width:15px;height:15px;accent-color:var(--dsw-alias-state-business-primary);cursor:pointer;flex:none}
/* ---- \u8840\u7F18\u5206\u5C42\u62AB\u9732\uFF08issue #6\uFF09\uFF1A\u884C\u5185\u5FBD\u6807 ---- */
.dsm-lineage-pick{display:flex;flex-direction:column;gap:6px;margin:8px 0}
.dsm-lineage-pick-btn{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px 10px;border:1px solid var(--dsw-alias-border-l2,rgba(127,127,127,.3));border-radius:8px;background:transparent;color:inherit;cursor:pointer;font-size:12px;text-align:left}
.dsm-lineage-pick-btn:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsm-lineage-sum{font-size:12px;opacity:.75;margin:6px 0;display:flex;align-items:center;gap:6px;overflow:hidden}
.dsm-lineage-tree{display:flex;flex-direction:column;gap:2px;margin:8px 0;max-height:340px;overflow:auto}
.dsm-lineage-row{display:flex;align-items:center;gap:8px;padding:5px 8px;border-radius:8px;font-size:12px;min-height:28px}
.dsm-lineage-row:hover{background:var(--dsw-alias-interactive-bg-hover,rgba(127,127,127,.08))}
.dsm-lineage-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-lineage-kids,.dsm-lineage-size{font-size:11px;opacity:.65;white-space:nowrap}
.dsm-lineage-livechip{font-size:10px;padding:1px 6px;border-radius:999px;background:rgba(234,179,8,.18);color:#A16207;white-space:nowrap}
.dsm-lineage-acts{display:flex;gap:4px}
.dsm-kids-badge{appearance:none;display:inline-flex;align-items:center;gap:3px;margin-left:auto;padding:1px 7px;border:none;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 10%,transparent);color:var(--dsw-alias-state-business-primary);font-size:10px;font-weight:600;line-height:15px;cursor:pointer;flex:none;pointer-events:auto}
.dsm-subs{display:flex;flex-direction:column;gap:2px;padding:2px 0 6px 26px;pointer-events:auto}
.dsm-sub-row{display:flex;align-items:center;gap:8px;min-height:24px;padding-right:6px;border-radius:7px;font-size:11.5px;color:var(--dsw-alias-label-secondary);position:relative}
.dsm-sub-row::before{content:'';position:absolute;left:0;top:0;bottom:0;width:1px;background:var(--dsw-alias-border-l2)}
.dsm-sub-row:hover{background:var(--dsw-alias-interactive-bg-hover);cursor:pointer}
.dsm-sub-row:hover .dsm-sub-name{color:var(--dsw-alias-label-primary)}
.dsm-sub-name{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.dsm-sub-meta{flex:none;font-size:10.5px;opacity:.8}
.dsm-sub-live .dsm-sub-meta{color:var(--dsw-alias-state-warning-primary);opacity:1;font-weight:600}
.dsm-sub-acts{display:none;align-items:center;gap:4px;flex:none}
.dsm-sub-row:hover .dsm-sub-acts,.dsm-sub-row:focus-within .dsm-sub-acts{display:inline-flex}
.dsm-sub-btn{appearance:none;border:1px solid var(--dsw-alias-border-l2);background:var(--dsw-alias-fill-elevated);color:var(--dsw-alias-label-secondary);border-radius:6px;padding:1px 6px;font:inherit;font-size:10.5px;line-height:16px;cursor:pointer}
.dsm-sub-btn:hover{color:var(--dsw-alias-label-primary);border-color:var(--dsw-alias-border-l3)}
.dsm-sub-btn-danger{color:var(--dsw-alias-state-error-primary);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 40%,transparent)}
.dsm-sub-note{font-size:11px;color:var(--dsw-alias-label-tertiary);padding:2px 0}
.dsm-kids-badge:hover{background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 18%,transparent)}
/* v3.14.0 \u540E\u53F0\u4EFB\u52A1\u5C0F\u4E09\u89D2\uFF1A\u5E38\u9A7B\u663E\u793A\uFF08\u5B83\u5C31\u662F\u300C\u8FD9\u4E2A\u4F1A\u8BDD\u8FD8\u6709\u6D3B\u513F\u5728\u8DD1\u300D\u7684\u552F\u4E00\u63D0\u793A\uFF09\uFF0C
   \u6240\u4EE5\u4E0D\u5403 .dsm-kids-badge \u90A3\u5957\u300C\u60AC\u505C\u624D\u51FA\u73B0\u300D\u7684\u663E\u9690\u89C4\u5219\uFF0C\u4E5F\u4E0D\u62A2 margin-left:auto
   \u2014\u2014\u5B83\u5728\u72B6\u6001\u70B9\u4E4B\u540E\u3001\u6807\u9898\u4E4B\u524D\uFF0C\u5BBD\u5EA6\u53EA\u5360\u4E00\u4E2A\u4E09\u89D2\u52A0\u6570\u5B57\u3002 */
.dsm-jobs-badge{appearance:none;display:inline-flex;align-items:center;flex:none;pointer-events:auto;margin:0 2px 0 0;padding:0 4px;border:none;border-radius:6px;background:transparent;color:var(--dsw-alias-state-warn-primary,#EAB308);font:inherit;font-size:10px;font-weight:700;line-height:15px;letter-spacing:.5px;cursor:pointer}
.dsm-jobs-badge:hover{background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#EAB308) 16%,transparent)}
.dsm-jobs .dsm-sub-row{cursor:default}
.dsm-jobs .dsm-sub-row:hover{background:transparent}
.dsm-job-age{margin-left:auto;color:var(--dsw-alias-label-tertiary);font-variant-numeric:tabular-nums}
.dsm-row-sub{transform:translateX(calc(10px + var(--dsm-indent,0px)));transition:transform .15s ease}
.dsm-row-sub::before{content:'';position:absolute;left:calc(-6px - var(--dsm-indent,0px));top:0;bottom:0;width:2px;border-radius:1px;background:color-mix(in srgb,var(--dsw-alias-state-business-primary) 30%,transparent);pointer-events:none}
.dsm-tag{display:inline-flex;align-items:center;margin-left:auto;padding:1px 7px;border-radius:999px;background:var(--dsw-alias-fill-subtle);color:var(--dsw-alias-label-tertiary);font-size:10px;font-weight:500;line-height:15px;flex:none;pointer-events:auto;border:none;cursor:default}
.dsm-tag-fork{cursor:pointer;background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 12%,transparent);color:var(--dsw-alias-state-success-primary);font-weight:600}
.dsm-tag-fork:hover{background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 20%,transparent)}
.dsm-row-flash{outline:2px solid var(--dsw-alias-state-business-primary);outline-offset:-2px;border-radius:8px;transition:outline-color .6s ease}
/* \u5FBD\u6807/\u6807\u7B7E\u7EDF\u4E00\u663E\u9690\uFF08\u5BF9\u9F50\u300C\u5B50\u4EE3\u7406\u6298\u53E0\u300D\u7684\u8282\u594F\uFF09\uFF1A\u9ED8\u8BA4\u4E00\u5F8B\u9690\u85CF\uFF0C\u7EF4\u6301 DSH
   \u539F\u751F\u884C\u5916\u89C2\uFF1B\u884C\u88AB\u9009\u4E2D\uFF08dsm-row-active\uFF0Cpaint \u6309 activeId \u5237\u65B0\uFF09\u3001\u9F20\u6807\u60AC
   \u505C\u3001\u952E\u76D8\u805A\u7126\u6216\u5DF2\u5C55\u5F00\u5B50\u4EE3\u7406\u5217\u8868\uFF08dsm-row-open\uFF09\u65F6\u624D\u51FA\u73B0\u3002display \u5207\u6362
   \u4E0D\u5360\u4F4D\uFF1A\u9690\u85CF\u65F6\u6807\u9898\u62FF\u5168\u5BBD\uFF0C\u60AC\u505C\u65F6\u624D\u8BA9\u4F4D\u7ED9\u5FBD\u6807\u3002 */
[role="treeitem"]>.dsm-kids-badge,[role="treeitem"]>.dsm-tag{display:none}
[role="treeitem"]:hover>.dsm-kids-badge,[role="treeitem"]:hover>.dsm-tag,
[role="treeitem"].dsm-row-active>.dsm-kids-badge,[role="treeitem"].dsm-row-active>.dsm-tag,
[role="treeitem"].dsm-row-open>.dsm-kids-badge,
[role="treeitem"]:focus-within>.dsm-kids-badge,[role="treeitem"]:focus-within>.dsm-tag{display:inline-flex}
@media (prefers-reduced-motion:reduce){.dsm-row-sub{transition:none}.dsm-row-flash{transition:none}}
@media (max-width:640px){.dsm-storage-bar{display:none}.dsm-storage-count{max-width:40%}}
`;
var DSM_KEY_MANUAL = "dsm-manual-unread-v1";
var dsmManualUnread = null;
var dsmRepaintDots = null;
function dsmLoadManual() {
  if (dsmManualUnread) return dsmManualUnread;
  try {
    dsmManualUnread = new Set(JSON.parse(localStorage.getItem(DSM_KEY_MANUAL) || "[]"));
  } catch (e) {
    dsmManualUnread = /* @__PURE__ */ new Set();
  }
  return dsmManualUnread;
}
function dsmSaveManual() {
  try {
    localStorage.setItem(DSM_KEY_MANUAL, JSON.stringify([...dsmLoadManual()]));
  } catch (e) {
  }
}
function dsmToggleManual(id) {
  const s = dsmLoadManual();
  if (s.has(id)) s.delete(id);
  else s.add(id);
  dsmSaveManual();
  if (dsmRepaintDots) dsmRepaintDots();
}
var dsmMenuStyleInjected = false;
function dsmMenuEnsureStyle() {
  if (dsmMenuStyleInjected || typeof document === "undefined" || !document.head) return;
  try {
    if (document.querySelector('style[data-dsm="aug"]')) {
      dsmMenuStyleInjected = true;
      return;
    }
  } catch (e) {
  }
  try {
    const s = document.createElement("style");
    s.dataset.dsm = "aug";
    s.textContent = SIDEBAR_AUG_CSS;
    document.head.appendChild(s);
    dsmMenuStyleInjected = true;
  } catch (e) {
  }
}
function dsmMenuToast(msg) {
  if (typeof document === "undefined" || !document.body) return;
  const t = document.createElement("div");
  const text = String(msg == null ? "" : msg);
  t.className = "dsm-toast" + (text.length > 28 ? " dsm-toast-long" : "");
  t.textContent = text;
  t.title = "\u70B9\u51FB\u5173\u95ED";
  t.setAttribute("role", "status");
  document.body.appendChild(t);
  let killTimer = null;
  const kill = () => {
    if (killTimer) clearTimeout(killTimer);
    t.remove();
  };
  killTimer = setTimeout(kill, toastDurationFor(text));
  t.addEventListener("click", kill);
}
function dsmOpenDeleteConfirm(id) {
  if (typeof document === "undefined" || !document.body) return;
  dsmMenuEnsureStyle();
  const backdrop = document.createElement("div");
  backdrop.className = "dsm-backdrop";
  const dlg = document.createElement("div");
  dlg.className = "dsm-dlg";
  dlg.innerHTML = '<h3 class="dsm-title">\u5220\u9664\u4F1A\u8BDD</h3><p class="dsm-text">\u786E\u8BA4\u5C06\u8BE5\u4F1A\u8BDD\u79FB\u5165\u56DE\u6536\u7AD9\uFF1F\u53EF\u5728\u300C\u8BBE\u7F6E \u2192 \u4F1A\u8BDD\u7BA1\u7406 \u2192 \u56DE\u6536\u7AD9\u300D\u4E2D\u6062\u590D\u6216\u5F7B\u5E95\u5220\u9664\u3002</p><div class="dsm-actions"><button type="button" class="dsm-btn" data-role="cancel">\u53D6\u6D88</button><button type="button" class="dsm-btn dsm-del" data-role="ok">\u79FB\u5165\u56DE\u6536\u7AD9</button></div>';
  backdrop.appendChild(dlg);
  document.body.appendChild(backdrop);
  const close = () => backdrop.remove();
  backdrop.addEventListener("click", (e) => {
    if (e.target === backdrop) close();
  });
  dlg.querySelector("[data-role=cancel]").addEventListener("click", close);
  dlg.querySelector("[data-role=ok]").addEventListener("click", () => {
    close();
    postJSON("/archived-sessions/delete", { sessionId: id }).then(() => {
      if (dsmTrashIds) dsmTrashIds.add(String(id));
      if (dsmRepaintDots) dsmRepaintDots();
      dsmMenuToast("\u5DF2\u79FB\u5165\u56DE\u6536\u7AD9");
    }).catch((e) => dsmMenuToast("\u5220\u9664\u5931\u8D25\uFF1A" + String(e && e.message || e)));
  });
}
var DSM_MENU_SNAPSHOT_TTL_MS = 15e3;
var dsmMenuSnapshot = { at: 0, workspaces: [], sessionPath: /* @__PURE__ */ new Map() };
var dsmMenuSnapshotPending = null;
function dsmMenuCachedWorkspaces() {
  return dsmMenuSnapshot.workspaces;
}
function dsmMenuCachedPathOf(id) {
  return dsmMenuSnapshot.sessionPath.get(String(id)) || null;
}
function dsmMenuRefreshSnapshot(force) {
  const now = Date.now();
  if (!force && dsmMenuSnapshot.at && now - dsmMenuSnapshot.at < DSM_MENU_SNAPSHOT_TTL_MS) return Promise.resolve(dsmMenuSnapshot);
  if (dsmMenuSnapshotPending) return dsmMenuSnapshotPending;
  dsmMenuSnapshotPending = (async () => {
    try {
      const [ws, sess] = await Promise.all([
        postJSON("/archived-sessions/workspaces", {}),
        postJSON("/archived-sessions/sessions", {})
      ]);
      const sessionPath = /* @__PURE__ */ new Map();
      for (const item of sess && sess.items || []) {
        if (item && item.sessionId != null && typeof item.workspacePath === "string") sessionPath.set(String(item.sessionId), item.workspacePath);
      }
      dsmMenuSnapshot = { at: Date.now(), workspaces: ws && ws.items || [], sessionPath };
    } catch (e) {
    } finally {
      dsmMenuSnapshotPending = null;
    }
    return dsmMenuSnapshot;
  })();
  return dsmMenuSnapshotPending;
}
async function dsmMenuMoveTo(id, targetPath, label) {
  try {
    const r = await postActiveAware("/archived-sessions/move", { sessionId: id, targetPath });
    if (r && r.queued) {
      dsmMenuToast(r.notes && r.notes.length ? r.notes.join(" ") : "\u4F1A\u8BDD\u6B63\u88AB DSH \u6253\u5F00\uFF0C\u5DF2\u6392\u961F\u5F85\u79FB\u52A8\uFF1B\u91CD\u542F DSH \u540E\u4F1A\u81EA\u52A8\u5B8C\u6210\uFF08\u8BF7\u5148\u522B\u6253\u5F00\u5B83\uFF09\u3002");
      return;
    }
    dsmMenuToast(r && r.already ? `\u5DF2\u5728\u300C${label}\u300D` : `\u5DF2\u79FB\u5230\u300C${label}\u300D`);
  } catch (e) {
    dsmMenuToast("\u79FB\u52A8\u5931\u8D25\uFF1A" + String(e && e.message || e));
  }
}
var dsmTrashIds = null;
var dsmTrashCountByCwd = null;
var dsmArchivedWsKeys = /* @__PURE__ */ new Set();
var dsmJobMap = /* @__PURE__ */ new Map();
var DSM_KEY_JOBS = "dsm-jobs-open-v1";
var dsmJobsOpen = /* @__PURE__ */ new Set();
if (typeof localStorage !== "undefined") {
  try {
    for (const id of JSON.parse(localStorage.getItem(DSM_KEY_JOBS) || "[]")) if (typeof id === "string") dsmJobsOpen.add(id);
  } catch (e) {
  }
}
var dsmSaveJobsOpen = () => {
  try {
    localStorage.setItem(DSM_KEY_JOBS, JSON.stringify([...dsmJobsOpen]));
  } catch (e) {
  }
};
var dsmServerPurgedIds = /* @__PURE__ */ new Set();
var dsmAuthoritativeTitles = /* @__PURE__ */ new Map();
var dsmTrashTick = 0;
var dsmCapabilities = null;
var dsmLineage = /* @__PURE__ */ new Map();
var dsmWarmPending = false;
var dsmRefinePending = false;
var dsmTrashRetryTimer = null;
var dsmWarmDoneHooks = /* @__PURE__ */ new Set();
function dsmOnWarmDone(fn) {
  dsmWarmDoneHooks.add(fn);
  return () => dsmWarmDoneHooks.delete(fn);
}
var DSM_KEY_SEEN_NOTICES = "dsm-move-notices-seen-v1";
var dsmSeenNotices = null;
function dsmLoadSeenNotices() {
  if (dsmSeenNotices) return dsmSeenNotices;
  try {
    dsmSeenNotices = new Set(JSON.parse(localStorage.getItem(DSM_KEY_SEEN_NOTICES) || "[]").map(String));
  } catch (e) {
    dsmSeenNotices = /* @__PURE__ */ new Set();
  }
  return dsmSeenNotices;
}
function dsmSaveSeenNotices(set) {
  try {
    localStorage.setItem(DSM_KEY_SEEN_NOTICES, JSON.stringify([...set].slice(-200)));
  } catch (e) {
  }
}
var dsmNotifySink = null;
var dsmSidebarCleanup = null;
var dsmNoticeHooks = /* @__PURE__ */ new Set();
function dsmNotify(text, kind) {
  if (!text) return;
  if (dsmNotifySink && !sidebarAdapter.disabled) {
    try {
      dsmNotifySink(text, kind);
      return;
    } catch (e) {
    }
  }
  let done = false;
  try {
    for (const fn of dsmNoticeHooks) {
      fn(text, kind);
      done = true;
    }
  } catch (e) {
  }
  if (!done) {
    try {
      console.warn("[dsh-lyin-sessions-manager] " + text);
    } catch (e) {
    }
  }
}
function dsmOnNotice(fn) {
  dsmNoticeHooks.add(fn);
  return () => dsmNoticeHooks.delete(fn);
}
async function dsmLoadCapabilities() {
  try {
    dsmCapabilities = await postJSON("/archived-sessions/capabilities", {});
  } catch (e) {
  }
  return dsmCapabilities;
}
function dsmActionCapability(name, legacy) {
  const source = dsmCapabilities && dsmCapabilities.actions;
  return source ? source[name] || legacy && source[legacy] || null : null;
}
async function dsmLoadTrashIds() {
  try {
    const r = await postJSON("/archived-sessions/sidebar-state", {});
    dsmTrashIds = new Set((r && r.trashedSessionIds || []).map(String));
    dsmTrashCountByCwd = r && r.trashedCountByCwd && typeof r.trashedCountByCwd === "object" ? new Map(Object.entries(r.trashedCountByCwd).map(([k, v]) => [String(k), Number(v) || 0])) : null;
    dsmServerPurgedIds = new Set((r && r.purgedSessionIds || []).map(String));
    const wsKeys = Array.isArray(r && r.archivedWorkspaceKeys) ? r.archivedWorkspaceKeys : [];
    dsmArchivedWsKeys = new Set(wsKeys.map((k) => String(k)).filter(Boolean));
    dsmJobMap.clear();
    const jobsField = r && r.backgroundJobs && typeof r.backgroundJobs === "object" ? r.backgroundJobs : null;
    if (jobsField) {
      for (const [sid, rows] of Object.entries(jobsField)) {
        if (!Array.isArray(rows) || !rows.length) continue;
        dsmJobMap.set(String(sid), rows.filter((row) => row && typeof row === "object" && row.id));
      }
    }
    for (const id of [...dsmPendingPurged]) {
      if (dsmServerPurgedIds.has(id)) dsmPendingPurged.delete(id);
    }
    dsmAuthoritativeTitles = new Map(Object.entries(r && r.titles || {}).map(([id, title]) => [String(id), String(title)]));
    dsmLineage.clear();
    for (const [id, info] of Object.entries(r && r.lineage || {})) {
      if (info && typeof info === "object") dsmLineage.set(String(id), info);
    }
    const wasBusy = dsmWarmPending || dsmRefinePending;
    dsmWarmPending = !!(r && r.warmPending);
    dsmRefinePending = !!(r && r.refinePending);
    if (wasBusy && !(dsmWarmPending || dsmRefinePending)) {
      try {
        for (const fn of dsmWarmDoneHooks) fn();
      } catch (e) {
      }
    }
    {
      const plan = noticeToastPlan(r && r.moveNotices, dsmLoadSeenNotices(), 2);
      if (plan.ackIds.length) {
        const seen = dsmLoadSeenNotices();
        for (const id of plan.ackIds) seen.add(id);
        dsmSaveSeenNotices(seen);
        dsmNotify(plan.text, plan.kind);
        postJSON("/archived-sessions/pending-moves/notices/ack", { ids: plan.ackIds }).catch(() => {
        });
      }
    }
    if (dsmRepaintDots) dsmRepaintDots();
  } catch (e) {
    if (dsmTrashRetryTimer == null) {
      dsmTrashRetryTimer = setTimeout(() => {
        dsmTrashRetryTimer = null;
        dsmLoadTrashIds();
      }, 2e3);
      if (typeof dsmTrashRetryTimer.unref === "function") dsmTrashRetryTimer.unref();
    }
  }
  return dsmTrashIds;
}
var dsmPendingPurged = /* @__PURE__ */ new Set();
function dsmLoadPurged() {
  return /* @__PURE__ */ new Set([...dsmServerPurgedIds, ...dsmPendingPurged]);
}
function dsmMarkPurged(ids) {
  ids.forEach((id) => dsmPendingPurged.add(String(id)));
  if (dsmRepaintDots) dsmRepaintDots();
}
var SIDEBAR_ADAPTER_VERSION = 3;
var SIDEBAR_ADAPTER_MAX_MISSES = 200;
function dsmTeardownSidebarAug() {
  if (typeof dsmSidebarCleanup === "function") {
    try {
      dsmSidebarCleanup();
    } catch (e) {
    }
  }
  dsmSidebarCleanup = null;
  if (typeof document === "undefined") return;
  const selectors = ["[data-dsm-dot]", "[data-dsm-kids]", "[data-dsm-subs]", "[data-dsm-tag]", "[data-dsm-jobs]", "[data-dsm-jobs-badge]"];
  for (const sel of selectors) {
    try {
      document.querySelectorAll(sel).forEach((el) => el.remove());
    } catch (e) {
    }
  }
  try {
    document.querySelectorAll("[data-dsm-hidden]").forEach((row) => {
      row.style.display = "";
      row.removeAttribute("data-dsm-hidden");
    });
    document.querySelectorAll("[data-dsm-overflow-hidden], [data-dsm-overflow-base]").forEach((btn) => {
      const base = btn.getAttribute("data-dsm-overflow-base");
      if (base != null && btn.textContent !== base) btn.textContent = base;
      btn.style.display = "";
      btn.removeAttribute("data-dsm-overflow-hidden");
      btn.removeAttribute("data-dsm-overflow-base");
      btn.removeAttribute("data-dsm-overflow-write");
      btn.removeAttribute("data-dsm-overflow-ver");
    });
  } catch (e) {
  }
  try {
    document.querySelectorAll("[data-dsm-group-hidden]").forEach((owner) => {
      owner.style.display = owner.dataset.dsmPrevDisplay || "";
      owner.removeAttribute("data-dsm-group-hidden");
      delete owner.dataset.dsmPrevDisplay;
    });
  } catch (e) {
  }
}
function createSidebarAdapter() {
  let disabled = false;
  let misses = 0;
  const findFiber = (el) => {
    const k = Object.keys(el).find((kk) => kk.startsWith("__reactFiber") || kk.startsWith("__reactInternalInstance"));
    return k ? el[k] : null;
  };
  const recognize = (row) => {
    const out = { node: null, group: null };
    if (disabled || !row || typeof row !== "object") return out;
    let f = findFiber(row);
    let guard = 0;
    while (f && guard++ < 300) {
      const props = f.memoizedProps;
      if (props && props.node && typeof props.node === "object") out.node = props.node;
      if (props && props.group && typeof props.group === "object") out.group = props.group;
      f = f.return;
    }
    if (!out.node && !out.group) {
      if (++misses >= SIDEBAR_ADAPTER_MAX_MISSES && !disabled) {
        disabled = true;
        dsmTeardownSidebarAug();
        try {
          console.warn("[dsh-lyin-sessions-manager] \u4FA7\u680F\u6CE8\u5165 adapter v" + SIDEBAR_ADAPTER_VERSION + " \u5DF2\u505C\u7528\uFF1A\u672A\u8BC6\u522B\u5230\u5DF2\u77E5\u7684 DSH \u4FA7\u680F\u8282\u70B9\u7ED3\u6784\uFF08\u4E0A\u6E38\u53EF\u80FD\u5DF2\u6539\u7248\uFF09");
        } catch (e) {
        }
      }
    } else if (misses > 0) {
      misses = 0;
    }
    return out;
  };
  const recognizeGroupQuiet = (row) => {
    if (disabled || !row || typeof row !== "object") return null;
    let f = findFiber(row);
    let guard = 0;
    while (f && guard++ < 300) {
      const props = f.memoizedProps;
      if (props && props.group && typeof props.group === "object") return props.group;
      f = f.return;
    }
    return null;
  };
  return {
    version: SIDEBAR_ADAPTER_VERSION,
    get disabled() {
      return disabled;
    },
    findFiber,
    recognize,
    recognizeGroupQuiet
  };
}
var sidebarAdapter = createSidebarAdapter();
var sidebarMenuAugInstalled = false;
function installSidebarSessionMenuAug(ctx) {
  if (typeof document === "undefined") return;
  if (sidebarMenuAugInstalled) return;
  sidebarMenuAugInstalled = true;
  const AUG = "data-dsm-aug";
  let styleInjected = false;
  let activeSubClose = null;
  let hoverTimer = null;
  const sessionInfoFromMenu = (menuEl) => {
    let f = sidebarAdapter.findFiber(menuEl);
    let guard = 0;
    while (f && guard++ < 300) {
      const p = f.memoizedProps;
      if (p && p.node && typeof p.node.id === "string" && p.node.id) {
        return { id: p.node.id, cwd: p.node.cwd || p.node.workspacePath || null };
      }
      f = f.return;
    }
    return null;
  };
  const closeMenu = () => {
    try {
      document.dispatchEvent(new MouseEvent("mousedown", { bubbles: true }));
    } catch (e) {
    }
    try {
      document.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    } catch (e) {
    }
  };
  const escapeHtml = (s) => {
    const d = document.createElement("div");
    d.textContent = s == null ? "" : String(s);
    return d.innerHTML;
  };
  const toast = dsmMenuToast;
  const ensureStyle = () => {
    if (styleInjected) return;
    const s = document.createElement("style");
    s.dataset.dsm = "aug";
    s.textContent = SIDEBAR_AUG_CSS;
    document.head.appendChild(s);
    styleInjected = true;
  };
  const closeMoveSubmenu = () => {
    if (activeSubClose) {
      const f = activeSubClose;
      activeSubClose = null;
      f();
    }
  };
  const openMoveSubmenu = (moveBtn, info) => {
    ensureStyle();
    closeMoveSubmenu();
    const sub = document.createElement("div");
    sub.className = "dsm-sub";
    sub.setAttribute("role", "menu");
    sub.setAttribute("data-dsm-sub", "");
    sub.innerHTML = '<div class="dsm-sub-loading">\u52A0\u8F7D\u5DE5\u4F5C\u533A\u2026</div>';
    const r = moveBtn.getBoundingClientRect();
    const placeSub = () => {
      sub.style.top = Math.max(8, Math.min(Math.round(r.top - 4), window.innerHeight - sub.offsetHeight - 8)) + "px";
      sub.style.left = Math.max(8, Math.min(Math.round(r.right + 10), window.innerWidth - sub.offsetWidth - 8)) + "px";
    };
    document.body.appendChild(sub);
    placeSub();
    const closeSub = () => {
      activeSubClose = null;
      if (sub.parentNode) sub.remove();
      document.removeEventListener("mousedown", onDocDown, true);
      window.removeEventListener("blur", closeSub);
    };
    const onDocDown = (e) => {
      if (sub.contains(e.target) || moveBtn.contains(e.target)) return;
      closeSub();
    };
    sub.addEventListener("mousedown", (e) => e.stopPropagation());
    sub.addEventListener("mouseenter", () => {
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    });
    sub.addEventListener("mouseleave", () => {
      hoverTimer = setTimeout(() => closeSub(), 160);
    });
    setTimeout(() => document.addEventListener("mousedown", onDocDown, true), 0);
    window.addEventListener("blur", closeSub);
    activeSubClose = closeSub;
    Promise.all([
      postJSON("/archived-sessions/workspaces", {}),
      postJSON("/archived-sessions/sessions", {})
    ]).then(([ws, sess]) => {
      const items = ws.items || [];
      const cur = (sess.items || []).find((x) => x.sessionId === info.id);
      const curPath = cur ? cur.workspacePath : info.cwd || null;
      if (!items.length) {
        sub.innerHTML = '<div class="dsm-sub-empty">\uFF08\u6682\u65E0\u53EF\u7528\u5DE5\u4F5C\u533A\uFF09</div>';
        placeSub();
        return;
      }
      sub.innerHTML = "";
      items.forEach((w) => {
        const isCur = !!curPath && w.path === curPath;
        const b = document.createElement("button");
        b.type = "button";
        b.className = "dsm-sub-item";
        b.setAttribute("role", "menuitem");
        b.disabled = isCur;
        const name = document.createElement("span");
        name.className = "dsm-sub-name";
        name.textContent = w.title || pathName(w.path) || w.workspaceId;
        b.appendChild(name);
        if (isCur) {
          const c = document.createElement("span");
          c.className = "dsm-sub-cur";
          c.textContent = "\u5F53\u524D";
          b.appendChild(c);
        }
        b.addEventListener("click", (e) => {
          e.stopPropagation();
          e.preventDefault();
          closeSub();
          closeMenu();
          postActiveAware("/archived-sessions/move", { sessionId: info.id, targetPath: w.path }).then((r2) => {
            const label = w.title || pathName(w.path) || "\u76EE\u6807\u5DE5\u4F5C\u533A";
            if (r2 && r2.queued) {
              toast(r2.notes && r2.notes.length ? r2.notes.join(" ") : "\u4F1A\u8BDD\u6B63\u88AB DSH \u6253\u5F00\uFF0C\u5DF2\u6392\u961F\u5F85\u79FB\u52A8\uFF1B\u91CD\u542F DSH \u540E\u4F1A\u81EA\u52A8\u5B8C\u6210\uFF08\u8BF7\u5148\u522B\u6253\u5F00\u5B83\uFF09\u3002");
              return;
            }
            toast(r2 && r2.already ? `\u5DF2\u5728\u300C${label}\u300D` : `\u5DF2\u79FB\u5230\u300C${label}\u300D`);
          }).catch((ee) => toast("\u79FB\u52A8\u5931\u8D25\uFF1A" + String(ee && ee.message || ee)));
        });
        sub.appendChild(b);
      });
      placeSub();
    }).catch((e) => {
      sub.innerHTML = '<div class="dsm-sub-err">' + escapeHtml(String(e && e.message || e)) + "</div>";
      placeSub();
    });
  };
  const openDeleteConfirm = dsmOpenDeleteConfirm;
  const augmentMenu = (menuEl, info) => {
    if (menuEl.querySelector("[" + AUG + "]")) return;
    const viewport = menuEl.querySelector('[role="presentation"]') || menuEl.firstElementChild;
    if (!viewport) return;
    const proto = menuEl.querySelector('[role="menuitem"]');
    if (!proto) return;
    const protoWrap = proto.parentElement;
    const protoCls = proto.className;
    const protoWrapCls = protoWrap ? protoWrap.className : "";
    const ICON_MOVE = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M12 11v4"/><path d="M10 13l2 2 2-2"/></svg>';
    const ICON_DEL = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M6 7l1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M9 7V4h6v3"/></svg>';
    const ICON_UNREAD = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3" fill="currentColor" stroke="none"/></svg>';
    const mk = (label, svg, danger) => {
      const wrap = protoWrap ? protoWrap.cloneNode(false) : document.createElement("div");
      if (protoWrapCls) wrap.className = protoWrapCls;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.setAttribute("role", "menuitem");
      btn.className = protoCls;
      const icon = document.createElement("span");
      icon.style.cssText = "display:inline-flex;flex:none;width:16px;height:16px;align-items:center;justify-content:center;color:" + (danger ? "var(--dsw-alias-state-error-primary)" : "var(--dsw-alias-label-tertiary)");
      icon.innerHTML = svg;
      const lab = document.createElement("span");
      lab.style.cssText = "flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap";
      lab.textContent = label;
      btn.appendChild(icon);
      btn.appendChild(lab);
      if (danger) btn.style.color = "var(--dsw-alias-state-error-primary)";
      btn.setAttribute(AUG, "");
      wrap.appendChild(btn);
      return { wrap, btn };
    };
    const move = mk("\u79FB\u52A8\u4F1A\u8BDD", ICON_MOVE, false);
    const del = mk("\u5220\u9664\u4F1A\u8BDD", ICON_DEL, true);
    const mark = mk(dsmLoadManual().has(info.id) ? "\u6807\u8BB0\u5DF2\u8BFB" : "\u6807\u8BB0\u672A\u8BFB", ICON_UNREAD, false);
    const moveCapability = dsmActionCapability("relocateSession") || dsmActionCapability("move");
    if (!moveCapability || !moveCapability.available) {
      move.btn.disabled = true;
      move.btn.title = moveCapability && moveCapability.reason || "\u6B63\u5728\u68C0\u67E5\u5F53\u524D\u7248\u672C\u7684\u79FB\u52A8\u80FD\u529B";
    }
    if (mark.btn.firstChild) mark.btn.firstChild.style.color = "var(--dsw-alias-state-business-primary)";
    const chev = document.createElement("span");
    chev.style.cssText = "margin-left:auto;flex:none;color:var(--dsw-alias-label-tertiary);font-size:14px;line-height:1";
    chev.textContent = "\u203A";
    move.btn.appendChild(chev);
    move.btn.addEventListener("mouseenter", () => {
      if (!document.querySelector("[data-dsm-sub]")) openMoveSubmenu(move.btn, info);
    });
    move.btn.addEventListener("mouseleave", () => {
      hoverTimer = setTimeout(() => closeMoveSubmenu(), 160);
    });
    move.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
    });
    del.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      closeMoveSubmenu();
      openDeleteConfirm(info.id);
    });
    mark.btn.addEventListener("click", (e) => {
      e.stopPropagation();
      e.preventDefault();
      closeMoveSubmenu();
      dsmToggleManual(info.id);
      closeMenu();
    });
    viewport.appendChild(move.wrap);
    viewport.appendChild(del.wrap);
    viewport.insertBefore(mark.wrap, viewport.firstElementChild);
    window.dispatchEvent(new Event("resize"));
  };
  const seen = /* @__PURE__ */ new WeakSet();
  const obs = new MutationObserver(() => {
    if (sidebarAdapter.disabled) return;
    if (dsmMenuMode === "contextMenus") return;
    const menus = document.querySelectorAll('body > [role="menu"]');
    menus.forEach((menuEl) => {
      if (seen.has(menuEl)) return;
      const info = sessionInfoFromMenu(menuEl);
      if (!info) return;
      seen.add(menuEl);
      try {
        augmentMenu(menuEl, info);
      } catch (e) {
      }
      if (!dsmMenuMode && menuEl.querySelector("[" + AUG + "]")) dsmMenuReportMode("dom");
    });
  });
  obs.observe(document.body, { childList: true, subtree: false });
  installContextMenus(ctx);
}
var dsmMenuMode = null;
function dsmMenuReportMode(mode) {
  dsmMenuMode = menuChannelOf(mode === "contextMenus", mode === "dom");
  if (!dsmMenuMode) return;
  try {
    postJSON("/archived-sessions/capabilities", { menuMode: dsmMenuMode }).catch(() => {
    });
  } catch (e) {
  }
}
function installContextMenus(ctx) {
  if (!ctx || typeof ctx.inject !== "function") return false;
  try {
    ctx.inject(["contextMenus"], (scope) => {
      try {
        registerContextMenus(scope, scope.contextMenus);
      } catch (e) {
      }
    });
  } catch (e) {
    return false;
  }
  return true;
}
function registerContextMenus(scope, svc) {
  if (!svc || typeof svc.register !== "function" || typeof scope.effect !== "function") return false;
  const ctx = scope;
  const reg = (input) => {
    try {
      ctx.effect(() => svc.register(input), "dsm menu: " + input.id);
      return true;
    } catch (e) {
      return false;
    }
  };
  const okMark = reg({
    id: "dsm.mark-unread",
    target: "session",
    order: 50,
    resolve: ({ sessionId }) => {
      const id = String(sessionId);
      return [{ id: "toggle", label: markUnreadLabel(dsmLoadManual().has(id)), run: () => {
        dsmToggleManual(id);
      } }];
    }
  });
  const okMove = reg({
    id: "dsm.move-session",
    target: "session",
    order: 700,
    resolve: ({ sessionId }) => {
      const id = String(sessionId);
      const disabled = (reason) => [{
        id: "move",
        label: "\u79FB\u52A8\u4F1A\u8BDD",
        afterContent: true,
        disabled: true,
        ...reason ? { failureLabel: reason } : {}
      }];
      const cap = moveCapabilityOf(dsmCapabilities);
      if (!cap.available) return disabled(cap.reason);
      const workspaces = dsmMenuCachedWorkspaces();
      if (!workspaces.length) {
        dsmMenuRefreshSnapshot(true);
        return disabled("\u6B63\u5728\u52A0\u8F7D\u5DE5\u4F5C\u533A\uFF0C\u8BF7\u518D\u6253\u5F00\u4E00\u6B21\u83DC\u5355");
      }
      const targets = moveTargets(workspaces, dsmMenuCachedPathOf(id));
      if (!targets.length) return disabled("\u6CA1\u6709\u53EF\u79FB\u52A8\u7684\u76EE\u6807\u5DE5\u4F5C\u533A");
      return [{
        id: "move",
        label: "\u79FB\u52A8\u4F1A\u8BDD",
        afterContent: true,
        children: targets.map((t) => ({
          id: "ws:" + t.path,
          label: t.label,
          disabled: t.current,
          failureLabel: "\u79FB\u52A8\u5931\u8D25",
          run: () => {
            dsmMenuMoveTo(id, t.path, t.label.replace("\uFF08\u5F53\u524D\uFF09", ""));
          }
        }))
      }];
    }
  });
  const okDel = reg({
    id: "dsm.delete-session",
    target: "session",
    order: 800,
    resolve: ({ sessionId }) => [{
      id: "delete",
      label: "\u5220\u9664\u4F1A\u8BDD",
      afterContent: true,
      danger: true,
      run: () => {
        dsmOpenDeleteConfirm(String(sessionId));
      }
    }]
  });
  if (!okMark && !okMove && !okDel) return false;
  dsmMenuEnsureStyle();
  dsmMenuRefreshSnapshot().catch(() => {
  });
  dsmMenuReportMode("contextMenus");
  return true;
}
function installSidebarStatusDots() {
  if (typeof document === "undefined") return;
  const DOT = "data-dsm-dot";
  const DSM_HIDDEN_ATTR = "data-dsm-hidden";
  const GROUP_UNIT_ATTR = "data-dsm-group-hidden";
  const DSM_OVERFLOW_BASE = "data-dsm-overflow-base";
  const DSM_OVERFLOW_WRITE = "data-dsm-overflow-write";
  const DSM_OVERFLOW_VER = "data-dsm-overflow-ver";
  const DSM_OVERFLOW_HIDDEN = "data-dsm-overflow-hidden";
  let overflowDebugged = false;
  const debugOverflowOnce = (msg) => {
    if (overflowDebugged) return;
    overflowDebugged = true;
    try {
      console.debug("[dsh-lyin-sessions-manager] \u5C55\u5F00\u8BA1\u6570\uFF1A" + msg);
    } catch (e) {
    }
  };
  if (!document.querySelector("style[data-dsm=aug]")) {
    const s = document.createElement("style");
    s.dataset.dsm = "aug";
    s.textContent = SIDEBAR_AUG_CSS;
    document.head.appendChild(s);
  }
  const rowNode = (row) => sidebarAdapter.recognize(row).node;
  const rowId = (row) => {
    const node = rowNode(row);
    return node ? node.id : null;
  };
  let curActive = null;
  const activeRowId = () => {
    const sel = document.querySelector('[role="treeitem"][aria-selected="true"]');
    return sel ? rowId(sel) : null;
  };
  const manualUnread = dsmLoadManual();
  const titleBaselines = /* @__PURE__ */ new WeakMap();
  const setGroupHidden = (scope, hidden) => {
    if (hidden) {
      if (!scope.hasAttribute(GROUP_UNIT_ATTR)) {
        scope.dataset.dsmPrevDisplay = scope.style.display || "";
        scope.setAttribute(GROUP_UNIT_ATTR, "");
      }
      if (scope.style.display !== "none") scope.style.display = "none";
      return;
    }
    if (!scope.hasAttribute(GROUP_UNIT_ATTR)) return;
    const prev = scope.dataset.dsmPrevDisplay || "";
    if (scope.style.display !== prev) scope.style.display = prev;
    scope.removeAttribute(GROUP_UNIT_ATTR);
    delete scope.dataset.dsmPrevDisplay;
  };
  const isShownWithin = (el, stopAt) => {
    let node = el;
    while (node && node !== stopAt) {
      if (node.style && node.style.display === "none") return false;
      if (node.hasAttribute && (node.hasAttribute(GROUP_UNIT_ATTR) || node.hasAttribute(DSM_HIDDEN_ATTR))) return false;
      node = node.parentElement;
    }
    return true;
  };
  const groupSessionRows = (scope, btn) => {
    const out = [];
    if (!scope || !scope.children) return out;
    for (const el of scope.children) {
      if (el === btn || !el.getAttribute) continue;
      const k = el.getAttribute("data-row-key") || "";
      if (el.getAttribute("role") === "treeitem" && k.startsWith("session:")) out.push(el);
    }
    if (out.length) return out;
    let rows = null;
    try {
      rows = scope.querySelectorAll('[role="treeitem"][data-row-key^="session:"]');
    } catch (e) {
      return out;
    }
    for (const el of rows) {
      let owner = el.parentElement;
      let ok = true;
      while (owner && owner !== scope) {
        if (owner.getAttribute && owner.getAttribute("role") === "group") {
          ok = false;
          break;
        }
        owner = owner.parentElement;
      }
      if (ok) out.push(el);
    }
    return out;
  };
  const groupContainerOf = (row) => {
    let el = row ? row.parentElement : null;
    for (let depth = 0; el && depth < 4; depth++) {
      if (typeof el.getAttribute !== "function") return null;
      if (!el.getAttribute("role")) return el;
      el = el.parentElement;
    }
    return null;
  };
  function dsmSyncEmptyGroups(purgedNow) {
    let rows = null;
    try {
      rows = document.querySelectorAll('[role="treeitem"][data-row-key^="workspace:"]');
    } catch (e) {
      return;
    }
    if (!rows || !rows.length) return;
    const purged = purgedNow instanceof Set ? purgedNow : /* @__PURE__ */ new Set();
    let hiddenIds = null;
    const hiddenIdSet = () => {
      if (hiddenIds) return hiddenIds;
      hiddenIds = /* @__PURE__ */ new Set();
      if (dsmTrashIds) for (const id of dsmTrashIds) hiddenIds.add(id);
      for (const id of purged) hiddenIds.add(id);
      for (const [id, info] of dsmLineage.entries()) if (info && info.empty) hiddenIds.add(id);
      return hiddenIds;
    };
    rows.forEach((row) => {
      try {
        const scope = groupContainerOf(row);
        if (!scope || scope === document.body) return;
        const group = sidebarAdapter.recognizeGroupQuiet(row);
        if (dsmArchivedWsKeys.size) {
          const cwd = group && typeof group.cwd === "string" ? group.cwd : null;
          const key = cwd ? workspaceKeyOf(cwd) : "";
          if (key && dsmArchivedWsKeys.has(key)) {
            setGroupHidden(scope, true);
            return;
          }
        }
        let rendered = 0;
        for (const el of groupSessionRows(scope, row)) {
          if (el.hasAttribute(DSM_HIDDEN_ATTR)) continue;
          rendered++;
        }
        if (rendered > 0) {
          setGroupHidden(scope, false);
          return;
        }
        for (const nested of scope.querySelectorAll('[data-row-key^="workspace:"]')) {
          if (nested === row) continue;
          if (!isShownWithin(nested, scope)) continue;
          setGroupHidden(scope, false);
          return;
        }
        const sessions = group && Array.isArray(group.sessions) ? group.sessions : null;
        setGroupHidden(scope, shouldHideEmptyGroup(
          aliveSessionCount(sessions, hiddenIdSet()),
          group != null && group.containsCurrent === true
        ));
      } catch (e) {
      }
    });
  }
  const OVERFLOW_SIGS = /* @__PURE__ */ new WeakMap();
  const overflowSignature = (scope, btn, purgedNow) => {
    let n = 0;
    let firstKey = "";
    let lastKey = "";
    for (const el of groupSessionRows(scope, btn)) {
      if (el.hasAttribute(DSM_HIDDEN_ATTR)) continue;
      n++;
      const k = el.getAttribute("data-row-key") || "";
      if (!firstKey) firstKey = k;
      lastKey = k;
    }
    return n + "|" + firstKey + "|" + lastKey + "|" + (btn.textContent || "") + "|" + (btn.style.display || "") + "|" + (dsmTrashIds ? dsmTrashIds.size : -1) + "|" + purgedNow.size + "|" + dsmLineage.size;
  };
  function dsmSyncOverflowLabels(purgedNow) {
    let buttons = null;
    try {
      buttons = document.querySelectorAll('[data-row-key^="overflow:"]');
    } catch (e) {
      return;
    }
    if (!buttons || !buttons.length) return;
    try {
      buttons.forEach((btn) => {
        const scope = btn.parentElement;
        if (!scope || !scope.children) return;
        const sig = overflowSignature(scope, btn, purgedNow);
        if (OVERFLOW_SIGS.get(btn) === sig) return;
        const key = (btn.getAttribute("data-row-key") || "").slice("overflow:".length);
        const wsKey = "workspace:" + key;
        let wsRow = null;
        for (const el of scope.children) {
          if (el.getAttribute && el.getAttribute("data-row-key") === wsKey) {
            wsRow = el;
            break;
          }
        }
        if (!wsRow) {
          try {
            wsRow = scope.querySelector('[data-row-key="' + wsKey.replace(/"/g, '\\"') + '"]');
          } catch (e) {
            wsRow = null;
          }
        }
        const group = wsRow ? sidebarAdapter.recognizeGroupQuiet(wsRow) : null;
        const nodes = group && Array.isArray(group.sessions) ? group.sessions : null;
        if (!nodes) {
          restoreOverflowButton(btn);
          OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
          return;
        }
        const groupCount = group && typeof group.sessionCount === "number" ? group.sessionCount : null;
        const collapsed = !nodes.length && groupCount != null && groupCount > 0;
        const ids = /* @__PURE__ */ new Set();
        for (const node of nodes && nodes.length ? nodes : []) {
          if (!node || node.blank) continue;
          const id = node.id != null ? String(node.id) : "";
          if (!id) continue;
          if (dsmTrashIds && dsmTrashIds.has(id) || purgedNow.has(id)) continue;
          const li = dsmLineage.get(id);
          if (li && li.empty) continue;
          ids.add(id);
        }
        const rendered = [];
        for (const el of groupSessionRows(scope, btn)) {
          const k = el.getAttribute("data-row-key") || "";
          rendered.push({ id: k.slice("session:".length), pluginHidden: el.hasAttribute(DSM_HIDDEN_ATTR) });
        }
        if (!nodes.length && !collapsed) {
          restoreOverflowButton(btn);
          OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
          return;
        }
        if (!ids.size && rendered.length) {
          restoreOverflowButton(btn);
          OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
          return;
        }
        if (collapsed) {
          const wsCwd = group && typeof group.cwd === "string" ? group.cwd : null;
          const trashInGroup = wsCwd != null && dsmTrashCountByCwd ? dsmTrashCountByCwd.get(wsCwd) || 0 : null;
          const visibleTotal = collapsedVisibleTotal(groupCount, trashInGroup);
          if (visibleTotal == null) {
            restoreOverflowButton(btn);
            OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
            return;
          }
          const more2 = remainingRows(visibleTotal, 0);
          applyOverflowPlan(btn, more2, "\u6298\u53E0 \u603B\u6570 " + groupCount + " / \u56DE\u6536\u7AD9 " + trashInGroup);
          OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
          return;
        }
        const renderedVisible = countRenderedVisible(rendered, ids);
        const more = remainingRows(ids.size, renderedVisible);
        applyOverflowPlan(btn, more, "\u53EF\u89C1 " + ids.size + " / \u5DF2\u6E32\u67D3 " + renderedVisible);
        OVERFLOW_SIGS.set(btn, overflowSignature(scope, btn, purgedNow));
      });
    } catch (e) {
      try {
        console.debug("[dsh-lyin-sessions-manager] \u5C55\u5F00\u8BA1\u6570\u6821\u51C6\u8DF3\u8FC7\uFF1A" + (e && e.message));
      } catch (e2) {
      }
    }
  }
  function applyOverflowPlan(btn, more, detail) {
    const raw = btn.textContent || "";
    const ver = String(SIDEBAR_ADAPTER_VERSION);
    const fresh = btn.getAttribute(DSM_OVERFLOW_VER) === ver;
    const last = fresh ? btn.getAttribute(DSM_OVERFLOW_WRITE) : null;
    let baseline = fresh ? btn.getAttribute(DSM_OVERFLOW_BASE) : null;
    if (baseline == null || raw !== last) baseline = raw;
    btn.setAttribute(DSM_OVERFLOW_BASE, baseline);
    btn.setAttribute(DSM_OVERFLOW_VER, ver);
    const bm = baseline.match(/(\d[\d,]*)/);
    const upstream = bm ? Number(bm[1].replace(/,/g, "")) : null;
    if (more != null && upstream != null && upstream > 0 && more > upstream) {
      more = upstream;
      debugOverflowOnce((detail || "") + "\uFF0C\u8D85\u8FC7\u4E0A\u6E38\u8BA1\u6570 " + upstream + "\uFF0C\u5DF2\u6309\u4E0A\u6E38\u8BA1\u6570\u6536\u655B");
    }
    const plan = overflowPlan(baseline, more);
    if (plan.hide) {
      if (btn.style.display !== "none") btn.style.display = "none";
      if (!btn.hasAttribute(DSM_OVERFLOW_HIDDEN)) btn.setAttribute(DSM_OVERFLOW_HIDDEN, "");
      btn.setAttribute(DSM_OVERFLOW_WRITE, baseline);
      return;
    }
    if (btn.hasAttribute(DSM_OVERFLOW_HIDDEN)) {
      btn.style.display = "";
      btn.removeAttribute(DSM_OVERFLOW_HIDDEN);
    }
    if (plan.changed) {
      if (btn.textContent !== plan.text) btn.textContent = plan.text;
      btn.setAttribute(DSM_OVERFLOW_WRITE, plan.text);
    } else {
      if (btn.textContent !== baseline) btn.textContent = baseline;
      btn.setAttribute(DSM_OVERFLOW_WRITE, baseline);
    }
  }
  function restoreOverflowButton(btn) {
    const verbatim = btn.getAttribute(DSM_OVERFLOW_BASE);
    if (verbatim != null && btn.textContent !== verbatim) btn.textContent = verbatim;
    if (btn.hasAttribute(DSM_OVERFLOW_HIDDEN)) {
      btn.style.display = "";
      btn.removeAttribute(DSM_OVERFLOW_HIDDEN);
    }
  }
  const paint = () => {
    if (sidebarAdapter.disabled) return;
    const activeId = activeRowId();
    if (activeId !== curActive && activeId) {
      if (manualUnread.has(activeId)) {
        manualUnread.delete(activeId);
        dsmSaveManual();
      }
      quickAccessRegistry.delete(String(activeId));
      dsmRunSeen.delete(String(activeId));
      dsmTurnKind.delete(String(activeId));
    }
    curActive = activeId;
    const purgedNow = dsmLoadPurged();
    const kidsByParent = (() => {
      const m = /* @__PURE__ */ new Map();
      for (const [id, info] of dsmLineage.entries()) {
        if (info.origin !== "subagent" || !info.parentSession) continue;
        if (dsmTrashIds && dsmTrashIds.has(id) || purgedNow.has(id)) continue;
        m.set(info.parentSession, (m.get(info.parentSession) || 0) + 1);
      }
      return m;
    })();
    const rows = document.querySelectorAll('[role="treeitem"]');
    document.querySelectorAll("[data-dsm-subs]").forEach((box) => {
      const pid = box.getAttribute("data-dsm-subs");
      const prev = box.previousElementSibling;
      if (!prev || rowId(prev) !== pid) box.remove();
    });
    rows.forEach((row) => {
      const id = rowId(row);
      if (!id) return;
      const purged = purgedNow;
      if (dsmTrashIds && dsmTrashIds.has(id) || purged.has(id)) {
        if (row.style.display !== "none") row.style.display = "none";
        if (row.getAttribute(DSM_HIDDEN_ATTR) !== "trash") row.setAttribute(DSM_HIDDEN_ATTR, "trash");
        const d = row.querySelector("[" + DOT + "]");
        if (d) d.remove();
        quickAccessRegistry.delete(String(id));
        dsmDropSubList(row, id);
        dsmDropJobList(row, id);
        return;
      }
      const li = dsmLineage.get(id);
      const isSub = !!(li && li.origin === "subagent");
      const isEmpty = !!(li && li.empty);
      row.classList.remove("dsm-row-sub");
      row.classList.toggle("dsm-row-active", id === activeId);
      row.style.removeProperty("--dsm-indent");
      let hideLineage = false;
      if (li && isSub) {
        row.classList.add("dsm-row-sub");
        if (getComputedStyle(row).position === "static") row.style.position = "relative";
        const depth = Math.max(0, (li.delegationDepth || 1) - 1);
        if (depth > 0) row.style.setProperty("--dsm-indent", String(depth * 10) + "px");
      } else if (li && isEmpty) {
        hideLineage = true;
      }
      if (hideLineage) {
        if (row.style.display !== "none") row.style.display = "none";
        if (row.getAttribute(DSM_HIDDEN_ATTR) !== "empty") row.setAttribute(DSM_HIDDEN_ATTR, "empty");
        const d = row.querySelector("[" + DOT + "]");
        if (d) d.remove();
        quickAccessRegistry.delete(String(id));
        dsmDropSubList(row, id);
        dsmDropJobList(row, id);
        return;
      }
      if (row.style.display === "none") row.style.display = "";
      if (row.hasAttribute(DSM_HIDDEN_ATTR)) row.removeAttribute(DSM_HIDDEN_ATTR);
      if (!isEmpty && li && li.parentSession && li.origin !== "subagent") {
        const parentTitle = dsmAuthoritativeTitles.get(li.parentSession);
        const tip = parentTitle ? "\u5206\u652F\u4E8E\uFF1A" + parentTitle : "\u5206\u652F\u4F1A\u8BDD\uFF08\u70B9\u51FB\u67E5\u770B\u6765\u6E90\u4F1A\u8BDD\uFF09";
        let fork = row.querySelector('[data-dsm-tag="fork"]');
        if (!fork) {
          fork = document.createElement("button");
          fork.type = "button";
          fork.dataset.dsmTag = "fork";
          fork.className = "dsm-tag dsm-tag-fork";
          fork.textContent = "\u2442 \u5206\u652F";
          fork.addEventListener("click", (e) => {
            e.stopPropagation();
            e.preventDefault();
            const target = e.currentTarget.dataset.dsmForkParent || "";
            const rows2 = document.querySelectorAll('[role="treeitem"]');
            for (const other of rows2) {
              if (rowId(other) === target) {
                other.scrollIntoView({ block: "center", behavior: "smooth" });
                other.classList.add("dsm-row-flash");
                setTimeout(() => other.classList.remove("dsm-row-flash"), 1200);
                break;
              }
            }
          });
          row.appendChild(fork);
        }
        if (fork.dataset.dsmForkParent !== li.parentSession) fork.dataset.dsmForkParent = String(li.parentSession);
        if (fork.title !== tip) {
          fork.title = tip;
          fork.setAttribute("aria-label", tip);
        }
      } else {
        const staleFork = row.querySelector('[data-dsm-tag="fork"]');
        if (staleFork) staleFork.remove();
      }
      if (!isEmpty && !isSub) {
        const kids = kidsByParent.get(id);
        const existingKids = row.querySelector("[data-dsm-kids]");
        const open = dsmSubsOpen.has(id);
        row.classList.toggle("dsm-row-open", open);
        if (kids) {
          const text = (open ? "\u25BE " : "\u25B8 ") + kids + " \u5B50\u4EE3\u7406";
          let badge = existingKids;
          if (!badge) {
            badge = document.createElement("button");
            badge.type = "button";
            badge.dataset.dsmKids = "";
            badge.className = "dsm-kids-badge";
            badge.addEventListener("click", (e) => {
              e.stopPropagation();
              e.preventDefault();
              dsmToggleSubs(badge);
            });
            row.appendChild(badge);
          }
          if (badge.dataset.dsmParentId !== id) badge.dataset.dsmParentId = id;
          if (badge.textContent !== text) badge.textContent = text;
          const label = (open ? "\u6536\u8D77" : "\u5C55\u5F00") + "\u8BE5\u4F1A\u8BDD\u7684 " + kids + " \u4E2A\u5B50\u4EE3\u7406";
          if (badge.getAttribute("aria-label") !== label) {
            badge.setAttribute("aria-label", label);
            badge.title = label;
          }
          if (badge.getAttribute("aria-expanded") !== String(open)) badge.setAttribute("aria-expanded", String(open));
          if (open) dsmSyncSubList(row, id);
          else dsmDropSubList(row, id);
        } else {
          if (existingKids) existingKids.remove();
          dsmDropSubList(row, id);
        }
      } else {
        row.classList.remove("dsm-row-open");
        const staleKids = row.querySelector("[data-dsm-kids]");
        if (staleKids) staleKids.remove();
      }
      if (!isEmpty && !isSub) {
        const jobRows = dsmJobMap.get(id);
        const existingJob = row.querySelector("[data-dsm-jobs-badge]");
        if (jobRows && jobRows.length) {
          const open = dsmJobsOpen.has(id);
          const text = jobBadgeText(jobRows.length, open);
          let badge = existingJob;
          if (!badge) {
            badge = document.createElement("button");
            badge.type = "button";
            badge.dataset.dsmJobsBadge = "";
            badge.className = "dsm-jobs-badge";
            badge.addEventListener("click", (e) => {
              e.stopPropagation();
              e.preventDefault();
              dsmToggleJobs(badge);
            });
            const hostDot = row.querySelector("[data-state]");
            if (hostDot && hostDot.parentNode === row) row.insertBefore(badge, hostDot.nextSibling);
            else row.insertBefore(badge, row.firstChild);
          }
          if (badge.dataset.dsmJobParentId !== id) badge.dataset.dsmJobParentId = id;
          if (badge.textContent !== text) badge.textContent = text;
          const label = (open ? "\u6536\u8D77" : "\u5C55\u5F00") + "\u8BE5\u4F1A\u8BDD\u7684 " + jobRows.length + " \u4E2A\u540E\u53F0\u4EFB\u52A1";
          if (badge.getAttribute("aria-label") !== label) {
            badge.setAttribute("aria-label", label);
            badge.title = label;
          }
          if (badge.getAttribute("aria-expanded") !== String(open)) badge.setAttribute("aria-expanded", String(open));
          if (open) row.classList.add("dsm-row-open");
          if (open) dsmSyncJobList(row, id);
          else dsmDropJobList(row, id);
        } else {
          if (existingJob) existingJob.remove();
          dsmDropJobList(row, id);
        }
      } else {
        const staleJob = row.querySelector("[data-dsm-jobs-badge]");
        if (staleJob) staleJob.remove();
        dsmDropJobList(row, id);
      }
      const authoritativeTitle = dsmAuthoritativeTitles.get(id);
      {
        const base = titleBaselines.get(row);
        if (!base || base.id !== id || authoritativeTitle && authoritativeTitle !== base.authoritative) {
          const node = rowNode(row) || {};
          const expected = new Set([node.title, node.displayTitle, node.name].filter((value) => typeof value === "string"));
          const spans = [...row.children].filter((el) => el.tagName === "SPAN" && !el.querySelector("[data-state]") && (el.textContent || "").trim());
          let titleEl = null;
          if (base && base.id === id) {
            titleEl = spans.find((el) => (el.textContent || "") === base.text) || spans.find((el) => expected.has((el.textContent || "").trim())) || null;
          } else {
            titleEl = spans.find((el) => expected.has((el.textContent || "").trim())) || spans[0] || null;
          }
          if (titleEl) {
            const d = titleBackfillDecision({
              rendered: titleEl.textContent || "",
              baseline: base && base.id === id ? { text: base.text, authoritative: base.authoritative } : null,
              authoritative: authoritativeTitle || ""
            });
            if (d) {
              if (d.changed && titleEl.textContent !== d.text) titleEl.textContent = d.text;
              titleBaselines.set(row, { id, text: d.nextBaseline.text, authoritative: d.nextBaseline.authoritative });
            }
          }
        }
      }
      const sd = row.querySelector("[data-state]");
      const dshState = sd ? String(sd.getAttribute("data-state") || "") : "";
      const isRunning = dshState === "ongoing" || dshState === "running";
      const isWarning = dshState === "warning";
      const sid = String(id);
      if (isRunning) dsmRunSeen.add(sid);
      if (!isRunning && dsmRunSeen.has(sid) && !dsmTurnKind.has(sid)) {
        dsmTurnKind.set(sid, "pending");
      }
      const turnKind = dsmTurnKind.get(sid);
      const failedKinds = { error: 1, aborted: 1, interrupted: 1 };
      const hasBgJobs = (dsmJobMap.get(sid) || []).length > 0;
      let qaState = null;
      if (manualUnread.has(sid)) qaState = "manual";
      else if (isWarning) qaState = "feedback";
      else if (isRunning) qaState = "running";
      else if (dsmRunSeen.has(sid)) qaState = turnKind && failedKinds[turnKind] ? "error" : "done";
      else if (hasBgJobs) qaState = "done";
      if (qaState) {
        const bl = titleBaselines.get(row);
        quickAccessRegistry.set(sid, {
          sessionId: sid,
          state: qaState,
          title: bl && bl.text || (row.textContent || "").replace(/\\s+/g, " ").trim().slice(0, 60)
        });
      } else if (quickAccessRegistry.has(sid)) {
        quickAccessRegistry.delete(sid);
      }
    });
    dsmSyncEmptyGroups(purgedNow);
    dsmSyncOverflowLabels(purgedNow);
  };
  dsmRepaintDots = paint;
  const paintToast = (msg, kind) => {
    const t = document.createElement("div");
    t.className = "dsm-toast" + (kind === "err" ? " dsm-toast-err" : "");
    t.textContent = msg;
    t.setAttribute("role", "status");
    t.style.cssText = "position:fixed;left:50%;bottom:24px;transform:translateX(-50%);max-width:80%;padding:8px 14px;border-radius:8px;background:#2C2C2A;color:#F1EFE8;font-size:12px;line-height:1.5;z-index:9999;cursor:pointer";
    t.addEventListener("click", () => t.remove());
    document.body.appendChild(t);
    setTimeout(() => t.remove(), toastDurationFor(msg, kind));
  };
  dsmNotifySink = paintToast;
  const DSM_KEY_SUBS = "dsm-subs-open-v1";
  const dsmSubsOpen = /* @__PURE__ */ new Set();
  try {
    for (const id of JSON.parse(localStorage.getItem(DSM_KEY_SUBS) || "[]")) if (typeof id === "string") dsmSubsOpen.add(id);
  } catch (e) {
  }
  const dsmSaveSubsOpen = () => {
    try {
      localStorage.setItem(DSM_KEY_SUBS, JSON.stringify([...dsmSubsOpen]));
    } catch (e) {
    }
  };
  const dsmSubTrees = /* @__PURE__ */ new Map();
  const SUB_TTL_MS = 15e3;
  async function dsmFetchSubTree(pid) {
    const cached = dsmSubTrees.get(pid);
    if (cached && Date.now() - cached.ts < SUB_TTL_MS) return cached;
    dsmSubTrees.set(pid, { ts: Date.now(), status: "loading", nodes: cached && cached.nodes || [] });
    try {
      const r = await postJSON("/archived-sessions/lineage-tree", { sessionId: pid });
      dsmSubTrees.set(pid, { ts: Date.now(), status: "ready", nodes: r && r.nodes || [] });
    } catch (e) {
      dsmSubTrees.set(pid, { ts: Date.now(), status: "error", nodes: [], error: String(e && e.message || e) });
    }
    if (dsmRepaintDots) dsmRepaintDots();
    return dsmSubTrees.get(pid);
  }
  async function dsmSubAction(sid, kind) {
    try {
      await postJSON("/archived-sessions/delete", { sessionId: sid });
      if (kind === "purge") {
        await postJSON("/archived-sessions/trash/purge", { sessionId: sid });
        dsmMarkPurged([sid]);
        paintToast("\u5DF2\u5F7B\u5E95\u5220\u9664\u8BE5\u5B50\u4EE3\u7406");
      } else {
        paintToast("\u5DF2\u79FB\u5165\u56DE\u6536\u7AD9");
      }
      dsmDropSubagentFromTrees(sid);
      for (const pid of [...dsmSubTrees.keys()]) dsmFetchSubTree(pid);
      dsmLoadTrashIds();
      if (dsmRepaintDots) dsmRepaintDots();
    } catch (e) {
      paintToast("\u64CD\u4F5C\u5931\u8D25\uFF1A" + String(e && e.message || e));
    }
  }
  function dsmDropSubagentFromTrees(sid) {
    const target = String(sid);
    const prune = (nodes) => (nodes || []).filter((n) => String(n.sessionId) !== target).map((n) => ({ ...n, children: prune(n.children) }));
    for (const [pid, rec] of dsmSubTrees) {
      if (!rec || !Array.isArray(rec.nodes)) continue;
      dsmSubTrees.set(pid, { ...rec, nodes: prune(rec.nodes) });
    }
  }
  function dsmToggleSubs(badge) {
    const pid = badge && badge.dataset ? badge.dataset.dsmParentId : null;
    if (!pid) return;
    if (sidebarAdapter.disabled) {
      paintToast("\u4FA7\u680F\u9002\u914D\u5668\u5DF2\u505C\u7528\uFF08\u4E0A\u6E38\u7ED3\u6784\u53D8\u5316\uFF09\uFF0C\u8BF7\u6539\u4ECE \u8BBE\u7F6E \u2192 \u4F1A\u8BDD\u7BA1\u7406 \u67E5\u770B\u5B50\u4EE3\u7406");
      return;
    }
    if (dsmSubsOpen.has(pid)) {
      dsmSubsOpen.delete(pid);
      dsmSubTrees.delete(pid);
    } else {
      dsmSubsOpen.add(pid);
    }
    dsmSaveSubsOpen();
    if (dsmRepaintDots) dsmRepaintDots();
  }
  function dsmDropSubList(row, pid) {
    const parent = row.parentNode;
    if (!parent) return;
    for (const el of parent.children) {
      if (el.getAttribute && el.getAttribute("data-dsm-subs") === pid) {
        el.remove();
        break;
      }
    }
  }
  function dsmSyncSubList(row, pid) {
    const parent = row.parentNode;
    if (!parent) return;
    const open = dsmSubsOpen.has(pid);
    let box = null;
    for (const el of parent.children) {
      if (el.getAttribute && el.getAttribute("data-dsm-subs") === pid) {
        box = el;
        break;
      }
    }
    if (!open) {
      if (box) box.remove();
      return;
    }
    const rec = dsmSubTrees.get(pid);
    if (!rec) {
      dsmFetchSubTree(pid);
      return;
    }
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-dsm-subs", pid);
      box.className = "dsm-subs";
      parent.insertBefore(box, row.nextSibling);
    } else if (box.nextElementSibling !== row.nextSibling && box.previousElementSibling !== row) {
      parent.insertBefore(box, row.nextSibling);
    }
    const flat = [];
    const walk = (nodes, depth) => {
      for (const n of nodes || []) {
        flat.push([n, depth]);
        if (depth < 4) walk(n.children, depth + 1);
      }
    };
    walk(rec.nodes, 0);
    const effTitle = (n) => n.title || dsmAuthoritativeTitles.get(String(n.sessionId)) || "";
    const sig = rec.status + "|" + flat.map(([n, d]) => [n.sessionId, effTitle(n), n.live ? 1 : 0, n.sizeBytes, d].join(":")).join(";");
    if (box.dataset.dsmSig === sig) return;
    box.dataset.dsmSig = sig;
    box.textContent = "";
    if (rec.status === "loading" && !flat.length) {
      const p = document.createElement("div");
      p.className = "dsm-sub-note";
      p.textContent = "\u52A0\u8F7D\u5B50\u4EE3\u7406\u2026";
      box.appendChild(p);
      return;
    }
    if (rec.status === "error") {
      const p = document.createElement("div");
      p.className = "dsm-sub-note";
      p.textContent = "\u5B50\u4EE3\u7406\u52A0\u8F7D\u5931\u8D25\uFF1A" + (rec.error || "\u672A\u77E5\u9519\u8BEF");
      box.appendChild(p);
      return;
    }
    if (!flat.length) {
      const p = document.createElement("div");
      p.className = "dsm-sub-note";
      p.textContent = "\u8BE5\u4F1A\u8BDD\u6CA1\u6709\u5B50\u4EE3\u7406";
      box.appendChild(p);
      return;
    }
    const canPurgeSub = dsmActionCapability("physicalPurge", "purge");
    for (const [n, depth] of flat) {
      const r = document.createElement("div");
      r.className = "dsm-sub-row" + (n.live ? " dsm-sub-live" : "");
      r.style.paddingLeft = String(14 + depth * 12) + "px";
      r.title = "\u6253\u5F00\u8FD9\u4E2A\u5B50\u4EE3\u7406\u4F1A\u8BDD";
      r.addEventListener("click", async () => {
        const res = await dsmOpenSessionById(n.sessionId, n.parentSession || pid);
        if (res === "ok") return;
        const msg = openSubagentToast(res, n.title, "sidebar");
        paintToast(msg.text, msg.kind);
      });
      const name = document.createElement("span");
      name.className = "dsm-sub-name";
      name.textContent = effTitle(n) || String(n.sessionId).slice(0, 8) + "\u2026";
      name.title = n.sessionId;
      r.appendChild(name);
      const meta = document.createElement("span");
      meta.className = "dsm-sub-meta";
      meta.textContent = n.live ? "\u8FD0\u884C\u4E2D" : fmtBytes(n.sizeBytes) || "\u5DF2\u7ED3\u675F";
      r.appendChild(meta);
      const acts = document.createElement("span");
      acts.className = "dsm-sub-acts";
      const del = document.createElement("button");
      del.type = "button";
      del.className = "dsm-sub-btn";
      del.textContent = "\u5220\u9664";
      del.title = "\u79FB\u5165\u56DE\u6536\u7AD9\uFF0C\u53EF\u5728\u56DE\u6536\u7AD9\u6062\u590D";
      del.addEventListener("click", (e) => {
        e.stopPropagation();
        e.preventDefault();
        dsmSubAction(n.sessionId, "delete");
      });
      acts.appendChild(del);
      r.appendChild(acts);
      box.appendChild(r);
    }
  }
  function dsmToggleJobs(badge) {
    const sid = badge && badge.dataset ? badge.dataset.dsmJobParentId : null;
    if (!sid) return;
    if (dsmJobsOpen.has(sid)) dsmJobsOpen.delete(sid);
    else dsmJobsOpen.add(sid);
    dsmSaveJobsOpen();
    if (dsmRepaintDots) dsmRepaintDots();
  }
  function dsmDropJobList(row, sid) {
    const parent = row.parentNode;
    if (!parent) return;
    for (const el of parent.children) {
      if (el.getAttribute && el.getAttribute("data-dsm-jobs") === sid) {
        el.remove();
        break;
      }
    }
  }
  function dsmSyncJobList(row, sid) {
    const parent = row.parentNode;
    if (!parent) return;
    const open = dsmJobsOpen.has(sid);
    let box = null;
    for (const el of parent.children) {
      if (el.getAttribute && el.getAttribute("data-dsm-jobs") === sid) {
        box = el;
        break;
      }
    }
    if (!open) {
      if (box) box.remove();
      return;
    }
    const rows = dsmJobMap.get(sid) || [];
    if (!rows.length) {
      if (box) box.remove();
      if (dsmJobsOpen.delete(sid)) dsmSaveJobsOpen();
      return;
    }
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("data-dsm-jobs", sid);
      box.className = "dsm-subs dsm-jobs";
      parent.insertBefore(box, row.nextSibling);
    } else if (box.nextElementSibling !== row.nextSibling && box.previousElementSibling !== row) {
      parent.insertBefore(box, row.nextSibling);
    }
    const now = Date.now();
    const sig = rows.map((j) => [j.id, j.label, j.status, Math.floor((now - (j.startedAt || now)) / 6e4)].join(":")).join(";");
    if (box.dataset.dsmSig === sig) return;
    box.dataset.dsmSig = sig;
    box.textContent = "";
    const shown = rows.slice(0, JOB_BADGE_MAX_ROWS);
    for (const job of shown) {
      const r = document.createElement("div");
      r.className = "dsm-sub-row dsm-job-row";
      r.title = job.label + "\n\u72B6\u6001\uFF1A" + (job.status || "\u672A\u77E5") + "\n\u4EFB\u52A1 ID\uFF1A" + job.id;
      const name = document.createElement("span");
      name.className = "dsm-sub-name";
      name.textContent = job.label;
      r.appendChild(name);
      const meta = document.createElement("span");
      meta.className = "dsm-sub-meta dsm-job-age";
      meta.textContent = job.startedAt ? jobDurationLabel(now - job.startedAt) : job.status === "stopping" ? "\u6536\u5C3E\u4E2D" : "\u8FD0\u884C\u4E2D";
      r.appendChild(meta);
      box.appendChild(r);
    }
    if (rows.length > shown.length) {
      const more = document.createElement("div");
      more.className = "dsm-sub-note";
      more.textContent = "\u8FD8\u6709 " + (rows.length - shown.length) + " \u4E2A\u540E\u53F0\u4EFB\u52A1\u672A\u5217\u51FA";
      box.appendChild(more);
    }
  }
  let raf = 0;
  const schedulePaint = () => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      paint();
    });
  };
  const FALLBACK_TICK_MS = 4e3;
  const tick = () => {
    if (typeof document !== "undefined" && document.hidden) return;
    const cadence = dsmWarmPending || dsmRefinePending || dsmJobMap.size ? 1 : 8;
    if (++dsmTrashTick % cadence === 0) dsmLoadTrashIds();
    paint();
  };
  tick();
  dsmLoadTrashIds();
  const coldSecondBeat = setTimeout(() => dsmLoadTrashIds(), 1500);
  paint();
  const obs = new MutationObserver(schedulePaint);
  obs.observe(document.body, {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["data-state", "aria-selected", "class", "style"],
    characterData: true
  });
  const tickTimer = setInterval(tick, FALLBACK_TICK_MS);
  return () => {
    clearInterval(tickTimer);
    clearTimeout(coldSecondBeat);
    obs.disconnect();
    dsmNotifySink = null;
    dsmTeardownSidebarAug();
  };
}
var sidebarDragInstalled = false;
var dsmSessionDragActive = false;
function installSidebarWorkspaceDrag() {
  if (typeof document === "undefined") return;
  if (sidebarDragInstalled) return;
  sidebarDragInstalled = true;
  let sessions = /* @__PURE__ */ new Map();
  let dragging = null;
  let moving = false;
  const sessionForRow = (row) => {
    const { node, group } = sidebarAdapter.recognize(row);
    return sessionForNodes(group ? [node, group].filter(Boolean) : [node], sessions);
  };
  const workspaceForRow = (row) => {
    if (sessionForRow(row)) return null;
    const { group } = sidebarAdapter.recognize(row);
    return group ? workspaceForNodes([group]) : null;
  };
  const eventRow = (event) => {
    for (const item of event.composedPath ? event.composedPath() : []) {
      if (item instanceof Element && item.getAttribute("role") === "treeitem") return item;
    }
    return event.target instanceof Element ? event.target.closest('[role="treeitem"]') : null;
  };
  const toast = (message) => {
    const el = document.createElement("div");
    el.className = "dsm-toast";
    el.setAttribute("role", "status");
    el.textContent = message;
    document.body.appendChild(el);
    setTimeout(() => el.remove(), toastDurationFor(message));
  };
  const clearVisuals = () => {
    document.querySelectorAll(".dsm-drag-source,.dsm-drop-target").forEach((el) => el.classList.remove("dsm-drag-source", "dsm-drop-target"));
  };
  const decorateRows = () => {
    if (sidebarAdapter.disabled) return;
    document.querySelectorAll('[role="treeitem"]').forEach((row) => {
      const session = sessionForRow(row);
      const ws = workspaceForRow(row);
      if (session) {
        row.setAttribute("aria-description", "\u53EF\u62D6\u52A8\u5230\u5176\u4ED6\u5DE5\u4F5C\u533A\uFF1B\u952E\u76D8\u7528\u6237\u53EF\u901A\u8FC7\u66F4\u591A\u83DC\u5355\u4E2D\u7684\u79FB\u52A8\u4F1A\u8BDD\u64CD\u4F5C");
      }
      if (ws) row.setAttribute("data-dsm-workspace-drop", "");
    });
  };
  const refresh = async () => {
    try {
      const sessionResult = await postJSON("/archived-sessions/sessions", {});
      sessions = new Map((sessionResult.items || []).map((item) => [String(item.sessionId), item]));
      decorateRows();
    } catch (e) {
    }
  };
  document.addEventListener("pointerdown", (event) => {
    if (moving) return;
    const row = eventRow(event);
    if (!row || sessionForRow(row)) return;
    maybeRefresh();
  }, true);
  document.addEventListener("dragstart", (event) => {
    dsmSessionDragActive = false;
    if (sidebarAdapter.disabled) return;
    const moveCapability = dsmActionCapability("relocateSession") || dsmActionCapability("move");
    if (!moveCapability || !moveCapability.available) return;
    const row = eventRow(event);
    const item = row && sessionForRow(row);
    if (!item || moving) return;
    dragging = item;
    dsmSessionDragActive = true;
    row.classList.add("dsm-drag-source");
  }, true);
  document.addEventListener("dragover", (event) => {
    const row = eventRow(event);
    const target = row && workspaceForRow(row);
    if (!dragging || !target || moving) return;
    if (!canDropOnWorkspace(dragging, target)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) event.dataTransfer.dropEffect = "move";
    document.querySelectorAll(".dsm-drop-target").forEach((el) => {
      if (el !== row) el.classList.remove("dsm-drop-target");
    });
    row.classList.add("dsm-drop-target");
  }, true);
  document.addEventListener("drop", async (event) => {
    const row = eventRow(event);
    const item = dragging;
    const target = row && workspaceForRow(row);
    if (!item || !target || moving || !canDropOnWorkspace(item, target)) return;
    event.preventDefault();
    event.stopPropagation();
    moving = true;
    clearVisuals();
    row.classList.add("dsm-drag-busy");
    try {
      const result = await postActiveAware("/archived-sessions/move", { sessionId: item.sessionId, targetPath: target.path });
      if (result && result.queued) {
        await dsmLoadTrashIds();
        toast(result.notes && result.notes.length ? result.notes.join(" ") : "\u4F1A\u8BDD\u6B63\u88AB DSH \u6253\u5F00\uFF0C\u5DF2\u6392\u961F\u5F85\u79FB\u52A8\uFF1B\u91CD\u542F DSH \u540E\u4F1A\u81EA\u52A8\u5B8C\u6210\uFF08\u8BF7\u5148\u522B\u6253\u5F00\u5B83\uFF09\u3002");
        return;
      }
      sessions.set(item.sessionId, { ...item, workspacePath: result.workspacePath || target.path, workspaceTitle: result.workspaceTitle || target.title });
      await dsmLoadTrashIds();
      toast(result && result.already ? `\u5DF2\u5728\u300C${result.workspaceTitle || target.title}\u300D` : `\u5DF2\u79FB\u5230\u300C${result.workspaceTitle || target.title}\u300D`);
    } catch (error) {
      toast("\u79FB\u52A8\u5931\u8D25\uFF1A" + String(error && error.message || error));
    } finally {
      moving = false;
      dragging = null;
      dsmSessionDragActive = false;
      row.classList.remove("dsm-drag-busy");
      decorateRows();
    }
  }, true);
  document.addEventListener("dragend", () => {
    dragging = null;
    dsmSessionDragActive = false;
    clearVisuals();
  }, true);
  let decorateTimer = null;
  const scheduleDecorate = () => {
    if (decorateTimer) return;
    decorateTimer = requestAnimationFrame(() => {
      decorateTimer = null;
      decorateRows();
    });
  };
  refresh();
  const observer = new MutationObserver(scheduleDecorate);
  observer.observe(document.body, { childList: true, subtree: true });
  let lastRefreshAt = Date.now();
  const maybeRefresh = () => {
    if (typeof document !== "undefined" && document.hidden) return;
    lastRefreshAt = Date.now();
    return refresh();
  };
  const REFRESH_MS = 6e4;
  const refreshTimer = setInterval(() => {
    if (typeof document !== "undefined" && document.hidden) return;
    if (Date.now() - lastRefreshAt < REFRESH_MS) return;
    maybeRefresh();
  }, REFRESH_MS);
  dsmSidebarCleanup = () => clearInterval(refreshTimer);
  if (typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) return;
      if (Date.now() - lastRefreshAt < 3e4) return;
      maybeRefresh();
    });
  }
}
var DRAG_AUTO_SCROLL_VERSION = 2;
var DRAG_AUTO_SCROLL_KEY = Symbol.for("dsh.sessions-manager.drag-auto-scroll");
var DRAG_AUTO_SCROLL_EDGE = 64;
var DRAG_AUTO_SCROLL_MAX_STEP = 20;
var DRAG_AUTO_SCROLL_HOVER_SYNC_MS = 120;
var DRAG_AUTO_SCROLL_RESOLVE_RETRY_MS = 120;
function installSidebarDragAutoScroll() {
  if (typeof document === "undefined" || typeof window === "undefined") return null;
  const previous = globalThis[DRAG_AUTO_SCROLL_KEY];
  if (previous && typeof previous.dispose === "function") {
    try {
      previous.dispose();
    } catch (error) {
    }
  }
  const token = Symbol("dsm-drag-auto-scroll");
  const state = { x: 0, y: 0, raf: 0, container: null, lastResolve: 0, lastHoverSync: 0, dataTransfer: null };
  const scrollableTreeAt = (node) => {
    let el = node instanceof Element ? node : null;
    while (el !== null && el !== document.body && el !== document.documentElement) {
      if (el.getAttribute("role") === "tree") {
        const overflowY = window.getComputedStyle(el).overflowY;
        if ((overflowY === "auto" || overflowY === "scroll" || overflowY === "overlay") && el.scrollHeight - el.clientHeight > 1) return el;
      }
      el = el.parentElement;
    }
    return null;
  };
  const sidebarTreeUnder = () => {
    let best = null;
    let bestLeft = Infinity;
    document.querySelectorAll('[role="tree"]').forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0) return;
      if (state.x < rect.left || state.x > rect.right) return;
      if (rect.left < bestLeft) {
        best = el;
        bestLeft = rect.left;
      }
    });
    return best;
  };
  const resolveContainer = (target) => scrollableTreeAt(target) || scrollableTreeAt(sidebarTreeUnder());
  const speedAt = (container) => {
    const rect = container.getBoundingClientRect();
    return dragAutoScrollStep({
      y: state.y,
      top: rect.top,
      bottom: rect.bottom,
      edge: DRAG_AUTO_SCROLL_EDGE,
      maxStep: DRAG_AUTO_SCROLL_MAX_STEP
    });
  };
  const syncHover = () => {
    if (!dsmSessionDragActive) return;
    const now = Date.now();
    if (now - state.lastHoverSync < DRAG_AUTO_SCROLL_HOVER_SYNC_MS) return;
    state.lastHoverSync = now;
    if (typeof DragEvent !== "function" || !state.dataTransfer) return;
    const target = document.elementFromPoint(state.x, state.y);
    if (target === null) return;
    try {
      target.dispatchEvent(new DragEvent("dragover", {
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: state.x,
        clientY: state.y,
        dataTransfer: state.dataTransfer
      }));
    } catch (error) {
    }
  };
  const tick = () => {
    state.raf = 0;
    const container = state.container;
    if (!dsmSessionDragActive || container === null || !container.isConnected) return;
    const step = speedAt(container);
    if (step !== 0) {
      const before = container.scrollTop;
      container.scrollTop = before + step;
      if (container.scrollTop !== before) syncHover();
    }
    state.raf = window.requestAnimationFrame(tick);
  };
  const stop = () => {
    state.container = null;
    state.lastResolve = 0;
    state.dataTransfer = null;
    if (state.raf !== 0) window.cancelAnimationFrame(state.raf);
    state.raf = 0;
  };
  const onDragOver = (event) => {
    if (event.dataTransfer) state.dataTransfer = event.dataTransfer;
    if (!dsmSessionDragActive) {
      stop();
      return;
    }
    if (event.clientX === 0 && event.clientY === 0) return;
    state.x = event.clientX;
    state.y = event.clientY;
    if (state.container === null || !state.container.isConnected) {
      const target = event.target instanceof Element ? event.target : null;
      const insideList = target !== null && target.closest('[role="treeitem"]') !== null;
      const now = Date.now();
      if (insideList || now - state.lastResolve >= DRAG_AUTO_SCROLL_RESOLVE_RETRY_MS) {
        state.lastResolve = now;
        state.container = resolveContainer(target);
      }
    }
    if (state.container !== null && state.raf === 0) state.raf = window.requestAnimationFrame(tick);
  };
  document.addEventListener("dragover", onDragOver, true);
  document.addEventListener("dragend", stop, true);
  document.addEventListener("drop", stop, true);
  window.addEventListener("blur", stop);
  const dispose = () => {
    document.removeEventListener("dragover", onDragOver, true);
    document.removeEventListener("dragend", stop, true);
    document.removeEventListener("drop", stop, true);
    window.removeEventListener("blur", stop);
    stop();
    const current = globalThis[DRAG_AUTO_SCROLL_KEY];
    if (current !== void 0 && current.token === token) delete globalThis[DRAG_AUTO_SCROLL_KEY];
  };
  globalThis[DRAG_AUTO_SCROLL_KEY] = { version: DRAG_AUTO_SCROLL_VERSION, token, dispose };
  return dispose;
}
function apply(ctx) {
  dsmClientCtx = ctx;
  try {
    if (typeof document !== "undefined" && document.head) {
      const s = document.createElement("style");
      s.textContent = CSS;
      document.head.appendChild(s);
    }
  } catch (e) {
  }
  applyQaStyle();
  const capsuleAc = typeof AbortController !== "undefined" ? new AbortController() : null;
  if (capsuleAc && typeof window !== "undefined" && window.addEventListener) {
    const onCapsuleChange = () => {
      try {
        if (readQaStyle().preset !== FOLLOW_PRESET) return;
      } catch (e) {
        return;
      }
      applyQaStyle();
    };
    for (const name of CAPSULE_EVENTS) window.addEventListener(name, onCapsuleChange, { signal: capsuleAc.signal });
    window.addEventListener("storage", onCapsuleChange, { signal: capsuleAc.signal });
    ctx.effect(() => () => capsuleAc.abort());
  }
  dsmLoadCapabilities();
  const beat = () => {
    if (typeof document !== "undefined" && document.hidden) return;
    reportActiveSession(false).catch(() => {
    });
  };
  beat();
  const beatTimer = setInterval(beat, DSM_ACTIVE_HEARTBEAT_MS);
  const beatAc = typeof AbortController !== "undefined" ? new AbortController() : null;
  if (beatAc && typeof document !== "undefined" && document.addEventListener) {
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) beat();
    }, { signal: beatAc.signal });
  }
  ctx.effect(() => () => {
    clearInterval(beatTimer);
    if (beatAc) beatAc.abort();
  });
  installSettingsNavIcons(ctx);
  installSidebarSessionMenuAug(ctx);
  const disposeSidebarDots = installSidebarStatusDots();
  if (disposeSidebarDots) ctx.effect(() => disposeSidebarDots);
  installSidebarWorkspaceDrag();
  const disposeDragAutoScroll = installSidebarDragAutoScroll();
  if (disposeDragAutoScroll) ctx.effect(() => disposeDragAutoScroll);
  const workspacesSvc = ctx.get("workspaces");
  ctx.slots.inject(
    "settings.section",
    () => ctx.slots.register(
      { name: "settings.section", id: "session-manager", order: 90, label: "\u4F1A\u8BDD\u7BA1\u7406" },
      (props) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(SessionPanel, { ...props, workspacesSvc })
    )
  );
  try {
    ctx.slots.inject(
      "sidebar.panellist",
      () => ctx.slots.register(
        { name: "sidebar.panellist", id: "dsm-quick-access-panel", order: 56, label: "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD" },
        () => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: "16", height: "16", viewBox: "0 0 16 16", fill: "currentColor", "aria-hidden": "true", children: [
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "2.2" }),
          /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 1.2a6.8 6.8 0 0 1 6.8 6.8A6.8 6.8 0 0 1 8 14.8 6.8 6.8 0 0 1 1.2 8 6.8 6.8 0 0 1 8 1.2zm0 1.5a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z", fillOpacity: ".35" })
        ] })
      )
    );
    ctx.slots.inject(
      "main",
      () => ctx.slots.register(
        { name: "main", key: "dsm-quick-access-panel" },
        (props) => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DsmQuickAccessPanel, { ...props })
      )
    );
  } catch (e) {
  }
  try {
    const api = {
      version: "3.18.0",
      openSession(id) {
        const target = id === null || id === void 0 ? "" : String(id);
        if (!target) return false;
        try {
          const svc = dsmSessionsService();
          if (!svc || typeof svc.open !== "function") return false;
          svc.open(target);
          return true;
        } catch (e) {
          return false;
        }
      }
    };
    if (typeof window !== "undefined") window.__dshSessionsManager = api;
    dsmDebugLog("api:exposed", "openSession=" + typeof api.openSession);
  } catch (e) {
    dsmDebugLog("api:expose-failed", String(e && e.message || e));
  }
  try {
    ctx.inject(["uiSession"], (scope) => {
      const svc = scope.uiSession;
      const store = svc && svc.sessionStatus;
      dsmDebugLog(
        "uiSession:probe",
        "svc=" + !!svc,
        "store=" + !!store,
        "keys=" + (svc ? Object.keys(svc).slice(0, 20).join(",") : "-")
      );
      try {
        const listStore = svc && svc.sessions && svc.sessions.list;
        if (listStore && typeof listStore.getSnapshot === "function") {
          dsmSessionListStore = listStore;
          dsmDebugLog("session-list:store-ready");
        } else {
          dsmDebugLog("session-list:store-missing");
        }
      } catch (e) {
        dsmDebugLog("session-list:store-FATAL", String(e && e.message || e));
      }
      if (!store || typeof store.getSnapshot !== "function") return;
      dsmUiSessionStatus = store;
      if (typeof store.subscribe === "function") {
        scope.effect(() => store.subscribe(() => {
          if (typeof dsmRepaintDots === "function") dsmRepaintDots();
        }));
      }
      dsmDebugLog("uiSession:ready");
    });
  } catch (e) {
    dsmDebugLog("uiSession:FATAL", String(e && e.message || e));
  }
  try {
    const RAIL_KIND = "dsm-quick-access";
    const RAIL_ID = "dsm-lyin-sessions-manager/quick-access";
    ctx.inject(["sidebarRightTabs"], (scope) => {
      const tabs = scope.sidebarRightTabs;
      const sr = scope.get ? scope.get("sidebarRight") : null;
      dsmDebugLog("rail:probe2", "tabs=" + !!tabs, "sr=" + !!sr);
      if (!tabs || typeof tabs.register !== "function") {
        dsmDebugLog("rail:no-tabs-registry");
        return;
      }
      tabs.register({
        id: RAIL_ID,
        kind: RAIL_KIND,
        priority: "extension",
        title: () => "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD",
        // guide 卡片（右栏空态列表的条目；点击直接 open(entry.kind)）。
        guide: [{
          id: "attention",
          order: 25,
          title: () => "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD",
          description: () => "\u8FD0\u884C\u4E2D / \u5F85\u5904\u7406 / \u51FA\u9519 / \u521A\u5B8C\u6210\u7684\u4F1A\u8BDD",
          icon: ({ size = 26, className } = {}) => /* @__PURE__ */ (0, import_jsx_runtime.jsxs)("svg", { width: size, height: size, viewBox: "0 0 16 16", fill: "currentColor", className, "aria-hidden": "true", children: [
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("circle", { cx: "8", cy: "8", r: "2.2" }),
            /* @__PURE__ */ (0, import_jsx_runtime.jsx)("path", { d: "M8 1.2a6.8 6.8 0 0 1 6.8 6.8A6.8 6.8 0 0 1 8 14.8 6.8 6.8 0 0 1 1.2 8 6.8 6.8 0 0 1 8 1.2zm0 1.5a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z", fillOpacity: ".35" })
          ] })
        }]
      });
      dsmDebugLog("rail:register-ok", RAIL_ID, RAIL_KIND);
      scope.slots.inject(
        "sidebar.right.pane.tab",
        () => scope.slots.register(
          { name: "sidebar.right.pane.tab", key: RAIL_ID },
          () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)(DsmQuickAccessPanel, { compact: true })
        )
      );
      scope.slots.inject(
        "sidebar.right.pane.tab.title",
        () => scope.slots.register(
          { name: "sidebar.right.pane.tab.title", key: RAIL_ID },
          () => /* @__PURE__ */ (0, import_jsx_runtime.jsx)("span", { children: "\u8FDB\u884C\u4E2D\u7684\u4F1A\u8BDD" })
        )
      );
      dsmOpenQuickAccessTab = (sessionId) => {
        try {
          const target = sessionId || dsmRailTarget().id || "";
          const ctl = sr || (scope.get ? scope.get("sidebarRight") : null);
          if (ctl && typeof ctl.openTabIn === "function" && target) {
            ctl.openTabIn(String(target), RAIL_KIND);
            return true;
          }
        } catch (e) {
        }
        return false;
      };
    });
  } catch (e) {
    dsmDebugLog("rail:FATAL", String(e && e.message || e));
  }
}
return module.exports; } });
//# sourceMappingURL=client.js.map
