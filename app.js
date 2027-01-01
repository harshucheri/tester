let DATA = [];
const BUILT = "2027-01-01";
const pct = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(2) + '%';
const pctNeg = n => '\u2212' + Math.abs(n).toFixed(2) + '%';
const rUnit = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(1) + 'R';
const rNeg = n => '\u2212' + Math.abs(n).toFixed(1) + 'R';
const rFine = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(2) + 'R';
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let state = { inst: 'all', fam: 'all' };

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

function card(s) {
  return '<a class="card" href="#/' + s.id + '">' +
    '<div class="chead"><h3 class="cname">' + esc(s.name) + '</h3><span class="chip2">' + esc(s.inst) + ' \u00b7 Daily</span></div>' +
    '<div class="hero"><b>' + rUnit(s.netR) + '</b><span>' + pct(s.net) + ' at 0.5% risk</span></div>' +
    '<div class="spark">' + sparkline(s.curveR, false) + '</div>' +
    '<div class="quiet"><span>' + rFine(s.expR) + ' per trade \u00b7 ' + s.winRate + '% won \u00b7 ' + s.trades + ' trades</span>' +
    '<span>' + rNeg(s.ddR) + ' worst drawdown \u00b7 ' + (s.rr || '\u2014') + ':1 win/loss</span></div>' +
    '</a>';
}

function listView() {
  const sizing = '<div class="note"><b>How every position is sized</b><p>0.5 per cent of starting capital risked per trade, held constant for the whole test. Position size is worked back from the stop distance, so a volatile setup takes less notional and a quiet one more. 1R is that 0.5 per cent, so total per cent is total R times 0.5.</p></div>';
  const failed = '<div class="note"><b>What did not make it, and why</b><p>Most of what was tested failed, and it stays in the ledger rather than on this page. RSI(2) made the largest total of anything tested, 103R, and still lost its place: it earns 0.135R a trade and gets there on 764 trades. Below 0.2R a trade, volume is not edge. The FX majors produced nothing that cleared the bar at all - long-only trend and mean reversion have no drift to harvest in a two-sided market, and the spread takes the rest.</p></div>';
  const intraday = '<div class="note"><b>Nothing intraday has a card</b><p>That is a limit of the data, not a verdict on intraday trading. Free feeds give about one week of 1-minute bars and about two months of 5 to 45-minute bars, far too little to judge a strategy. It does not mean intraday trading has no edge.</p></div>';
  return '<h1>Tester</h1>' +
    '<p class="lede">' + DATA.length + ' systems that survived a window they were not tuned on, neighbouring settings, and double the assumed cost. Every one earns at least 0.2R per trade. The numbers are ours, from raw bars, with no claimed result from anyone else.</p>' +
    '<p class="count">Ranked by absolute net R. Every window here runs 24 to 25 years, so ranking by R a year gives the same order.</p>' + '<div class="grid">' + DATA.map(card).join('') + '</div>' +
    '<section class="notes"><h2 class="notes-head">Notes</h2>' + sizing + failed + intraday + '</section>';
}

