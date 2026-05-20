const R = 1.096775834e7;
const C = 2.99792458e8;
const H = 6.62607015e-34;
const EV = 1.602176634e-19;
const NM = 1e9;

const series = {
  Lyman: {
    n1: 1,
    color: "#a987ff",
    description: "Termina en n = 1. Sus líneas quedan en el ultravioleta."
  },
  Balmer: {
    n1: 2,
    color: "#60d6c6",
    description: "Termina en n = 2. Varias líneas caen en la región visible."
  },
  Paschen: {
    n1: 3,
    color: "#f08d5d",
    description: "Termina en n = 3. Está principalmente en el infrarrojo."
  },
  Brackett: {
    n1: 4,
    color: "#ffcb5c",
    description: "Termina en n = 4. Sus fotones tienen menor energía, en IR."
  },
  Pfund: {
    n1: 5,
    color: "#ff8aa0",
    description: "Termina en n = 5. Es una serie infrarroja de baja energía."
  },
  Humphreys: {
    n1: 6,
    color: "#8fb8ff",
    description: "Termina en n = 6. Sus líneas están en el infrarrojo lejano."
  }
};

const els = {
  seriesSelect: document.querySelector("#seriesSelect"),
  n2Range: document.querySelector("#n2Range"),
  n2Value: document.querySelector("#n2Value"),
  nMaxRange: document.querySelector("#nMaxRange"),
  nMaxValue: document.querySelector("#nMaxValue"),
  viewMode: document.querySelector("#viewMode"),
  spectrumSvg: document.querySelector("#spectrumSvg"),
  levelsSvg: document.querySelector("#levelsSvg"),
  linesTable: document.querySelector("#linesTable"),
  spectrumTitle: document.querySelector("#spectrumTitle"),
  seriesDescription: document.querySelector("#seriesDescription"),
  explanationText: document.querySelector("#explanationText"),
  selectedTransition: document.querySelector("#selectedTransition"),
  selectedWavelength: document.querySelector("#selectedWavelength"),
  selectedRegion: document.querySelector("#selectedRegion"),
  themeToggle: document.querySelector("#themeToggle"),
  rydbergForm: document.querySelector("#rydbergForm"),
  calcN1: document.querySelector("#calcN1"),
  calcN2: document.querySelector("#calcN2"),
  calcError: document.querySelector("#calcError"),
  calcTransition: document.querySelector("#calcTransition"),
  calcLambda: document.querySelector("#calcLambda"),
  calcFrequency: document.querySelector("#calcFrequency"),
  calcEnergy: document.querySelector("#calcEnergy"),
  calcRegion: document.querySelector("#calcRegion"),
  calcInterpretation: document.querySelector("#calcInterpretation")
};

function setTheme(theme) {
  const normalizedTheme = theme === "light" ? "light" : "dark";
  document.documentElement.dataset.theme = normalizedTheme;
  localStorage.setItem("hydrogen-theme", normalizedTheme);
  const isLight = normalizedTheme === "light";
  els.themeToggle.textContent = isLight ? "Modo oscuro" : "Modo claro";
  els.themeToggle.setAttribute("aria-pressed", String(isLight));
}

function initializeTheme() {
  const savedTheme = localStorage.getItem("hydrogen-theme");
  setTheme(savedTheme || "dark");
}

function wavelengthNm(n1, n2) {
  const inverse = R * (1 / n1 ** 2 - 1 / n2 ** 2);
  return (1 / inverse) * NM;
}

function photonEnergyEv(lambdaNm) {
  return (H * C) / (lambdaNm * 1e-9) / EV;
}

function frequencyHz(lambdaNm) {
  return C / (lambdaNm * 1e-9);
}

function region(lambdaNm) {
  if (lambdaNm < 380) return "UV";
  if (lambdaNm <= 750) return "Visible";
  return "IR";
}

function visibleColor(lambdaNm) {
  if (lambdaNm < 380) return "#a987ff";
  if (lambdaNm > 750) return "#f08d5d";
  if (lambdaNm < 450) return "#7b61ff";
  if (lambdaNm < 495) return "#3f8cff";
  if (lambdaNm < 570) return "#49d36d";
  if (lambdaNm < 590) return "#ffd34d";
  if (lambdaNm < 620) return "#ff9a3d";
  return "#ff4d4d";
}

