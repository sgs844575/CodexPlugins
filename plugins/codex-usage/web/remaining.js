const remainingModel = $("#remaining-model");
const remainingWindow = $("#remaining-window");
let remainingDays, resetTimer;

function renderRemaining() {
  clearTimeout(resetTimer);
  const current = snapshot.current;
  const windows = current?.windows ?? [];
  const available = current?.status === "live" && windows.length > 0;
  $(".remaining-controls").hidden = $(".remaining-grid").hidden = !available;
  $("#remaining-note").hidden = !available;
  $("#remaining-error").hidden = available;
  if (!available) {
    set("#remaining-kind", "");
    set("#remaining-error", current?.status === "offline" ? "当前为离线模式，未查询账号额度。" :
      "未能读取当前额度。请确认 Codex CLI 已登录且网络可用，然后刷新。上方仍可查看本机快照。");
    return;
  }

  remainingDays ??= days;
  press("#remaining-range", remainingDays);
  const key = w => JSON.stringify([w.limit, w.slot, w.minutes]);
  choices(remainingWindow, windows.map(w => [key(w), windowLabel(w)]));
  remainingWindow.hidden = windows.length < 2;
  const w = windows.find(item => key(item) === remainingWindow.value) ?? windows[0];
  const history = snapshot.quota[w.historyIndex];
  const models = history?.estimates ?? [];
  choices(remainingModel, models.length ? models.map(m => [m.name, m.name]) : [["", "暂无模型"]]);
  remainingModel.disabled = !models.length;
  const estimate = remainingForecast(snapshot, w, remainingDays, remainingModel.value);
  const plan = w.plan === "prolite" ? "Pro Lite" : w.plan;
  const expired = estimate.status === "expired";
  const left = expired ? null : w.remainingPercent;
  const time = new Date(current.checkedAt);
  set("#remaining-kind", [plan, windows.length === 1 ? windowLabel(w) : ""].filter(Boolean).join(" · "));
  set("#remaining-value", quotaPct(left));
  $(".remaining-ring").style.setProperty("--left", (left ?? 0) + "%");
  set("#remaining-used", expired ? "—" : quotaPct(w.usedPercent));
  set("#remaining-reset", quotaTime(w.resetsAt));
  set("#remaining-time", time.toLocaleTimeString("zh-CN", { hour12: false }));

  const statusText = {
    expired: "已到重置时间", unavailable: "额度不可用", blocked: "当前不可用",
    unmatched: "没有匹配记录", insufficient: "样本不足", exhausted: "0",
  };
  const explanations = {
    expired: "上次读取的额度窗口已结束，请刷新以查看新额度。",
    unavailable: "没有可用的额度读数，暂时无法估算。",
    blocked: "账号当前无法继续使用，暂时不提供可用量估算。",
    unmatched: "本机没有与当前账号、套餐和额度窗口匹配的样本。",
    insufficient: "所选时段内该模型缺少完整的额度变化或缓存记录，可切换模型或样本范围。",
    exhausted: "当前窗口的额度已用完。",
  };
  const shown = estimate.totalTokens != null;
  const total = $("#remaining-tokens");
  total.textContent = statusText[estimate.status] ?? "≈ " + compact(estimate.totalTokens);
  total.classList.toggle("unavailable", !shown);
  total.title = shown ? exact(estimate.totalTokens) + " tokens" : "";
  const sampleRange = remainingDays === 1 ? "今日" : "近 " + remainingDays + " 天";
  set("#remaining-mix", sampleRange + "命中率 " + percent(estimate.hitRate, 2) + " · " + estimate.samples + " 个有效区间");
  for (const field of ["input", "cached", "uncached", "output"]) {
    const number = estimate[field + "Tokens"];
    const node = $("#remaining-" + field);
    node.textContent = compact(number);
    node.title = number == null ? "" : exact(number) + " tokens";
  }
  set("#remaining-note", explanations[estimate.status] ??
    "按所选模型和样本时段估算，含缓存输入。账号额度由其他设备共享，实际可用量会随任务变化。" +
    (windows.length > 1 ? "各额度窗口分别估算，不能相加。" : ""));

  // Never leave a previous window's projection visible after its reset,
  // even with automatic refresh turned off.
  if (w.resetsAt && !expired) {
    resetTimer = setTimeout(renderRemaining, Math.min(2_147_483_647, Math.max(1, w.resetsAt - Date.now() + 1)));
  }
}

remainingModel.onchange = remainingWindow.onchange = renderRemaining;
onSwitch("#remaining-range", value => { remainingDays = Number(value); renderRemaining(); });