function detailView(s) {
  const years = s.yearly.map(y => '<div class="year' + (y.pct < 0 ? ' neg' : '') + '"><div class="row"><span>' + y.year + '</span><b>' + pct(y.pct) + '</b></div>' + (y.trades ? '<em>' + y.trades + (y.trades === 1 ? ' trade' : ' trades') + '</em>' : '') + '</div>').join('');
  return '<article class="detail">' +
    '<h1>' + esc(s.name) + '</h1>' +
    '<p class="fact">' + s.inst + ' \u00b7 Daily \u00b7 ' + esc(s.familyLabel) + '</p>' +
    '<h2>The rules</h2><ol class="steps">' + s.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
    '<h2>Equity curve</h2>' + axisChart(s.curveR, s.window.slice(0, 4), s.window.slice(-4)) +
    '<p class="cap">Running sum of trade results in R, from ' + esc(s.window) + '. 1R is 0.5 per cent of starting capital, so total per cent is total R times 0.5.</p>' +
    '<h2>Results on the test window</h2><table class="kv">' +
      '<tr><th>Trades</th><td>' + s.trades + ' (' + s.wins + ' won, ' + s.losses + ' lost)</td></tr>' +
      '<tr><th>Win rate</th><td>' + s.winRate + '%</td></tr>' +
      '<tr><th>Average win / average loss</th><td>' + (s.rr || '\u2014') + ':1</td></tr>' +
      '<tr><th>Planned</th><td>1.5R target against a 1.5 ATR stop</td></tr>' +
      '<tr><th>Average win / loss</th><td>' + rUnit(s.avgWinR) + ' / ' + rUnit(s.avgLossR) + ' <small>(' + pct(s.avgWin) + ' / ' + pct(s.avgLoss) + ')</small></td></tr>' +
      '<tr><th>Net result</th><td>' + rUnit(s.netR) + ' <small>(' + pct(s.net) + ')</small></td></tr>' +
      '<tr><th>Worst drawdown</th><td>' + rNeg(s.ddR) + ' <small>(' + pctNeg(s.dd) + ')</small></td></tr>' +
      '<tr><th>Expectancy per trade</th><td>' + rUnit(s.expR) + ' <small>(' + pct(s.exp) + ')</small></td></tr>' +
      '<tr><th>Average holding</th><td>' + s.hold + ' days</td></tr>' +
    '</table>' +
    '<p class="cap">One position at a time, fills at the daily close, 0.01% cost per side (\u20b910 on \u20b91,00,000, \u20b920 round trip). Position sized so the stop risks 0.5% of starting capital.</p>' +
    '<p class="cap">The planned target is 1.5R against a 1.5 ATR stop, but most trades leave through the exit rule before the target is reached, so the win / loss ratio above is realised, not planned. Where it sits below 1, the win rate carries the result; the per-trade figure is the expectancy after costs.</p>' +
    '<h2>Year by year</h2><div class="years">' + years + '</div>' +
    '<p class="cap">Net result per calendar year in R, with the number of trades behind it. ' + s.posY + ' of ' + s.nY + ' years positive.</p>' +
    '<h2>In-sample and unseen</h2><table class="kv">' +
      '<tr><th>In-sample, 2002 to 2021</th><td>' + rUnit(s.isR) + ' <small>(' + pct(s.isNet) + ')</small></td></tr>' +
      '<tr><th>Out-of-sample, 2022 to 2026</th><td>' + rUnit(s.oosR) + ' <small>(' + pct(s.oosNet) + ')</small></td></tr>' +
      '<tr><th>Out-of-sample trades</th><td>' + s.oosTrades + ', ' + (s.oosWr || 0) + '% won</td></tr>' +
      '<tr><th>Out-of-sample drawdown</th><td>' + rNeg(s.oosDdR) + ' <small>(' + pctNeg(s.oosDd) + ')</small></td></tr>' +
    '</table><p class="cap">The rules were fixed before the 2022 to 2026 window was run. Nothing was retuned on it.</p>' +
    '<h2>Costs and neighbouring settings</h2><table class="kv">' +
      '<tr><th>At the stated cost</th><td>' + rUnit(s.netR) + ' <small>(' + pct(s.net) + ')</small></td></tr>' +
      '<tr><th>At double the cost</th><td>' + rUnit(s.twoBpR) + ' <small>(' + pct(s.twoBp) + ')</small></td></tr>' +
      '<tr><th>Neighbouring settings</th><td>' + Math.round(s.neigh * 100) + '% of 12 stop and target variants also profitable out of sample</td></tr>' +
    '</table>' +
    '<h2>Compared with simply holding</h2><table class="kv">' +
      '<tr><th>Buy and hold, same window</th><td>+' + s.bh.total_pct + '%</td></tr>' +
      '<tr><th>Its worst drawdown</th><td>' + s.bh.max_dd_pct + '%</td></tr>' +
      '<tr><th>This system</th><td>' + rUnit(s.netR) + ' (' + pct(s.net) + ') with a ' + rNeg(s.ddR) + ' drawdown</td></tr>' +
    '</table><p class="cap">Every strategy here only buys. Part of each result is the instrument\u2019s own rise over the window, so read the drawdown and the unseen column next to the total.</p>' +
    '<h2>Code</h2><pre class="code">' + esc(s.code) + '</pre>' +
    '<p class="cap">Entry and exit signals as tested. The stop is 1.5 \u00d7 ATR(14), the target 1.5\u00d7 that risk, and a position closes at the signal bar\u2019s close.</p>' +
    '<h2>Pine Script</h2>' +
    '<p class="cap">A translation of the rules tested in Python, so it can be pasted into TradingView. It has not been independently tested there: if the Pine and the Python disagree, the Python is what produced the numbers above.</p>' +
    '<pre class="code">' + esc(s.pine) + '</pre>' +
    '<a class="back" href="#/">\u2190 Back to the library</a></article>';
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
  window.scrollTo(0, 0);
}

document.getElementById('foot').innerHTML =
  'Every number on this page was computed by our own engine from raw daily bars with our own cost model. An idea may come from a video, a forum or published code, but no claimed result is used or shown. The unseen window is the only part that is not fitted. Results are hypothetical, not advice, and no order is placed from this page. Built ' + BUILT + '.';

window.addEventListener('hashchange', render);

fetch('./data.json', {cache: 'no-store'})
  .then(r => r.json())
  .then(d => { DATA = d; render(); })
  .catch(() => {
    document.getElementById('view').innerHTML =
      '<div class="note"><b>Could not load data.json</b><p>Open this page over http (GitHub Pages serves it that way). Opening the file directly blocks the data fetch.</p></div>';
  });
