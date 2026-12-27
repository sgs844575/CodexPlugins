const hourLabel = hour => String(hour).padStart(2, "0") + ":00";
function hourInterval(hour) {
  return hourLabel(hour) + (hour === snapshot.currentHour ? " 至今" : " – " + hourLabel(hour + 1));
}
function drawTrend() {
  if (!range) return;
  hideTip();
  const chart = $("#chart"), plot = $(".plot"), metric = $("#metric").value;
  const width = plot.clientWidth, height = plot.clientHeight;
  if (!width) return;
  const left = width < 480 ? 45 : 58, right = width - (width < 480 ? 20 : 34);
  const top = 10, bottom = height - 38;
  const { hourly, keys, last, series: models } = trendSeries(snapshot, range, days, metric);
  const series = models.map((model, i) => ({ ...model, color: palette[i % palette.length] }))
    .filter(m => !hiddenModels.has(m.name));
  const ratio = metric === "hitRate";
  const peak = Math.max(1, ...series.flatMap(m => m.values));
  const step = 10 ** Math.max(0, Math.floor(Math.log10(peak / 4)));
  const max = ratio ? 1 : peak < 4 ? peak : Math.ceil(peak / 4 / step) * step * 4;
  const x = i => left + (right - left) * i / (keys.length - 1);
  const y = n => bottom - (bottom - top) * n / max;
  const format = n => ratio ? percent(n, 2) : compact(n);
  chart.replaceChildren();
  chart.setAttribute("viewBox", `0 0 ${width} ${height}`);
  if (!series.length) {
    svg(chart, "text", { x: width / 2, y: height / 2, "text-anchor": "middle" },
      range.models.length ? "点击上方模型名称恢复曲线" : "所选时间内暂无用量");
    plot.onpointermove = plot.onkeydown = plot.onfocus = null;
    return;
  }
  const ticks = ratio ? 4 : Math.min(4, max);
  const gradient = svg(svg(chart, "defs", {}), "linearGradient", { id: "shade", x1: 0, x2: 0, y1: 0, y2: 1 });
  svg(gradient, "stop", { offset: 0, "stop-color": series[0].color, "stop-opacity": .32 });
  svg(gradient, "stop", { offset: 1, "stop-color": series[0].color, "stop-opacity": .015 });
  for (let i = 0; i <= ticks; i++) {
    const value = max * i / ticks;
    const py = y(value);
    svg(chart, "path", { d: `M${left} ${py}H${right}`, class: "grid" });
    svg(chart, "text", { x: left - 9, y: py + 4, "text-anchor": "end" },
      ratio ? percent(value) : compact(value));
  }
  const labelCount = Math.min(keys.length, Math.max(2, Math.floor((right - left) / (width < 480 ? 54 : 78)) + 1));
  // Use regular clock intervals, keeping the final 23:00 tick on narrow screens too.
  const stride = [2, 3, 4, 6, 8, 12, 23].find(n => Math.ceil(23 / n) + 1 <= labelCount);
  const indices = hourly ? keys.filter(i => i === 23 || i % stride === 0) :
    Array.from({ length: labelCount }, (_, i) => Math.round(i * (keys.length - 1) / (labelCount - 1)));
  for (const index of indices) {
    const date = keys[index];
    const label = hourly ? hourLabel(index) : width < 480 ?
      Number(date.slice(5, 7)) + "/" + Number(date.slice(8)) : shortDate(date);
    svg(chart, "text", { x: x(index), y: bottom + 24, "text-anchor": "middle",
      class: "time-label", opacity: index > last ? .52 : 1 }, label);
  }
  if (hourly) svg(chart, "path", { d: `M${x(last)} ${top}V${bottom}`, stroke: "#40709a", "stroke-dasharray": "3 4" });
  for (const { values, color } of series) {
    let path = "";
    for (const [i, value] of values.entries()) {
      if (value == null) continue;
      if (values[i - 1] == null) {
        path += `M${x(i)} ${y(value)}`;
        if (values[i + 1] == null) svg(chart, "circle", { cx: x(i), cy: y(value), r: 3, fill: color });
      } else {
        // Both control points stay within the two data points' vertical bounds.
        const mid = (x(i - 1) + x(i)) / 2;
        path += `C${mid} ${y(values[i - 1])} ${mid} ${y(value)} ${x(i)} ${y(value)}`;
      }
    }
    if (path && color === series[0].color && !ratio && last > 0) {
      svg(chart, "path", { d: path + `L${x(last)} ${bottom}H${left}Z`, fill: "url(#shade)" });
    }
    if (path) svg(chart, "path", { d: path, stroke: color, class: "trace" });
    if (values.at(-1) > 0) {
      const cx = x(last), cy = y(values.at(-1));
      svg(chart, "circle", { cx, cy, r: 7, fill: color, opacity: .22 });
      svg(chart, "circle", { cx, cy, r: 3.2, fill: color, stroke: "#fff", "stroke-width": 1.2 });
    }
  }
  const marker = svg(chart, "g", { id: "marker" });
  let index = last;
  function highlight(i, pointerY) {
    index = Math.min(last, Math.max(0, i));
    const rect = plot.getBoundingClientRect();
    const px = x(index);
    marker.replaceChildren();
    svg(marker, "path", { d: `M${px} ${top}V${bottom}`, stroke: "#777", "stroke-dasharray": "3 3" });
    const rows = [];
    for (const { name, color, values } of series) {
      const n = values[index];
      if (n != null) svg(marker, "circle", { cx: px, cy: y(n), r: 4, fill: color, stroke: "#222" });
      rows.push([name, format(n), color]);
    }
    const metricName = $("#metric").selectedOptions[0].textContent;
    const when = hourly ? "今日 " + hourInterval(index) : fullDate(keys[index]);
    showTip(rect.left + px, pointerY ?? rect.top + 40, when + " · " + metricName, rows);
  }
  plot.onpointermove = event => {
    const relative = (event.clientX - plot.getBoundingClientRect().left - left) / (right - left);
    const slot = Math.round(relative * (keys.length - 1));
    if (hourly && slot > last && last < 23) hideTip();
    else highlight(slot, event.clientY);
  };
  plot.onpointerleave = plot.onblur = hideTip;
  plot.onfocus = () => highlight(index);
  plot.onkeydown = e => {
    if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
      e.preventDefault();
      highlight(index + (e.key === "ArrowLeft" ? -1 : 1));
    }
  };
}

