const $ = id => document.getElementById(id);
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

// Same scoring steps and thresholds as the extension's background worker.
function evaluateMatch(t1, c1, t2, c2) {
  const M = globalThis.JDSMatching;
  const words = t => M.tokenize(M.normalizeTitle(t));
  const title = M.jaccard(words(t1), words(t2));
  const a = M.normalizeCompany(c1), b = M.normalizeCompany(c2);
  // Missing or confidential company names leave only the title to judge by.
  if (!a || !b || M.isConfidentialCompany(a) || M.isConfidentialCompany(b)) {
    return { score: title, match: title >= M.TITLE_ONLY_THRESHOLD };
  }
  const company = M.bestSimilarity(M.tokenize(a), M.tokenize(b));
  const score = M.COMPANY_WEIGHT * company + M.TITLE_WEIGHT * title;
  return {
    score,
    match: company >= M.COMPANY_MATCH_MIN && title >= M.TITLE_MATCH_MIN && score >= M.COMBINED_THRESHOLD
  };
}

// Hero demo
{
const demo=document.querySelector('.demo'),play=demo.querySelector('button'),text=demo.querySelector('span');
const lines=['You open a job.','Later, it appears on the company’s site.','The same job again. You get a warning.'];
let step=3,timer;
function show(n){step=n;demo.dataset.step=n;text.textContent=lines[n-1]}
function run(on){clearTimeout(timer);play.textContent=on?'Pause':'Play';if(on)timer=setTimeout(()=>{show(step%3+1);run(true)},step===3?5000:2800)}
play.onclick=()=>run(play.textContent==='Play');
if(!matchMedia('(prefers-reduced-motion: reduce)').matches){show(1);run(true)}
}

// Matcher: reads the inputs, and only a chip click writes to them
const inputs = ['t1', 'c1', 't2', 'c2'].map($);
const chips = document.querySelectorAll('.chip');
function update() {
  if (!globalThis.JDSMatching) {
    $('verdict').textContent = 'The matcher couldn’t load.';
    return;
  }
  const { score, match } = evaluateMatch(...inputs.map(i => i.value));
  const percent = Math.round(score * 100) + '%';
  $('out').className = 'result ' + (match ? 'match' : 'nomatch');
  $('verdict').textContent = match ? 'Match — you’d be warned' : 'No match — treated as new';
  $('score').textContent = percent;
  $('meter-fill').style.width = percent;
}
const press = active => chips.forEach(c => c.setAttribute('aria-pressed', c === active));
chips.forEach(chip => chip.addEventListener('click', () => {
  chip.dataset.values.split('|').forEach((value, i) => inputs[i].value = value);
  press(chip);
  update();
}));
inputs.forEach(input => input.addEventListener('input', () => { press(null); update(); }));
update();

// Copy buttons. If the clipboard is blocked, select the text for manual copying.
document.querySelectorAll('[data-copy]').forEach(button => button.addEventListener('click', async () => {
  const source = $(button.dataset.copy);
  const status = button.parentElement.querySelector('.copy-status');
  try {
    await navigator.clipboard.writeText(source.textContent);
    status.textContent = 'Copied';
  } catch {
    source.hidden = false;
    getSelection().selectAllChildren(source);
    status.textContent = 'Selected. Copy it manually.';
  }
}));


// Phones: share the page, or copy the link if sharing isn't available.
document.querySelectorAll('[data-send]').forEach(button => button.addEventListener('click', async () => {
  const url = 'https://uprightcode-hub.github.io/SeenDisJob/';
  const status = button.nextElementSibling;
  try {
    if (navigator.share) await navigator.share({ title: 'SeenDisJob', url });
    else { await navigator.clipboard.writeText(url); status.textContent = 'Link copied'; }
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = url;
  }
}));

// Feature details are open on wide screens; install steps are folded on phones.
const narrow = matchMedia('(max-width: 840px)');
function fold() {
  $('steps').open = !narrow.matches;
  document.querySelectorAll('.features details').forEach(d => d.open = !narrow.matches);
}
narrow.addEventListener('change', fold);
fold();