function lineData(name, nMax) {
  const n1 = series[name].n1;
  const rows = [];
  for (let n2 = n1 + 1; n2 <= nMax; n2 += 1) {
    const lambda = wavelengthNm(n1, n2);
    rows.push({
      n1,
      n2,
      lambda,
      energy: photonEnergyEv(lambda),
      frequency: frequencyHz(lambda),
      region: region(lambda)
    });
  }
  return rows;
}

function clampControls() {
  const name = els.seriesSelect.value;
  const n1 = series[name].n1;
  const minN2 = n1 + 1;
  els.n2Range.min = minN2;
  els.nMaxRange.min = Math.max(minN2, 4);
  if (Number(els.nMaxRange.value) < minN2) els.nMaxRange.value = minN2;
  if (Number(els.n2Range.value) < minN2) els.n2Range.value = minN2;
  if (Number(els.n2Range.value) > Number(els.nMaxRange.value)) {
    els.n2Range.value = els.nMaxRange.value;
  }
  els.n2Range.max = els.nMaxRange.value;
}

function svgEl(name, attrs = {}) {
  const node = document.createElementNS("http://www.w3.org/2000/svg", name);
  Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, value));
  return node;
}

function drawSpectrum(rows, selected, mode, color) {
  const svg = els.spectrumSvg;
  svg.innerHTML = "";
  const width = 960;
  const height = 390;
  const pad = { left: 60, right: 26, top: 28, bottom: 54 };
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const visibleRows = mode === "visible" ? rows.filter((row) => row.region === "Visible") : rows;
  const plotted = visibleRows.length ? visibleRows : rows;
  const minLambda = Math.min(90, Math.min(...plotted.map((row) => row.lambda)) * 0.92);
  const maxLambda = Math.max(900, Math.max(...plotted.map((row) => row.lambda)) * 1.06);
  const maxEnergy = Math.max(...plotted.map((row) => row.energy)) * 1.15;
  const x = (lambda) => pad.left + ((lambda - minLambda) / (maxLambda - minLambda)) * (width - pad.left - pad.right);
  const y = (energy) => height - pad.bottom - (energy / maxEnergy) * (height - pad.top - pad.bottom);

  svg.appendChild(svgEl("rect", {
    x: x(380),
    y: pad.top,
    width: Math.max(0, x(750) - x(380)),
    height: height - pad.top - pad.bottom,
    fill: "rgba(255,203,92,0.12)"
  }));

  [380, 750].forEach((lambda) => {
    svg.appendChild(svgEl("line", {
      x1: x(lambda),
      x2: x(lambda),
      y1: pad.top,
      y2: height - pad.bottom,
      stroke: "#5b6572",
      "stroke-dasharray": "5 5"
    }));
  });

  svg.appendChild(svgEl("line", {
    x1: pad.left,
    x2: width - pad.right,
    y1: height - pad.bottom,
    y2: height - pad.bottom,
    stroke: "#718094"
  }));
  svg.appendChild(svgEl("line", {
    x1: pad.left,
    x2: pad.left,
    y1: pad.top,
    y2: height - pad.bottom,
    stroke: "#718094"
  }));

  const ticks = [100, 200, 380, 500, 656, 750, 1000, 2000, 4000, 8000].filter((tick) => tick >= minLambda && tick <= maxLambda);
  ticks.forEach((tick) => {
    const tx = x(tick);
    svg.appendChild(svgEl("line", { x1: tx, x2: tx, y1: height - pad.bottom, y2: height - pad.bottom + 6, stroke: "#718094" }));
    const label = svgEl("text", { x: tx, y: height - 24, class: "axis-label", "text-anchor": "middle" });
    label.textContent = tick;
    svg.appendChild(label);
  });

  const title = svgEl("text", { x: width / 2, y: height - 6, class: "axis-label", "text-anchor": "middle" });
  title.textContent = "Longitud de onda λ (nm)";
  svg.appendChild(title);

  rows.forEach((row, index) => {
    if (mode === "visible" && row.region !== "Visible") return;
    const isSelected = row.n2 === selected.n2;
    const showDim = mode === "selected" && !isSelected;
    const lineColor = row.region === "Visible" ? visibleColor(row.lambda) : color;
    const lx = x(row.lambda);
    const ly = y(row.energy);
    svg.appendChild(svgEl("line", {
      x1: lx,
      x2: lx,
      y1: height - pad.bottom,
      y2: ly,
      stroke: lineColor,
      "stroke-width": isSelected ? 5 : 2.5,
      opacity: showDim ? 0.18 : 0.95
    }));
    if (isSelected || mode === "all") {
      const labelY = Math.max(22, ly - 12 - (index % 2) * 18);
      const label = svgEl("text", {
        x: lx,
        y: labelY,
        class: isSelected ? "svg-title" : "spectrum-transition-label",
        "text-anchor": "middle",
        transform: `rotate(-58 ${lx} ${labelY})`,
        opacity: showDim ? 0.2 : 1
      });
      label.textContent = `${row.n2} → ${row.n1}`;
      svg.appendChild(label);
    }
  });
}

