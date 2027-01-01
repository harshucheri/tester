let DATA = [];
const BUILT = "2027-01-01";
const pct = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(1) + '%';
const pctNeg = n => '\u2212' + Math.abs(n).toFixed(1) + '%';
const rUnit = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(1) + 'R';
const rNeg = n => '\u2212' + Math.abs(n).toFixed(1) + 'R';
const rFine = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(2) + 'R';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let state = { inst: 'all', fam: 'all' };

// TradingView free plan intervals, minutes to months. Each tab is its own page.
const TFS = [['1m', '1 minute'], ['3m', '3 minute'], ['5m', '5 minute'], ['15m', '15 minute'],
             ['30m', '30 minute'], ['45m', '45 minute'], ['1h', '1 hour'], ['2h', '2 hour'],
             ['3h', '3 hour'], ['4h', '4 hour'], ['1d', '1 day'], ['1w', '1 week'], ['1mo', '1 month']];
const CUR = (document.body && document.body.dataset.tf) || '1d';
const tfLabelOf = c => (TFS.find(t => t[0] === c) || ['1d', '1 day'])[1];
const tfHref = c => (c === '1d' ? 'index.html' : c + '.html');
const rowsHere = () => DATA.filter(s => (s.tfCode || '1d') === CUR);

function tabs() {
  return '<nav class="tabs">' + TFS.map(([c, l]) => {
    const n = DATA.filter(s => (s.tfCode || '1d') === c).length;
    return '<a class="tab' + (c === CUR ? ' on' : '') + '" href="' + tfHref(c) + '">' + l + ' (' + n + ')</a>';
  }).join('') + '</nav>';
}

function sparkline(values, big) {
  if (!values || values.length < 2) return '';
  const w = 600, h = big ? 150 : 58, pad = 2;
  const min = Math.min(...values, 0), max = Math.max(...values, 1);
  const sx = i => pad + i * (w - 2 * pad) / (values.length - 1);
  const sy = v => h - pad - (v - min) * (h - 2 * pad) / (max - min || 1);
  const pts = values.map((v, i) => sx(i).toFixed(1) + ',' + sy(v).toFixed(1)).join(' ');
  return '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
    '<polyline points="' + pts + '" fill="none" stroke="currentColor" stroke-width="' + (big ? 2 : 2.5) + '" vector-effect="non-scaling-stroke" style="color:var(--teal)"/></svg>';
}

function axisChart(values, firstYear, lastYear) {
  if (!values || values.length < 2) return '';
  const max = Math.max(...values), min = Math.min(...values), mid = (max + min) / 2;
  const f = v => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(0) + 'R';
  return '<div class="chart">' +
    '<div class="yaxis"><span>' + f(max) + '</span><span>' + f(mid) + '</span><span>' + f(min) + '</span></div>' +
    '<div class="plot">' + sparkline(values, true) + '</div>' +
    '<div class="xaxis"><span>' + firstYear + '</span><span>' + lastYear + '</span></div>' +
    '</div>';
}

const THEME = (document.body && document.body.dataset.theme) || 'editorial';

function winRange(s) {
  const y = s.window.match(/\d{4}/g) || [];
  return y.length ? y[0] + '\u2013' + y[y.length - 1] : '';
}

function rowView(s) {
  return '<a class="row" href="#/' + s.id + '">' +
    '<span class="r-name">' + (s.tfLabel !== 'Daily' ? '<span class="tfbadge">' + esc(s.tfLabel) + '</span>' : '') + esc(s.name) + '</span>' +
    '<span class="r-inst">' + esc(s.inst) + '</span>' +
    '<span class="r-num strong">' + rUnit(s.netR) + '</span>' +
    '<span class="r-num">' + pct(s.net) + '</span>' +
    '<span class="r-num">' + rFine(s.expR) + '</span>' +
    '<span class="r-num">' + s.winRate + '%</span>' +
    '<span class="r-num">' + s.trades + '</span>' +
    '<span class="r-num neg">' + rNeg(s.ddR) + (s.uw ? '<em class="uw">' + s.uw + 'mo below peak</em>' : '') + '</span>' +
    '<span class="r-when">' + winRange(s) + '</span>' +
    '<span class="r-spark">' + sparkline(s.curveR, false) + '</span>' +
    '</a>';
}

function card(s) {
  return '<a class="card" href="#/' + s.id + '">' +
    '<div class="chead"><h3 class="cname">' + (s.tfLabel !== 'Daily' ? '<span class="tfbadge">' + esc(s.tfLabel) + '</span>' : '') + esc(s.name) + '</h3><span class="chip2' + (s.tfLabel !== 'Daily' ? ' tfhot' : '') + '">' + esc(s.inst) + ' \u00b7 ' + esc(s.tfLabel) + '</span></div>' +
    '<div class="hero"><b>' + rUnit(s.netR) + '</b><span>' + pct(s.net) + ' at 1% risk</span></div>' +
    '<p class="win">' + esc(s.window) + '</p>' +
    '<div class="spark">' + sparkline(s.curveR, false) + '</div>' +
    '<div class="quiet"><span>' + rFine(s.expR) + ' per trade \u00b7 ' + s.winRate + '% won \u00b7 ' + s.trades + ' trades</span>' +
    '<span>' + rNeg(s.ddR) + ' worst drawdown \u00b7 ' + (s.rr || '\u2014') + ':1 win/loss' + (s.uw ? ' \u00b7 ' + s.uw + ' months under water' : '') + '</span>' +
    (s.scope ? '<span class="scope">' + esc(s.scope) + '</span>' : '') + '</div>' +
    '</a>';
}

