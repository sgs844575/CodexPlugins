// The server inlines metrics.mjs in this module before the dashboard code.
const $ = selector => document.querySelector(selector);
const set = (selector, value) => { $(selector).textContent = value; };
const palette = ["#409bff", "#45c578", "#8862e9", "#ff6064", "#ff922f", "#43c7c8", "#f39bd6", "#e3c659"];
const number = new Intl.NumberFormat("zh-CN");
const exact = n => n == null ? "—" : number.format(n);
function percent(n, digits = 1) {
  if (n == null) return "—";
  if (n > 0 && n * 100 < 10 ** -digits) return "<" + 10 ** -digits + "%";
  if (n < 1 && Number((n * 100).toFixed(digits)) === 100) return ">" + (100 - 10 ** -digits).toFixed(digits) + "%";
  return Number((n * 100).toFixed(digits)) + "%";
}
const shortDate = date => Number(date.slice(5, 7)) + "月" + Number(date.slice(8)) + "日";
const fullDate = date => date.slice(0, 4) + "年" + shortDate(date);
function duration(ms) {
  const mins = Math.floor(ms / 60000);
  if (mins === 0) return ms > 0 ? "不足 1 分钟" : "—";
  return (mins >= 60 ? Math.floor(mins / 60) + " 小时 " : "") + mins % 60 + " 分钟";
}
function element(tag, cls, label) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (label != null) node.textContent = label;
  return node;
}
function svg(parent, tag, attrs, label) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (label !== undefined) node.textContent = label;
  parent.append(node);
  return node;
}
function dot(color) {
  const mark = element("i", "dot");
  mark.style.setProperty("--ink", color);
  return mark;
}

const tip = $("#tip");
function showTip(x, y, title, rows) {
  tip.replaceChildren(element("strong", "", title));
  for (const [name, value, color] of rows) {
    const row = element("div", "tip-row");
    const label = element("span", "", name);
    if (color) label.prepend(dot(color));
    row.append(label, element("strong", "", value));
    tip.append(row);
  }
  tip.hidden = false;
  const left = x + 14 + tip.offsetWidth < innerWidth ? x + 14 : x - tip.offsetWidth - 14;
  const top = y + 15 + tip.offsetHeight < innerHeight ? y + 15 : y - tip.offsetHeight - 15;
  tip.style.left = Math.max(6, Math.min(innerWidth - tip.offsetWidth - 6, left)) + "px";
  tip.style.top = Math.max(6, top) + "px";
}
function hideTip() {
  tip.hidden = true;
  $("#marker")?.replaceChildren();
}
function hover(node, show, leave = hideTip) {
  node.onpointermove = event => show(event.clientX, event.clientY);
  node.onfocus = () => {
    const rect = node.getBoundingClientRect();
    show(rect.x + rect.width / 2, rect.y + rect.height / 2);
  };
  node.onpointerleave = node.onblur = leave;
}
window.addEventListener("scroll", hideTip, true);
window.addEventListener("keydown", event => { if (event.key === "Escape") hideTip(); });

let snapshot, range, byDate;
const options = new URLSearchParams(location.hash.slice(1));
let days = options.has("today") ? 1 : options.has("30") ? 30 : 7;
let period = options.has("week") ? "week" : "day", group = "model";
const hiddenModels = new Set();

function press(selector, value) {
  for (const button of $(selector).children) button.setAttribute("aria-pressed", button.dataset.value === String(value));
}
function onSwitch(selector, callback) {
  $(selector).onclick = e => {
    const value = e.target.closest("button")?.dataset.value;
    if (!value) return;
    hideTip();
    press(selector, value);
    callback(value);
  };
}
onSwitch("#period", value => { period = value; renderCalendar(); });
onSwitch("#range", value => { days = Number(value); hiddenModels.clear(); renderRange(); });
onSwitch("#group", value => { group = value; renderTable(); });

function renderOverview() {
  const { totals, peak, longestChatMs, currentStreak, longestStreak } = snapshot.summary;
  set("#total", compact(totals.total));
  hover($("#total"), (x, y) => showTip(x, y, "全部历史 · " + compact(totals.total) + " tokens", [
    ["输入", compact(totals.input)], ["缓存命中", compact(totals.cached)], ["未命中", compact(totals.uncached)],
    ["缓存命中率", percent(totals.hitRate, 2)], ["输出", compact(totals.output)],
    ["推理输出", compact(totals.reasoning)], ["缓存写入", compact(totals.cacheWrite)],
  ]));
  set("#peak", compact(peak?.total ?? 0));
  $("#peak").title = peak ? fullDate(peak.date) + " · " + compact(peak.total) + " tokens" : "暂无用量";
  set("#longest", duration(longestChatMs));
  $("#longest").title = "单个会话各轮处理时长之和";
  set("#streak", currentStreak + " 天");
  set("#record", longestStreak + " 天");
}

