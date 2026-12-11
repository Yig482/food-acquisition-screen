(() => {
  const { css, chart, axisX, axisY, tooltip, barValues, fmt } = UI;
  const C = window.COMPANIES.slice().sort((a, b) => b.total - a.total);
  const inR = C.filter((c) => c.inRange);
  const short = (n) => n.replace(/ d\.o\.o\.| d\.d\./, "").replace("Zagrebačke pekarne ", "").replace(" - mliječni proizvodi", "").replace("Perutnina Ptuj - ", "");
  const COMP = [
    ["sGrowth", "Growth", "--s1"], ["sMargin", "Margin", "--s2"], ["sBalance", "Balance sheet", "--s3"],
    ["sBrand", "Brand", "--s4"], ["sFit", "Fit with Atlantic", "--c5"], ["sExport", "Export", "--c6"],
  ];
  const pctS = (v) => (v == null ? "–" : Math.abs(v) < 0.0005 ? "0.0%" : (v > 0 ? "+" : "") + (v * 100).toFixed(1) + "%");

  // ---------- Shortlist ----------
  const SHORT = [
    { name: "Koestlin d.d.", why: "Biscuits and wafers that sit next to Smoki and Najlepše želje. Strong balance sheet; revenue slightly down.", slot: 1 },
    { name: "Zigante tartufi d.o.o.", why: "Premium truffle products with an export brand. Family owned; flat revenue.", slot: 2 },
    { name: "Pivovara Daruvar d.o.o.", why: "Staročeško beer, growing 11% a year with a 5% margin. Thin equity after a recent recovery.", slot: 3 },
  ];
  function cards() {
    document.getElementById("shortCards").innerHTML = SHORT.map((s) => {
      const c = C.find((x) => x.name === s.name);
      return `
      <article class="card" style="--c: var(--s${s.slot})">
        <div class="card-head"><span class="card-name">${short(c.name)}</span><span class="rank">#${c.rank} · ${c.total.toFixed(1)} pts</span></div>
        <p class="card-profile">${c.what} · ${c.city}</p>
        <div class="hero-num">${fmt.eurm(c.rev25)}</div>
        <div class="hero-label">revenue 2025</div>
        <div class="kpis">
          <div><div class="kpi-label">Growth a year</div><div class="kpi-val">${pctS(c.cagr)}</div></div>
          <div><div class="kpi-label">Net margin</div><div class="kpi-val">${fmt.pct(c.netMargin, 1)}</div></div>
          <div><div class="kpi-label">Equity ratio</div><div class="kpi-val">${fmt.pct(c.eqRatio)}</div></div>
          <div><div class="kpi-label">Employees</div><div class="kpi-val">${c.emp}</div></div>
        </div>
        <p class="card-what">${s.why}<br><span class="muted-small">Owner: ${c.owner}</span></p>
      </article>`;
    }).join("");
  }

  // ---------- Explorer ----------
  const METRICS = [
    { key: "total", label: "Total score", desc: "Score out of 100, split into its six parts. Grey names are outside the €4–55m size range.", stacked: true },
    { key: "rev25", label: "Revenue 2025", desc: "Total revenue 2025, EUR million.", f: (v) => fmt.eurm(v) },
    { key: "cagr", label: "Growth", desc: "Revenue growth per year, 2023–2025.", f: pctS },
    { key: "netMargin", label: "Net margin", desc: "Net profit as a share of revenue, 2025. The dashed line is the 4.4% benchmark from Atlantic, Podravka and Kraš.", f: (v) => fmt.pct(v, 1) },
    { key: "eqRatio", label: "Equity ratio", desc: "Equity as a share of total assets, 2025. Below zero = negative equity.", f: (v) => fmt.pct(v) },
  ];
  let m = METRICS[0], mode = "chart";
  UI.pills(document.getElementById("metricPicker"), METRICS, (x) => { m = x; explorer(); });
  UI.segToggle((v) => { mode = v; explorer(); });

  function explorer() {
    document.getElementById("metricDesc").textContent = m.desc;
    document.getElementById("explorerChartBox").hidden = mode !== "chart";
    document.getElementById("explorerTable").hidden = mode !== "table";
    document.getElementById("metricNote").textContent = m.key === "netMargin" ? "Zvečevo's margin (−68%) is cut off at −20% so the other bars stay readable." : "";
    const rows = m.stacked ? C : C.slice().sort((a, b) => (b[m.key] ?? -9) - (a[m.key] ?? -9));
    document.getElementById("legend").innerHTML = m.stacked
      ? COMP.map(([, l, v]) => `<span><i style="background:${css(v)}"></i>${l}</span>`).join("")
      : `<span><i style="background:${css("--s2")}"></i>In size range</span><span><i style="background:${css("--text-3")}"></i>Outside size range</span>`;
    if (mode === "table") {
      const head = m.stacked ? ["Company", ...COMP.map((c) => c[1]), "Total"] : ["Company", m.label];
      document.getElementById("explorerTable").innerHTML = `<table><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((c) =>
        `<tr class="${c.inRange ? "" : "out"}"><td class="l">${short(c.name)}</td>${m.stacked ? COMP.map(([k]) => `<td>${c[k]}</td>`).join("") + `<td><b>${c.total.toFixed(1)}</b></td>` : `<td>${m.f(c[m.key])}</td>`}</tr>`).join("")}</tbody></table>`;
      return;
    }
    const labels = rows.map((c) => short(c.name));
    const tickColor = (ctx) => (rows[ctx.index] && rows[ctx.index].inRange ? css("--text-2") : css("--text-3"));
    let datasets, xScale, plugins = [];
    if (m.stacked) {
      datasets = COMP.map(([k, l, v]) => ({ label: l, data: rows.map((c) => c[k]), backgroundColor: rows.map((c) => (c.inRange ? css(v) : css("--grid"))), stack: "s", maxBarThickness: 18 }));
      xScale = { stacked: true, max: 100, grid: { color: css("--grid") }, border: { display: false }, ticks: { maxTicksLimit: 6 } };
    } else {
      const clip = m.key === "netMargin" ? -0.2 : null;
      datasets = [{ data: rows.map((c) => (clip != null && c[m.key] < clip ? clip : c[m.key])), backgroundColor: rows.map((c) => (c.inRange ? css("--s2") : css("--text-3"))), borderRadius: 3, maxBarThickness: 18, raw: rows.map((c) => c[m.key]) }];
      xScale = { grid: { color: css("--grid") }, border: { display: false }, ticks: { maxTicksLimit: 6, callback: (v) => (m.key === "rev25" ? "€" + v + "m" : Math.round(v * 100) + "%") } };
      if (m.key === "netMargin") plugins.push(benchLine());
    }
    chart("explorerChart", {
      type: "bar",
      data: { labels, datasets },
      plugins,
      options: {
        indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: xScale, y: { stacked: !!m.stacked, grid: { display: false }, border: { color: css("--border") }, ticks: { autoSkip: false, color: tickColor, font: { size: 11 } } } },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: {
          label: (c) => (m.stacked ? ` ${c.dataset.label}: ${c.raw}` : ` ${m.label}: ${m.f(c.dataset.raw[c.dataIndex])}`),
          footer: (items) => (m.stacked ? `Total: ${rows[items[0].dataIndex].total.toFixed(1)}` : ""),
        } }) },
      },
    });
  }
  const tall = () => { const box = document.getElementById("explorerChartBox"); box.style.height = "620px"; };

  function benchLine() {
    return { id: "bench", afterDatasetsDraw(ch) {
      const x = ch.scales.x.getPixelForValue(window.BENCH_MARGIN), a = ch.chartArea, ctx = ch.ctx;
      ctx.save(); ctx.strokeStyle = css("--text"); ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(x, a.top); ctx.lineTo(x, a.bottom); ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle = css("--text"); ctx.font = "600 11px Inter, system-ui, sans-serif"; const lab = "Benchmark 4.4%", w = ctx.measureText(lab).width; ctx.fillText(lab, x + 5 + w > a.right ? x - 5 - w : x + 5, a.bottom - 6); ctx.restore();
    } };
  }

  // ---------- Findings ----------
  function findings() {
    const top = inR.slice(0, 8);
    chart("f1Chart", {
      type: "bar",
      data: { labels: top.map((c) => short(c.name)), datasets: COMP.map(([k, l, v]) => ({ label: l, data: top.map((c) => c[k]), backgroundColor: css(v), stack: "s", maxBarThickness: 16 })) },
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: { stacked: true, max: 70, grid: { color: css("--grid") }, border: { display: false }, ticks: { maxTicksLimit: 5 } }, y: { stacked: true, grid: { display: false }, border: { color: css("--border") }, ticks: { font: { size: 11 } } } },
        plugins: { legend: { display: true, position: "bottom", labels: { boxWidth: 9, boxHeight: 9, usePointStyle: true, pointStyle: "rectRounded", font: { size: 11 } } },
          tooltip: tooltip({ callbacks: { footer: (i) => `Total ${top[i[0].dataIndex].total.toFixed(1)} · owner: ${top[i[0].dataIndex].owner}` } }) } },
    });
    const pts = inR.map((c) => ({ x: +(c.sGrowth + c.sMargin + c.sBalance).toFixed(1), y: c.sFit, c }));
    const hi = ["Koestlin d.d.", "Kandit d.o.o.", "Zvečevo d.d.", "Zigante tartufi d.o.o.", "Pivovara Daruvar d.o.o.", "Zagrebačke pekarne Klara d.d.", "Bobis d.o.o."];
    chart("f2Chart", {
      type: "scatter",
      data: { datasets: [{ data: pts, backgroundColor: pts.map((p) => (p.y >= 15 ? css("--s1") : css("--text-3"))), pointRadius: 6, pointHoverRadius: 8 }] },
      plugins: [{ id: "names", afterDatasetsDraw(ch) {
        const ctx = ch.ctx; ctx.save(); ctx.font = "500 11px Inter, system-ui, sans-serif"; ctx.fillStyle = css("--text-2");
        ch.getDatasetMeta(0).data.forEach((p, i) => { if (!hi.includes(pts[i].c.name)) return; const right = p.x > ch.chartArea.right - 90; ctx.textAlign = right ? "right" : "left"; ctx.fillText(short(pts[i].c.name), p.x + (right ? -9 : 9), p.y + 4); });
        ctx.restore();
      } }],
      options: { responsive: true, maintainAspectRatio: false, layout: { padding: { right: 10, top: 6 } },
        scales: {
          x: { min: -2, max: 56, ticks: { callback: (v) => (v < 0 ? "" : v) }, grid: { color: css("--grid") }, border: { display: false }, title: { display: true, text: "Financial score (of 55)" } },
          y: { min: 0, max: 20, grid: { color: css("--grid") }, border: { display: false }, title: { display: true, text: "Fit with Atlantic (of 20)" } },
        },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => ` ${short(c.raw.c.name)}: financial ${c.raw.x}, fit ${c.raw.y}` } }) } },
    });
    const nm = inR.slice().sort((a, b) => b.netMargin - a.netMargin);
    chart("f3Chart", {
      type: "bar",
      data: { labels: nm.map((c) => short(c.name)), datasets: [{ data: nm.map((c) => Math.max(c.netMargin, -0.2)), raw: nm.map((c) => c.netMargin),
        backgroundColor: nm.map((c) => (c.netMargin < 0 ? css("--s4") : c.netMargin >= window.BENCH_MARGIN ? css("--s3") : css("--text-3"))), borderRadius: 3, maxBarThickness: 14 }] },
      plugins: [benchLine()],
      options: { indexAxis: "y", responsive: true, maintainAspectRatio: false,
        scales: { x: { min: -0.2, max: 0.2, grid: { color: css("--grid") }, border: { display: false }, ticks: { callback: (v) => Math.round(v * 100) + "%", maxTicksLimit: 5 } },
          y: { grid: { display: false }, border: { color: css("--border") }, ticks: { autoSkip: false, font: { size: 11 } } } },
        plugins: { legend: { display: false }, tooltip: tooltip({ callbacks: { label: (c) => ` Net margin ${fmt.pct(c.dataset.raw[c.dataIndex], 1)}` } }) } },
    });
  }

  function fullTable() {
    document.getElementById("fullTable").innerHTML = `<table><thead><tr><th>#</th><th class="l">Company</th><th class="l">What they do</th><th>Revenue 2025</th><th>Growth / yr</th><th>Net margin</th><th>Equity ratio</th><th>Score</th></tr></thead><tbody>${C.map((c) => `
      <tr class="${c.inRange ? "" : "out"}" title="${c.notes.replace(/"/g, "&quot;")}"><td>${c.inRange ? c.rank : "–"}</td><td class="l"><a href="${c.source}" target="_blank" rel="noopener">${short(c.name)}</a><br><span class="muted-small">${c.city}</span></td>
      <td class="l wrapcell">${c.what}<br><span class="muted-small">Owner: ${c.owner}</span></td><td>${fmt.eurm(c.rev25)}</td><td>${pctS(c.cagr)}</td><td>${fmt.pct(c.netMargin, 1)}</td><td>${fmt.pct(c.eqRatio)}</td><td><b>${c.total.toFixed(1)}</b></td></tr>`).join("")}</tbody></table>`;
  }

  tall();
  cards();
  fullTable();
  UI.sources(window.SOURCES);
  UI.onRender(explorer);
  UI.onRender(findings);
  UI.start();
})();