function drawLevels(selected) {
  const svg = els.levelsSvg;
  svg.innerHTML = "";
  const width = 520;
  const height = 430;
  const left = 92;
  const right = 388;
  const top = 38;
  const bottom = 358;
  const baseLevels = Array.from({ length: 8 }, (_, i) => i + 1);
  const levels = [...new Set([...baseLevels, selected.n1, selected.n2])].sort((a, b) => a - b);
  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);

  const defs = svgEl("defs");
  const marker = svgEl("marker", { id: "arrowhead", markerWidth: 10, markerHeight: 8, refX: 9, refY: 4, orient: "auto" });
  marker.appendChild(svgEl("path", { d: "M0,0 L10,4 L0,8 Z", fill: "#ffcb5c" }));
  defs.appendChild(marker);
  svg.appendChild(defs);

  const energy = (n) => -13.6 / n ** 2;
  const y = (n) => bottom - ((energy(n) + 13.6) / 13.6) * (bottom - top);
  const labelGap = 21;
  const labelYByLevel = new Map();
  let nextLabelY = top + 10;

  [...levels]
    .sort((a, b) => y(a) - y(b))
    .forEach((n) => {
      const labelY = Math.max(y(n) + 4, nextLabelY);
      labelYByLevel.set(n, Math.min(labelY, bottom + 4));
      nextLabelY = labelY + labelGap;
    });

  levels.forEach((n) => {
    const yy = y(n);
    const labelY = labelYByLevel.get(n);
    const active = n === selected.n1 || n === selected.n2;
    svg.appendChild(svgEl("line", {
      x1: left,
      x2: right,
      y1: yy,
      y2: yy,
      class: "level-line",
      stroke: active ? "#ffcb5c" : "#6f7e90",
      "stroke-width": active ? 4 : 2
    }));
    if (Math.abs(labelY - (yy + 4)) > 6) {
      svg.appendChild(svgEl("line", {
        x1: left - 7,
        x2: left - 25,
        y1: yy,
        y2: labelY - 4,
        stroke: active ? "#ffcb5c" : "#4c5968",
        "stroke-width": 1.2
      }));
      svg.appendChild(svgEl("line", {
        x1: right + 7,
        x2: right + 25,
        y1: yy,
        y2: labelY - 4,
        stroke: active ? "#ffcb5c" : "#4c5968",
        "stroke-width": 1.2
      }));
    }
    const label = svgEl("text", { x: 24, y: labelY, class: active ? "svg-title" : "svg-label" });
    label.textContent = `n = ${n}`;
    svg.appendChild(label);
    const eLabel = svgEl("text", { x: right + 34, y: labelY, class: active ? "svg-title" : "svg-label" });
    eLabel.textContent = `${energy(n).toFixed(2)} eV`;
    svg.appendChild(eLabel);
  });

  const arrowX = 250;
  svg.appendChild(svgEl("line", {
    x1: arrowX,
    x2: arrowX,
    y1: y(selected.n2) + 5,
    y2: y(selected.n1) - 8,
    class: "transition-arrow"
  }));

  const note = svgEl("text", { x: width / 2, y: 406, class: "svg-title", "text-anchor": "middle" });
  note.textContent = `Emisión: ${selected.n2} → ${selected.n1}`;
  svg.appendChild(note);
}

function renderTable(rows, selected) {
  els.linesTable.innerHTML = rows.map((row) => `
    <tr class="${row.n2 === selected.n2 ? "selected-row" : ""}">
      <td>${row.n2} → ${row.n1}</td>
      <td>${row.lambda.toFixed(2)}</td>
      <td>${row.frequency.toExponential(3)}</td>
      <td>${row.energy.toFixed(3)}</td>
      <td>${row.region}</td>
    </tr>
  `).join("");
}