function renderModels() {
  const { models, totals } = range;
  const donut = $("#donut"), ranking = $("#ranking");
  set("#period-total", compact(totals.total));
  $(".center").title = compact(totals.total) + " tokens";
  donut.replaceChildren();
  ranking.replaceChildren();
  const entries = models.slice(0, 5);
  if (models.length > 5) {
    const other = models.slice(5).reduce(accumulate, counters());
    entries.push({ name: "其他模型", ...other });
  }
  const arc = { cx: 110, cy: 110, r: 89, fill: "none", "stroke-width": 37, pathLength: 100 };
  svg(donut, "circle", { ...arc, stroke: "#1e3249" });
  svg(donut, "circle", { cx: 110, cy: 110, r: 63, fill: "none", stroke: "#476688", "stroke-dasharray": "1 4" });
  if (!entries.length) ranking.append(element("p", "note", "所选时间内暂无用量"));
  let offset = 0;
  for (const [i, data] of entries.entries()) {
    const fraction = data.total / totals.total;
    const size = fraction * 100;
    const gap = entries.length === 1 ? 0 : Math.min(.44, size * .1);
    const color = palette[i];
    const wedge = svg(donut, "circle", {
      ...arc, stroke: color, "stroke-dasharray": `${size - gap} ${100 - size + gap}`,
      "stroke-dashoffset": -offset, "data-index": i,
    });
    offset += size;
    const item = element("button", "model-item");
    const title = element("span", "model-name");
    const name = element("span", "", data.name);
    name.prepend(dot(color));
    title.append(name, element("span", "model-ratio", percent(fraction)));
    item.append(title, element("span", "model-info", compact(data.total) + " tokens"));
    ranking.append(item);
    function highlight(selected) {
      [...ranking.children, ...donut.querySelectorAll("[data-index]")].forEach(node => {
        node.classList.toggle("muted", selected && node !== item && node !== wedge);
      });
    }
    for (const node of [item, wedge]) hover(node, (x, y) => {
      highlight(true);
      showTip(x, y, data.name, [
        ["总 Token", compact(data.total)], ["输入", compact(data.input)], ["缓存命中", compact(data.cached)],
        ["未命中", compact(data.uncached)], ["命中率", percent(data.hitRate, 2)], ["输出", compact(data.output)],
      ]);
    }, () => { highlight(false); hideTip(); });
  }
}

function renderTable() {
  const format = $("#precise").checked ? exact : compact;
  const columns = [
    ["total", "总 Token"], ["input", "总输入"], ["cached", "命中"], ["uncached", "未命中"],
    ["hitRate", "命中率"], ["output", "输出"], ["reasoning", "推理输出"], ["cacheWrite", "缓存写入"], ["requests", "请求"],
  ];
  const header = element("tr");
  header.append(element("th", "", group === "model" ? "模型" : days === 1 ? "时段" : "日期"));
  for (const [, label] of columns) header.append(element("th", "", label));
  $(".details thead").replaceChildren(header);
  const body = $(".details tbody");
  body.replaceChildren();
  function row(name, data) {
    const tr = element("tr");
    const label = element("th", "", name);
    label.title = name;
    label.scope = "row";
    tr.append(label);
    for (const [key] of columns) {
      const val = key === "hitRate" ? percent(data[key], 2) : format(data[key]);
      const cell = element("td", "", val);
      if (key !== "hitRate") cell.title = exact(data[key]);
      tr.append(cell);
    }
    return tr;
  }
  if (group === "model") {
    for (const model of range.models) body.append(row(model.name, model));
  } else if (days === 1) {
    for (const hour of [...snapshot.hours].reverse()) body.append(row(hourInterval(hour.hour), hour));
  } else {
    for (const day of [...range.rows].reverse()) body.append(row(day.date, day));
  }
  $(".details tfoot").replaceChildren(row("合计", range.totals));
}

function renderRange() {
  const hourly = days === 1;
  document.querySelectorAll(".period-label").forEach(label => { label.textContent = hourly ? "今日" : "近 " + days + " 日"; });
  set("#trend-heading", hourly ? "每小时 Token 趋势图" : "每日 Token 趋势图");
  set('#group [data-value="day"]', hourly ? "按小时" : "按日期");
  range = selectRange(snapshot, days);
  renderBreakdown();
  renderLegend();
  drawTrend();
  renderModels();
  renderTable();
}
$("#metric").onchange = drawTrend;
$("#precise").onchange = renderTable;
new ResizeObserver(drawTrend).observe($(".plot"));
