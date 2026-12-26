const HISTORY_KEY = "history:records";

function getRecords() {
  try {
    return JSON.parse(userStore.getItem(HISTORY_KEY) || "[]");
  } catch (_) {
    return [];
  }
}

function saveRecords(list) {
  userStore.setItem(HISTORY_KEY, JSON.stringify(list));
}

function attemptCount(k) {
  return getRecords().filter((r) => r.id === k).length;
}

function attemptLabel(k) {
  return "Lượt " + (attemptCount(k) + 1);
}

function recordFor(k, state) {
  const items = ordered(k, state);
  const mc = totalMC(items);
  const right = items.filter((q, j) => !essay(q) && q.a === state.answers[j]).length;
  const written = items.filter((q, j) => essay(q) && state.answers[j]).length;
  const ch = state.chapter || "";
  const chText = ch && typeof chapterLabel === "function" ? " · " + chapterLabel(ch, k) : "";
  return {
    id: k,
    chapter: ch,
    name: (sets[k] ? sets[k].name : k) + chText,
    attemptId: state.attemptId || String(Date.now()),
    mode: state.mode || "practice",
    doneAt: Date.now(),
    elapsed: state.elapsed || 0,
    total: items.length,
    answered: Object.keys(state.answers || {}).length,
    mc,
    right,
    written
  };
}

function rememberRecord(rec) {
  const list = getRecords();
  if (list.some((x) => x.attemptId === rec.attemptId && x.id === rec.id)) return;
  list.unshift(rec);
  saveRecords(list.slice(0, 300));
}

async function hydrate() {
  return true;
}

function pushState() {}
function flush() {}