function renderExplanation(name, selected) {
  const balmerNote = name === "Balmer"
    ? "En Balmer, varias transiciones terminan en n = 2 y producen fotones visibles; por eso esta serie aparece en lámparas de hidrógeno y en espectros astronómicos."
    : "Cuando el nivel final aumenta, la diferencia de energía entre niveles baja y las líneas se desplazan hacia el infrarrojo.";

  els.explanationText.innerHTML = `
    <div class="formula">1/λ = R(1/n₁² − 1/n₂²)</div>
    <p>Un electrón cae desde un nivel superior n₂ hasta un nivel inferior n₁. La energía perdida sale como un fotón.</p>
    <p>Para la transición <strong>${selected.n2} → ${selected.n1}</strong>, el fotón tiene λ = <strong>${selected.lambda.toFixed(2)} nm</strong> y energía = <strong>${selected.energy.toFixed(3)} eV</strong>.</p>
    <p>La región visible está aproximadamente entre 380 nm y 750 nm. Por debajo está el ultravioleta; por encima, el infrarrojo.</p>
    <p>${balmerNote}</p>
  `;
}

function interpretRegion(regionName, lambda) {
  if (regionName === "Visible") {
    return `Esta transición cae dentro del rango visible; su color aproximado corresponde a una longitud de onda de ${lambda.toFixed(2)} nm.`;
  }
  if (regionName === "UV") {
    return "Esta transición emite radiación ultravioleta: tiene mayor energía que la luz visible.";
  }
  return "Esta transición emite radiación infrarroja: tiene menor energía que la luz visible.";
}

function calculateCustomTransition(event) {
  if (event) event.preventDefault();
  const n1 = Number(els.calcN1.value);
  const n2 = Number(els.calcN2.value);

  if (!Number.isInteger(n1) || !Number.isInteger(n2) || n1 < 1 || n2 < 2) {
    els.calcError.textContent = "Usa niveles enteros positivos: n₁ ≥ 1 y n₂ ≥ 2.";
    return;
  }

  if (n2 <= n1) {
    els.calcError.textContent = "Para emisión, el nivel inicial debe cumplir n₂ > n₁.";
    return;
  }

  els.calcError.textContent = "";
  const lambda = wavelengthNm(n1, n2);
  const freq = frequencyHz(lambda);
  const energy = photonEnergyEv(lambda);
  const regionName = region(lambda);

  els.calcTransition.textContent = `${n2} → ${n1}`;
  els.calcLambda.textContent = `${lambda.toFixed(2)} nm`;
  els.calcFrequency.textContent = `${freq.toExponential(3)} Hz`;
  els.calcEnergy.textContent = `${energy.toFixed(3)} eV`;
  els.calcRegion.textContent = regionName;
  els.calcInterpretation.textContent = interpretRegion(regionName, lambda);
}

function update() {
  clampControls();
  const name = els.seriesSelect.value;
  const nMax = Number(els.nMaxRange.value);
  const n2 = Number(els.n2Range.value);
  const mode = els.viewMode.value;
  const rows = lineData(name, nMax);
  const selected = rows.find((row) => row.n2 === n2) || rows[0];

  els.n2Value.textContent = selected.n2;
  els.nMaxValue.textContent = nMax;
  els.spectrumTitle.textContent = `Serie de ${name}`;
  els.seriesDescription.textContent = series[name].description;
  els.selectedTransition.textContent = `${selected.n2} → ${selected.n1}`;
  els.selectedWavelength.textContent = `${selected.lambda.toFixed(2)} nm`;
  els.selectedRegion.textContent = selected.region;

  drawSpectrum(rows, selected, mode, series[name].color);
  drawLevels(selected);
  renderTable(rows, selected);
  renderExplanation(name, selected);
}

Object.keys(series).forEach((name) => {
  const option = document.createElement("option");
  option.value = name;
  option.textContent = name;
  if (name === "Balmer") option.selected = true;
  els.seriesSelect.appendChild(option);
});

["change", "input"].forEach((eventName) => {
  els.seriesSelect.addEventListener(eventName, update);
  els.n2Range.addEventListener(eventName, update);
  els.nMaxRange.addEventListener(eventName, update);
  els.viewMode.addEventListener(eventName, update);
});

els.rydbergForm.addEventListener("submit", calculateCustomTransition);
els.calcN1.addEventListener("input", calculateCustomTransition);
els.calcN2.addEventListener("input", calculateCustomTransition);
els.themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  setTheme(currentTheme === "light" ? "dark" : "light");
});

initializeTheme();
update();
calculateCustomTransition();
