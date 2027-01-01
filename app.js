let DATA = [];
const BUILT = "2027-01-01";
const pct = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(2) + '%';
const pctNeg = n => '\u2212' + Math.abs(n).toFixed(2) + '%';
const rUnit = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n).toFixed(1) + 'R';
const rNeg = n => '\u2212' + Math.abs(n).toFixed(1) + 'R';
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

function card(s) {
  return '<a class="card" href="#/' + s.id + '">' +
    '<div class="chead"><h3 class="cname">' + esc(s.name) + '</h3><span class="chip2">' + s.inst + ' \u00b7 Daily</span></div>' +
    '<p class="rules">' + esc(s.steps[0]) + ' ' + esc(s.steps[1]) + '</p>' +
    '<div class="spark">' + sparkline(s.curveR, false) + '</div>' +
    '<dl class="figs">' +
      '<div><dt>Net return</dt><dd>' + rUnit(s.netR) + '<small>' + pct(s.net) + '</small></dd></div>' +
      '<div><dt>Worst drawdown</dt><dd>' + rNeg(s.ddR) + '<small>' + pctNeg(s.dd) + '</small></dd></div>' +
      '<div><dt>Win rate</dt><dd>' + s.winRate + '%</dd></div>' +
      '<div><dt>Avg win / avg loss</dt><dd>' + (s.rr || '\u2014') + ':1</dd></div>' +
      '<div><dt>Per trade</dt><dd>' + rUnit(s.expR) + '<small>' + pct(s.exp) + '</small></dd></div>' +
      '<div><dt>Trades</dt><dd>' + s.trades + '</dd></div>' +
    '</dl><span class="more">Rules, years and code \u2192</span></a>';
}

function listView() {
  const shown = DATA.filter(s => (state.inst === 'all' || s.instKey === state.inst) && (state.fam === 'all' || s.family === state.fam));
  const chip = (label, val, key) => '<button class="chip" aria-pressed="' + (state[key] === val) + '" data-k="' + key + '" data-v="' + val + '">' + label + '</button>';
  const fams = [...new Set(DATA.map(s => s.family))];
  return '<h1>Tester</h1>' +
    '<p class="lede">Systems across FX pairs, equity indices, gold, Nasdaq and crude that survived a window they were not tuned on, neighbouring settings, and double the assumed cost. Everything that failed stays in the ledger and never appears here. The numbers are ours, not anyone else\u2019s.</p>' +
    '<div class="filters">' +
      '<div class="fgroup"><span class="flabel">Instrument</span><div class="frow">' + chip('All','all','inst') + chip('FX','fx','inst') + chip('Indices','index','inst') + chip('Commodities','commodity','inst') + '</div></div>' +
      '<div class="fgroup"><span class="flabel">Family</span><div class="frow">' + chip('All','all','fam') + fams.map(f => chip(f === 'mean-reversion' ? 'Mean reversion' : f.charAt(0).toUpperCase() + f.slice(1), f, 'fam')).join('') + '</div></div>' +
    '</div>' +
    '<p class="count">' + shown.length + ' of ' + DATA.length + ' strategies shown, sorted by net result over the test window.</p>' +
    '<div class="note"><b>How every position is sized</b><p>0.5 per cent of starting capital risked per trade, held constant for the whole test. Position size is worked back from the stop distance, so a volatile setup takes less notional and a quiet one more. Results are a running sum in per cent of that capital, with no compounding.</p></div>' +
    '<div class="note"><b>What did not make it, and why</b><p>The FX majors - EUR/USD, GBP/USD, USD/CHF, NZD/USD, USD/CAD - produced nothing that cleared the bar. Long-only trend and mean reversion have no drift to harvest in a two-sided market, and the spread takes the rest. The JPY crosses survived because they trended hard for the whole window. The equity indices passed on the same long-only drift that carries gold and Nasdaq, which is why the buy-and-hold line sits on every card.</p></div>' +
    '<div class="note"><b>Nothing intraday has a card</b><p>That is a limit of the data, not a verdict on intraday trading. Free feeds give about one week of 1-minute bars and about two months of 5 to 45-minute bars, far too little to judge a strategy. It does not mean intraday trading has no edge.</p></div>' +
    (shown.length ? '<div class="grid">' + shown.map(card).join('') + '</div>'
                  : '<div class="note"><b>Nothing matches these filters</b><p>Clear one of them to see the rest of the library.</p></div>');
}

function detailView(s) {
  const years = s.yearly.map(y => '<div class="year' + (y.pct < 0 ? ' neg' : '') + '"><div class="row"><span>' + y.year + '</span><b>' + pct(y.pct) + '</b></div>' + (y.trades ? '<em>' + y.trades + (y.trades === 1 ? ' trade' : ' trades') + '</em>' : '') + '</div>').join('');
  return '<article class="detail">' +
    '<h1>' + esc(s.name) + '</h1>' +
    '<p class="fact">' + s.inst + ' \u00b7 Daily \u00b7 ' + esc(s.familyLabel) + '</p>' +
    '<h2>The rules</h2><ol class="steps">' + s.steps.map(x => '<li>' + esc(x) + '</li>').join('') + '</ol>' +
    '<h2>Equity curve</h2><div class="big">' + sparkline(s.curveR, true) + '</div>' +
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
    '<a class="back" href="#/">\u2190 Back to the library</a></article>';
}

function render() {
  const id = location.hash.replace(/^#\/?/, '');
  const s = DATA.find(x => x.id === id);
  document.getElementById('view').innerHTML = s ? detailView(s) : listView();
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