function renderCalendar() {
  const weekly = period === "week", cumulative = period === "cumulative";
  const today = snapshot.today;
  const weekday = (new Date(today).getUTCDay() + 6) % 7;
  const start = shiftDate(today, -364 - weekday);
  const heat = $("#heat"), months = $("#months");
  const scroll = $(".calendar-scroll");
  const previousLeft = heat.childElementCount ? scroll.scrollLeft : null;
  heat.replaceChildren();
  months.replaceChildren();
  press("#period", period);
  const running = counters();
  if (cumulative) {
    // Older days are intentionally omitted from the dashboard payload.
    const visible = counters();
    for (const day of snapshot.days) if (day.date >= start) accumulate(visible, day);
    for (const key of Object.keys(running)) {
      if (key !== "hitRate") running[key] = snapshot.summary.totals[key] - visible[key];
    }
    accumulate(running, counters());
  }
  const cells = [];
  let month = shiftDate(start, -1).slice(0, 7);
  for (let week = 0; week < 53; week++) {
    const monday = shiftDate(start, 7 * week);
    const { cells: column, data: sum, end, activeDays } = weekCells(monday, today, byDate);
    const colMonth = end.slice(0, 7);
    if (colMonth !== month) {
      const label = element("span", "", Number(colMonth.slice(5)) + "月");
      label.style.gridColumn = (week + 1) + " / span " + Math.min(3, 53 - week);
      if (week >= 51) label.style.justifySelf = "end";
      months.append(label);
    }
    month = colMonth;
    for (const { date, day, future } of column) {
      if (future) break;
      if (cumulative && day) accumulate(running, day);
      if (weekly) {
        cells.push({ date, label: fullDate(monday) + " – " + shortDate(end), data: sum, day, activeDays });
      } else {
        cells.push({ date, label: fullDate(date), data: cumulative ? { ...running } : day ?? counters(), day });
      }
    }
  }
  const peak = Math.max(...cells.map(cell => cell.data.total));
  for (const [index, { date, label, data, day, activeDays }] of cells.entries()) {
    const button = element("button");
    const value = (weekly ? "本周 " : cumulative ? "累计 " : "") + compact(data.total) + " tokens";
    button.setAttribute("aria-label", fullDate(date) + "，" + value);
    button.tabIndex = index === cells.length - 1 ? 0 : -1;
    if (data.total && (!weekly || day?.total)) {
      button.dataset.active = "";
      const level = (data.total / peak) ** .28;
      button.style.background = `hsl(${218 - 24 * level} 84% ${24 + 41 * level}%)`;
    }
    hover(button, (x, y) => {
      const rows = [[value, weekly || cumulative || !day?.turns ? compact(data.requests) + " 次请求" : compact(day.turns) + " 轮对话"]];
      if (weekly) rows.push([activeDays + " 天活跃", shortDate(date) + " · " + compact(day?.total ?? 0) + " tokens"]);
      if (data.total) rows.push(["输入 / 输出", compact(data.input) + " / " + compact(data.output)],
        ["命中 / 未命中", compact(data.cached) + " / " + compact(data.uncached)], ["缓存命中率", percent(data.hitRate, 2)]);
      showTip(x, y, label, rows);
    });
    heat.append(button);
  }
  if (weekly) {
    for (let row = weekday + 1; row < 7; row++) heat.append(element("span", "future"));
  }
  heat.onkeydown = e => {
    const step = { ArrowRight: 7, ArrowLeft: -7, ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    const children = [...heat.querySelectorAll("button")];
    const index = children.indexOf(e.target);
    const next = children[Math.max(0, Math.min(children.length - 1, index + step))];
    e.target.tabIndex = -1;
    next.tabIndex = 0;
    next.focus();
  };
  scroll.scrollLeft = previousLeft ?? heat.scrollWidth;
}

const scroller = $(".calendar-scroll");
new ResizeObserver(() => { scroller.scrollLeft = scroller.scrollWidth; }).observe(scroller);

function renderBreakdown() {
  const data = range.totals;
  set("#hit-rate", percent(data.hitRate, 2));
  const parts = $(".meter").children;
  parts[0].style.width = 100 * data.cached / (data.input || 1) + "%";
  parts[1].style.width = 100 * data.uncached / (data.input || 1) + "%";
  $("#breakdown").replaceChildren();
  for (const [field, name, color] of [
    ["input", "总输入"], ["cached", "缓存命中", "var(--blue)"],
    ["uncached", "未命中", "var(--violet)"], ["output", "输出", "var(--green)"],
    ["reasoning", "推理输出"], ["cacheWrite", "缓存写入"],
  ]) {
    const item = element("div");
    const label = element("div", "detail-label", name);
    if (color) label.prepend(dot(color));
    item.append(label, element("strong", "", compact(data[field])));
    item.title = compact(data[field]) + " tokens";
    $("#breakdown").append(item);
  }
}

function renderLegend() {
  const legend = $("#legend");
  legend.replaceChildren();
  for (const [i, model] of range.models.entries()) {
    const button = element("button", "", model.name);
    button.prepend(dot(palette[i % palette.length]));
    button.setAttribute("aria-pressed", !hiddenModels.has(model.name));
    button.onclick = () => {
      if (hiddenModels.has(model.name)) hiddenModels.delete(model.name);
      else hiddenModels.add(model.name);
      button.setAttribute("aria-pressed", !hiddenModels.has(model.name));
      drawTrend();
    };
    legend.append(button);
  }
}