function listView() {
  const rows = rowsHere();
  const label = tfLabelOf(CUR);
  const head = '<div class="table-head"><span>Strategy</span><span>Market</span><span>Net R</span><span>Per cent</span><span>R / trade</span><span>Win</span><span>Trades</span><span>Worst dd</span><span>Window</span><span>Equity</span></div>';
  const body = rows.length
    ? '<div class="table">' + head + rows.map(rowView).join('') + '</div>'
    : '<div class="table">' + head + '<p class="empty">Nothing has cleared the bar at ' + label + ' yet.</p></div>';
  const lede = rows.length
    ? '<p class="lede">' + rows.length + (rows.length === 1 ? ' system' : ' systems') + ' at ' + label + '. Net R ranked, 1R is 1 per cent of starting capital per trade.</p>'
    : '';
  return tabs() +
    '<h1>Tester</h1>' + lede + body;
}

function detailView(s) {
  const years = s.yearly.map(y => '<div class="year' + (y.pct < 0 ? ' neg' : '') + '"><div class="row"><span>' + y.year + '</span><b>' + pct(y.pct) + '</b></div>' + (y.trades ? '<em>' + y.trades + (y.trades === 1 ? ' trade' : ' trades') + '</em>' : '') + '</div>').join('');
  return '<article class="detail">' +
    '<h1>' + esc(s.name) + '</h1>' +
    '<p class="fact">' + s.inst + ' \u00b7 ' + esc(s.tfLabel) + ' \u00b7 ' + esc(s.familyLabel) + '</p>' +
    '<h2>The rules</h2><ol class="steps">' + s.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
    '<h2>Equity curve</h2>' +
    '<p class="cap">Running sum of trade results in R, from ' + esc(s.window) + '. 1R is 1 per cent of starting capital, so total per cent equals total R.</p>' +
    axisChart(s.curveR, (s.window.match(/\d{4}/g)||['',''])[0], (s.window.match(/\d{4}/g)||['','']).slice(-1)[0]) +
    '<h2>Results on the test window</h2><table class="kv">' +
      '<tr><th>Trades</th><td>' + s.trades + ' (' + s.wins + ' won, ' + s.losses + ' lost)</td></tr>' +
      '<tr><th>Win rate</th><td>' + s.winRate + '%</td></tr>' +
      '<tr><th>Average win / average loss</th><td>' + (s.rr || '\u2014') + ':1</td></tr>' +
      '<tr><th>Planned</th><td>' + esc(s.planLine) + '</td></tr>' +
      '<tr><th>Average win / loss</th><td>' + rUnit(s.avgWinR) + ' / ' + rUnit(s.avgLossR) + ' <small>(' + pct(s.avgWin) + ' / ' + pct(s.avgLoss) + ')</small></td></tr>' +
      '<tr><th>Net result</th><td>' + rUnit(s.netR) + ' <small>(' + pct(s.net) + ')</small></td></tr>' +
      '<tr><th>Worst drawdown</th><td>' + rNeg(s.ddR) + ' <small>(' + pctNeg(s.dd) + ')</small></td></tr>' +
      '<tr><th>Expectancy per trade</th><td>' + rUnit(s.expR) + ' <small>(' + pct(s.exp) + ')</small></td></tr>' +
      '<tr><th>Average holding</th><td>' + s.hold + ' ' + esc(s.holdUnit) + '</td></tr>' +
      (s.uwDays ? '<tr><th>Longest time under water</th><td>' + s.uw + ' months <small>(' + s.uwDays + ' days below a previous peak)</small></td></tr>' : '') +
      (s.scope ? '<tr><th>Instrument scope</th><td>' + esc(s.scope) + '</td></tr>' : '') +
    '</table>' +
    '<p class="cap">One position at a time, fills at the ' + (s.tfLabel === 'Daily' ? 'daily close' : 'four-hour close') + ', cost ' + esc(s.costNote) + '. Position sized so the stop risks 1% of starting capital.</p>' +
    '<p class="cap">' + (s.longOnly
      ? 'The planned target is 1.5R against a 1.5 ATR stop, but most trades leave through the exit rule before the target is reached, so the win / loss ratio above is realised, not planned. Where it sits below 1, the win rate carries the result; the per-trade figure is the expectancy after costs.'
      : 'The target is 1R against a 2.0 ATR stop and trades leave on the opposite flip as well, so the win / loss ratio above is realised, not planned. The system is long and short, and the per-trade figure is the expectancy after costs.') + '</p>' +
    '<h2>Year by year</h2><div class="years">' + years + '</div>' +
    '<p class="cap">Net result per calendar year in R, with the number of trades behind it. ' + s.posY + ' of ' + s.nY + ' years positive.</p>' +
    '<h2>In-sample and unseen</h2><table class="kv">' +
      '<tr><th>In-sample, ' + esc(s.isLabel) + '</th><td>' + rUnit(s.isR) + ' <small>(' + pct(s.isNet) + ')</small></td></tr>' +
      '<tr><th>Out-of-sample, ' + esc(s.oosLabel) + '</th><td>' + rUnit(s.oosR) + ' <small>(' + pct(s.oosNet) + ')</small></td></tr>' +
      '<tr><th>Out-of-sample trades</th><td>' + s.oosTrades + ', ' + (s.oosWr || 0) + '% won</td></tr>' +
      '<tr><th>Out-of-sample drawdown</th><td>' + rNeg(s.oosDdR) + ' <small>(' + pctNeg(s.oosDd) + ')</small></td></tr>' +
    '</table><p class="cap">The rules were fixed before the ' + esc(s.oosLabel) + ' window was run. Nothing was retuned on it.</p>' +
    '<h2>Costs and neighbouring settings</h2><table class="kv">' +
      '<tr><th>At the stated cost</th><td>' + rUnit(s.netR) + ' <small>(' + pct(s.net) + ')</small></td></tr>' +
      '<tr><th>At double the cost</th><td>' + rUnit(s.twoBpR) + ' <small>(' + pct(s.twoBp) + ')</small></td></tr>' +
      '<tr><th>Neighbouring settings</th><td>' + Math.round(s.neigh * 100) + '% of ' + s.neighN + ' stop and target variants also profitable</td></tr>' +
    '</table>' +
    '<h2>Compared with simply holding</h2><table class="kv">' +
      '<tr><th>Buy and hold, same window</th><td>+' + s.bh.total_pct + '%</td></tr>' +
      '<tr><th>Its worst drawdown</th><td>' + s.bh.max_dd_pct + '%</td></tr>' +
      '<tr><th>This system</th><td>' + rUnit(s.netR) + ' (' + pct(s.net) + ') with a ' + rNeg(s.ddR) + ' drawdown</td></tr>' +
    '</table><p class="cap">' + (s.longOnly
      ? 'Every strategy here only buys. Part of each result is the instrument\u2019s own rise over the window, so read the drawdown and the unseen column next to the total.'
      : 'This one trades both directions, so the buy and hold figure is the market\u2019s own move over the same window rather than the source of the result.') + '</p>' +
    '<h2>Code</h2><pre class="code">' + esc(s.code) + '</pre>' +
    '<p class="cap">Entry and exit signals as tested. The stop is 1.5 \u00d7 ATR(14), the target 1.5\u00d7 that risk, and a position closes at the signal bar\u2019s close.</p>' +
    '<h2>Pine Script</h2>' +
    '<p class="cap">A translation of the rules tested in Python, so it can be pasted into TradingView. It has not been independently tested there: if the Pine and the Python disagree, the Python is what produced the numbers above.</p>' +
    '<pre class="code">' + esc(s.pine) + '</pre>' +
    '<a class="back" href="' + tfHref(CUR) + '">\u2190 Back to ' + tfLabelOf(CUR) + '</a></article>';
}

