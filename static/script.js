// Frontend: sends the form values to Python (/api/calculate) and draws the answer.
const $ = (id) => document.getElementById(id);
const inr = (n) => "₹" + Math.round(n).toLocaleString("en-IN");
const defaults = {
  ci: { start: 100000, years: 10, rate: 8 },
  sip: { start: 0, monthly: 10000, years: 15, rate: 12, step_up: 0 },
};
let mode = "ci";

function setMode(m) {
  mode = m;
  $("tab-ci").classList.toggle("on", m === "ci");
  $("tab-sip").classList.toggle("on", m === "sip");
  document.querySelectorAll("label").forEach((l) => l.classList.toggle("hidden", !l.classList.contains(m)));
  for (const [id, v] of Object.entries(defaults[m])) $(id).value = v;
  $("results").classList.add("hidden");        // hide the old result until Submit is pressed
  $("placeholder").classList.remove("hidden");
  $("error").textContent = "";
}

async function calculate() {
  const body = { mode, start: $("start").value, years: $("years").value, rate: $("rate").value };
  if (mode === "sip") { body.monthly = $("monthly").value; body.step_up = $("step_up").value; }
  else body.freq = $("freq").value;
  try {
    const res = await fetch("/api/calculate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    if (!res.ok) { $("error").textContent = data.error; return; }
    $("error").textContent = "";
    show(data);
  } catch (e) {
    $("error").textContent = "Cannot reach the Python server. Is app.py running?";
  }
}

function show(d) {
  $("placeholder").classList.add("hidden");
  $("results").classList.remove("hidden");
  $("value").textContent = inr(d.value);
  $("invested").textContent = inr(d.invested);
  $("gains").textContent = inr(d.gains);
  $("words").textContent = d.value >= 1e7 ? `about ${(d.value / 1e7).toFixed(2)} crore` : d.value >= 1e5 ? `about ${(d.value / 1e5).toFixed(2)} lakh` : "";
  $("rows").innerHTML = d.rows.map((r) =>
    `<tr><td>${r.year}</td><td>${inr(r.invested)}</td><td>${inr(r.value - r.invested)}</td><td>${inr(r.value)}</td></tr>`).join("");
  // Standing bar chart drawn as SVG: one column per year
  const W = 640, H = 260, top = d.value || 1, n = d.rows.length, bw = (W - 10) / n, step = Math.ceil(n / 12);
  let svg = "";
  d.rows.forEach((r, i) => {
    const x = 5 + i * bw + bw * 0.15, w = bw * 0.7, hi = ((H - 30) * r.invested) / top, hg = ((H - 30) * (r.value - r.invested)) / top;
    svg += `<g><title>Year ${r.year}: ${inr(r.value)}</title>
      <rect class="bar-inv" x="${x}" y="${H - 22 - hi}" width="${w}" height="${hi}"/>
      <rect class="bar-gain" x="${x}" y="${H - 22 - hi - hg}" width="${w}" height="${hg}"/></g>`;
    if (r.year === 1 || r.year % step === 0) svg += `<text x="${x + w / 2}" y="${H - 6}" text-anchor="middle">${r.year}</text>`;
  });
  svg += `<text x="5" y="12">${inr(d.value)}</text>`;
  $("chart").innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Growth chart by year">${svg}</svg>`;
}

$("tab-ci").onclick = () => setMode("ci");
$("tab-sip").onclick = () => setMode("sip");
// The result and graph appear only when Submit is clicked (or Enter is pressed in a box)
$("submit").onclick = calculate;
document.querySelectorAll("input").forEach((el) => el.addEventListener("keydown", (e) => { if (e.key === "Enter") calculate(); }));
setMode("ci");