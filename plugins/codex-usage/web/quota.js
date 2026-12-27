const quotaFilter = $("#quota-window");
const quotaModel = $("#quota-model");
const quotaPercent = $("#quota-percent");
const quotaDate = $("#quota-date");
let quotaDays, selectedDate, activeWindow, activeQuotaRange;

function quotaTime(ms) {
  if (!ms) return "未提供";
  const d = new Date(ms);
  const pad = n => String(n).padStart(2, "0");
  return `${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
const quotaPct = value => value == null ? "—" : percent(value / 100, 2);
const pointCount = value => value == null ? "—" : String(Number(value.toFixed(2)));

function windowLabel(w) {
  const unit = !w.minutes ? "" : w.minutes % 1440 === 0 ? w.minutes / 1440 + " 天" :
    w.minutes % 60 === 0 ? w.minutes / 60 + " 小时" : w.minutes + " 分钟";
  const slot = w.slot === "primary" ? "主额度" : "次额度";
  const account = snapshot.quota.some(q => q.accountIndex > 1) ? "账号 " + w.accountIndex : "";
  return [account, w.limit === "codex" ? "" : w.limit, unit, slot].filter(Boolean).join(" · ");
}

// Keep the open dropdown and its current selection on background refreshes.
function choices(select, items) {
  if (select.options.length === items.length &&
      items.every(([value, name], i) => select.options[i].value === value && select.options[i].text === name)) return;
  const current = select.value;
  select.replaceChildren(...items.map(([value, name]) => new Option(name, value)));
  if (items.some(([value]) => value === current)) select.value = current;
}

function drawEstimate() {
  if (!activeWindow || !activeQuotaRange) return;
  const model = activeQuotaRange.estimates.find(m => m.name === quotaModel.value);
  const n = Number(quotaPercent.value);
  const result = model && convertQuota(model, n);
  const available = result?.totalTokens != null;
  const when = quotaDays === 1 ? (activeQuotaRange.end === snapshot.today ? "今日" : shortDate(activeQuotaRange.end)) :
    "近 " + quotaDays + " 天";
  set("#quota-sample-period", when + "样本");
  const hitRate = model?.hitRate == null ? "命中率未知" : when + "命中率 " + percent(model.hitRate, 2);
  set("#quota-tokens", available ? "≈ " + compact(result.totalTokens) : "样本不足");
  set("#quota-mix", hitRate + " · " + (model?.samples ?? 0) + " 个有效区间");
  set("#quota-estimate-info", available ?
    `输入 ${compact(result.inputTokens)}（命中 ${compact(result.cachedTokens)}） · 输出 ${compact(result.outputTokens)}` :
    !model ? "所选时段没有该模型的额度记录。" :
    model.hitRate == null ? "所选时段缺少完整的缓存记录。" : "所选时段的单模型有效区间不足。");
  const over = activeWindow.remainingPercent != null && n > activeWindow.remainingPercent;
  const warning = activeWindow.expired ? "窗口已过期，换算仅供参考。" :
    over ? "所选比例超过最近记录的剩余额度，仅作假设换算。" : "";
  set("#quota-warning", warning);
  $("#quota-warning").hidden = !warning;
  const total = $("#quota-tokens");
  total.onpointermove = total.onfocus = null;
  if (available) hover(total, (x, y) => showTip(x, y, model.name + " · " + n + "% 额度", [
    ["预计总量", compact(result.totalTokens)], ["输入", compact(result.inputTokens)],
    ["缓存命中", compact(result.cachedTokens)], ["未命中", compact(result.uncachedTokens)],
    ["输出", compact(result.outputTokens)], ["每 1% 约合", compact(Math.round(model.tokensPerPercent))],
  ]));
}

function quotaChart(data) {
  const chart = $("#quota-chart");
  const daily = quotaDays === 1;
  const showBalance = $("#quota-metric").value === "remaining";
  const rows = new Map(data.rows.map(row => [daily ? row.hour : row.date, row]));
  const length = daily ? 24 : quotaDays;
  const ceiling = showBalance ? 100 : Math.max(1, ...data.rows.map(row => row.points ?? 0));
  const label = key => daily ? hourLabel(key) : Number(key.slice(5, 7)) + "/" + Number(key.slice(8));
  const amount = row => showBalance ? 100 - row.lastUsed : row.points;
  const format = n => showBalance ? quotaPct(n) : pointCount(n);
  const positions = daily ? [0, 6, 12, 18, 23] : quotaDays === 30 ? [0, 7, 14, 21, 29] : [0, 1, 2, 3, 4, 5, 6];
  chart.replaceChildren();
  const axis = element("div", "quota-axis");
  for (const tick of [ceiling, ceiling / 2, 0]) axis.append(element("span", "", format(tick)));
  chart.append(axis);
  const bars = element("div", "quota-bars");
  chart.append(bars);
  const body = $("#quota-ledger tbody");
  body.replaceChildren();

  for (let i = 0; i < length; i++) {
    const key = daily ? i : shiftDate(data.start, i);
    const row = rows.get(key);
    const future = daily && data.end === snapshot.today && i > snapshot.currentHour;
    const title = daily ? shortDate(data.end) + " " + label(key) : fullDate(key);
    const button = element("button", "quota-bar");
    const value = row ? amount(row) : null;
    const missing = future ? "尚未到达" : !row ? "未记录" : "没有可比较的快照";
    button.setAttribute("aria-label", title + "，" + (value == null ? missing :
      showBalance ? "剩余 " + quotaPct(value) : "消耗 " + pointCount(value) + " 个百分点"));
    if (value != null) {
      const fill = element("span", "quota-fill");
      fill.style.height = Math.max(0, value * 100 / ceiling) + "%";
      button.append(fill);
    } else if (!future) button.append(element("span", "quota-gap"));
    if (positions.includes(i)) button.append(element("span", "quota-tick", label(key)));
    if (future) button.disabled = true;
    else {
      hover(button, (x, y) => showTip(x, y, title, !row ? [["额度", missing]] : [
        ["观测消耗", row.points == null ? "无法计算" : pointCount(row.points) + " 个百分点"],
        ["首次 / 末次已用", quotaPct(row.firstUsed) + " / " + quotaPct(row.lastUsed)],
        ["末次剩余", quotaPct(100 - row.lastUsed)],
        ["快照 / 窗口切换", compact(row.readings) + " / " + row.resets],
      ]));
      if (!daily) button.onclick = () => {
        selectedDate = key === snapshot.today ? null : key;
        quotaDays = 1;
        hideTip();
        renderQuota();
      };
    }
    bars.append(button);
    if (!row) continue;
    const tr = element("tr");
    tr.append(element("th", "", daily ? label(key) : key));
    for (const item of [quotaPct(row.firstUsed), quotaPct(row.lastUsed), quotaPct(100 - row.lastUsed),
      pointCount(row.points), row.resets, exact(row.readings)]) tr.append(element("td", "", item));
    body.prepend(tr);
  }
  const suffix = daily ? data.rows.length + " 个小时有记录" : data.daysWithReadings + " / " + quotaDays + " 天有记录";
  set("#quota-coverage", [suffix, data.resets ? data.resets + " 次窗口切换" : "",
    daily ? "按小时统计" : "点击日期查看分时"].filter(Boolean).join(" · "));
  set("#quota-change", data.points == null ? "—" : pointCount(data.points) + " 个百分点");
  $("#quota-expand").disabled = !data.rows.length;
  $("#quota-ledger").hidden = !data.rows.length || $("#quota-expand").getAttribute("aria-expanded") !== "true";
}

function renderQuota() {
  const windows = snapshot.quota ?? [];
  $("#quota-empty").hidden = windows.length > 0;
  $("#quota-body").hidden = $(".quota-controls").hidden = !windows.length;
  if (!windows.length) {
    activeWindow = null;
    activeQuotaRange = null;
    set("#quota-kind", "");
    return;
  }
  quotaDays ??= days;
  press("#quota-range", quotaDays);
  quotaDate.hidden = quotaDays !== 1;
  quotaDate.min = shiftDate(snapshot.today, -29);
  quotaDate.max = snapshot.today;
  if (selectedDate && selectedDate < quotaDate.min) selectedDate = null;
  if (document.activeElement !== quotaDate) quotaDate.value = selectedDate || snapshot.today;

  const key = q => JSON.stringify([q.accountIndex, q.limit, q.slot, q.minutes]);
  choices(quotaFilter, windows.map(w => [key(w), windowLabel(w)]));
  quotaFilter.hidden = windows.length < 2;
  const w = activeWindow = windows.find(w => key(w) === quotaFilter.value) ?? windows[0];
  const plan = w.plan === "prolite" ? "Pro Lite" : w.plan;
  set("#quota-kind", [plan, windows.length === 1 ? windowLabel(w) : ""].filter(Boolean).join(" · "));
  set("#quota-caption", w.expired ? "上次窗口已过期" : "最近记录的剩余额度");
  set("#quota-left", quotaPct(w.remainingPercent));
  set("#quota-used", (w.expired ? "上次已用 " : "已用 ") + quotaPct(w.usedPercent));
  $(".quota-track div").style.width = (w.remainingPercent ?? 0) + "%";
  set("#quota-at", quotaTime(w.observedAt));
  set("#quota-reset", quotaTime(w.resetsAt));
  activeQuotaRange = quotaRange(w, quotaDays === 1 && selectedDate ? selectedDate : snapshot.today, quotaDays);
  quotaChart(activeQuotaRange);
  // Keep the model selected even if this range has no samples for it.
  choices(quotaModel, w.estimates.length ? w.estimates.map(m => [m.name, m.name]) : [["", "暂无模型"]]);
  quotaModel.disabled = !w.estimates.length;
  drawEstimate();
}

choices(quotaPercent, quotaPercents.map(n => [String(n), n + "%"]));
quotaPercent.onchange = quotaModel.onchange = drawEstimate;
$("#quota-metric").onchange = quotaFilter.onchange = renderQuota;
onSwitch("#quota-range", value => { quotaDays = Number(value); selectedDate = null; renderQuota(); });
quotaDate.onchange = () => {
  selectedDate = quotaDate.validity.valid && quotaDate.value !== snapshot.today ? quotaDate.value : null;
  quotaDate.value = selectedDate || snapshot.today;
  renderQuota();
};
$("#quota-expand").onclick = () => {
  const open = $("#quota-ledger").hidden;
  $("#quota-ledger").hidden = !open;
  $("#quota-expand").setAttribute("aria-expanded", open);
  set("#quota-expand", open ? "收起变动明细" : "展开变动明细");
};