function render() {
  const id = location.hash.replace(/^#\/?/, '');
  const s = DATA.find(x => x.id === id);
  const stale = id && !s;
  document.getElementById('view').innerHTML = s ? detailView(s) : (stale ? '<div class="note"><b>That strategy is no longer in the library</b><p>It did not clear the 0.2R per trade bar, so it was cut. The reasons are recorded in the ledger.</p></div>' + listView() : listView());
  if (!s) {
    document.querySelectorAll('button.chip').forEach(b => b.addEventListener('click', () => {
      state[b.dataset.k] = b.dataset.v; render();
    }));
  }
  const on = document.querySelector('.tab.on');
  if (on) { const nav = on.parentElement; nav.scrollLeft = on.offsetLeft - nav.clientWidth / 2 + on.offsetWidth / 2; }
  window.scrollTo(0, 0);
}

document.getElementById('foot').innerHTML =
  'Every number on this page was computed by our own engine from raw price bars with our own cost model. An idea may come from a video, a forum or published code, but no claimed result is used or shown. The unseen window is the only part that is not fitted. Results are hypothetical, not advice, and no order is placed from this page. Built ' + BUILT + '.';

window.addEventListener('hashchange', render);

fetch('./data.json', {cache: 'no-store'})
  .then(r => r.json())
  .then(d => { DATA = d; render(); })
  .catch(() => {
    document.getElementById('view').innerHTML =
      '<div class="note"><b>Could not load data.json</b><p>Open this page over http (GitHub Pages serves it that way). Opening the file directly blocks the data fetch.</p></div>';
  });
