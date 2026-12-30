(function () {
  const form = document.getElementById('examForm');
  if (!form) return;

  const examId = form.dataset.exam;
  const cards = Array.from(form.querySelectorAll('.question-card'));
  const total = cards.length;

  const progressFill = document.getElementById('progressFill');
  const progressText = document.getElementById('progressText');
  const okCount = document.getElementById('okCount');
  const badCount = document.getElementById('badCount');
  const scoreChips = document.getElementById('scoreChips');
  const dotsWrap = document.getElementById('dots');
  const prevBtn = document.getElementById('prevBtn');
  const nextBtn = document.getElementById('nextBtn');
  const modeDesc = document.getElementById('modeDesc');
  const modeBtns = Array.from(document.querySelectorAll('.mode-btn'));
  const summary = document.getElementById('learnSummary');
  const summaryScore = document.getElementById('summaryScore');
  const summaryText = document.getElementById('summaryText');
  const retryWrongBtn = document.getElementById('retryWrongBtn');
  const restartBtn = document.getElementById('restartBtn');
  const wizardNav = document.getElementById('wizardNav');
  const cityInput = document.getElementById('cityInput');
  const CITY_KEY = 'mateinteractiv_city';

  const MODE_DESC = {
    learn: 'Verifici fiecare răspuns pe loc, primești indicii și explicații și poți reîncerca exercițiile greșite.',
    sim: 'Răspunzi la toate exercițiile fără indicii, apoi trimiți lucrarea și primești scorul cu explicații, ca la examen.'
  };

  let mode = 'learn';
  let order = shuffle(cards.map((_, i) => i));
  let pos = 0;
  const state = cards.map(() => ({ checked: false, correct: false, everWrong: false, hintsShown: 0 }));

  // ---- Fisher-Yates shuffle ----
  function shuffle(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ---- Firebase Analytics (opțional, nu poate bloca fluxul examenului) ----
  function trackEvent(name, params) {
    try {
      if (typeof window.logEvent === 'function') window.logEvent(name, params);
    } catch (err) {
      console.warn('Firebase Analytics:', err);
    }
  }

  // ---- Orașul elevului (se păstrează în browser, o singură dată) ----
  function getCity() {
    return cityInput ? cityInput.value.trim() : '';
  }

  function initCityField() {
    if (!cityInput) return;
    try {
      const saved = localStorage.getItem(CITY_KEY);
      if (saved) cityInput.value = saved;
    } catch (err) { /* localStorage indisponibil */ }
    cityInput.addEventListener('input', () => {
      try { localStorage.setItem(CITY_KEY, cityInput.value.trim()); } catch (err) { /* ignoră */ }
    });
  }

  function getAnswer(card) {
    const vals = [];
    card.querySelectorAll('input').forEach((inp) => {
      if (inp.type === 'radio' || inp.type === 'checkbox') {
        if (inp.checked) vals.push(inp.value);
      } else if (inp.value.trim() !== '') {
        vals.push(inp.value.trim());
      }
    });
    return vals;
  }

  function setLocked(card, locked) {
    card.querySelectorAll('input').forEach((inp) => { inp.disabled = locked; });
    card.querySelectorAll('.option-item').forEach((opt) => opt.classList.toggle('locked', locked));
  }

  function clearMarks(card) {
    card.querySelectorAll('.option-item').forEach((opt) => {
      opt.classList.remove('is-answer', 'is-wrong-pick');
    });
  }

  function resetCard(card, idx) {
    const st = state[idx];
    st.checked = false;
    st.correct = false;
    st.hintsShown = 0;
    card.querySelectorAll('input').forEach((inp) => {
      if (inp.type === 'radio' || inp.type === 'checkbox') inp.checked = false;
      else inp.value = '';
    });
    setLocked(card, false);
    clearMarks(card);
    const fb = card.querySelector('.feedback');
    fb.classList.add('hidden');
    fb.classList.remove('is-correct', 'is-wrong');
    card.querySelector('.check-btn').classList.remove('hidden');
    card.querySelector('.retry-btn').classList.add('hidden');
    card.querySelectorAll('.hint-step').forEach((p) => p.classList.add('hidden'));
    const hintBtn = card.querySelector('.hint-btn');
    if (hintBtn) {
      hintBtn.disabled = false;
      hintBtn.querySelector('.hint-count').textContent = '0';
    }
  }

  function flash(card, msg) {
    let el = card.querySelector('.card-msg');
    if (!el) {
      el = document.createElement('p');
      el.className = 'card-msg';
      card.querySelector('.card-actions').before(el);
    }
    el.textContent = msg;
    clearTimeout(el._t);
    el._t = setTimeout(() => el.remove(), 2600);
  }

  function markOptions(card, solution, vals) {
    const type = card.querySelector('input[type="checkbox"]') ? 'multiple'
      : card.querySelector('.options-boolean') ? 'boolean'
      : card.querySelector('.options-list') ? 'single' : null;
    if (!type) return;
    const items = Array.from(card.querySelectorAll('.option-item'));
    const correctVals = (Array.isArray(solution) ? solution : [solution]).map(String);
    items.forEach((opt) => {
      const inp = opt.querySelector('input');
      if (correctVals.includes(inp.value)) opt.classList.add('is-answer');
      else if (inp.checked) opt.classList.add('is-wrong-pick');
    });
  }

  function showFeedback(card, data, vals) {
    const fb = card.querySelector('.feedback');
    fb.classList.remove('hidden', 'is-correct', 'is-wrong');
    fb.classList.add(data.correct ? 'is-correct' : 'is-wrong');
    fb.querySelector('.feedback-status').innerHTML = data.correct
      ? '<i class="fas fa-check-circle"></i> Corect! Continuă așa.'
      : '<i class="fas fa-times-circle"></i> Greșit. Vezi explicația și reîncearcă.';
    const ans = fb.querySelector('.feedback-answer');
    if (!data.correct) {
      ans.textContent = 'Răspuns corect: ' + data.correctAnswer;
      ans.classList.remove('hidden');
    } else {
      ans.classList.add('hidden');
    }
    const exp = fb.querySelector('.feedback-explanation');
    if (data.explanation) {
      exp.innerHTML = '<i class="fas fa-lightbulb"></i> ';
      exp.append(data.explanation);
      exp.classList.remove('hidden');
    } else {
      exp.classList.add('hidden');
    }
    markOptions(card, data.solution, vals);
  }

  async function check(card, idx) {
    const vals = getAnswer(card);
    if (!vals.length) {
      flash(card, 'Alege sau scrie un răspuns înainte de verificare.');
      return;
    }
    const btn = card.querySelector('.check-btn');
    btn.disabled = true;
    try {
      const res = await fetch('/api/questions/' + card.dataset.qid + '/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer: JSON.stringify(vals) })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Eroare la verificare');
      const st = state[idx];
      st.checked = true;
      st.correct = data.correct;
      if (!data.correct) st.everWrong = true;
      showFeedback(card, data, vals);
      setLocked(card, true);
      btn.classList.add('hidden');
      if (!data.correct) card.querySelector('.retry-btn').classList.remove('hidden');
      updateHud();
      styleNext();
    } catch (err) {
      flash(card, err.message || 'Eroare la verificare. Încearcă din nou.');
    }
    btn.disabled = false;
  }

  function retry(card, idx) {
    const st = state[idx];
    st.checked = false;
    st.correct = false;
    card.querySelectorAll('input').forEach((inp) => {
      if (inp.type === 'radio' || inp.type === 'checkbox') inp.checked = false;
      else inp.value = '';
    });
    setLocked(card, false);
    clearMarks(card);
    const fb = card.querySelector('.feedback');
    fb.classList.add('hidden');
    fb.classList.remove('is-correct', 'is-wrong');
    card.querySelector('.check-btn').classList.remove('hidden');
    card.querySelector('.retry-btn').classList.add('hidden');
    updateHud();
    styleNext();
  }

  function renderDots() {
    dotsWrap.innerHTML = '';
    order.forEach((idx, k) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'dot';
      b.textContent = k + 1;
      const st = state[idx];
      if (mode === 'learn' && st.checked) b.classList.add(st.correct ? 'dot-ok' : 'dot-bad');
      if (mode === 'sim' && getAnswer(cards[idx]).length) b.classList.add('dot-done');
      if (k === pos) b.classList.add('dot-current');
      b.addEventListener('click', () => goTo(k));
      dotsWrap.appendChild(b);
    });
  }

  function styleNext() {
    const idx = order[pos];
    const ready = mode === 'sim' || state[idx].checked;
    nextBtn.classList.toggle('btn-primary', ready);
    nextBtn.classList.toggle('btn-outline', !ready);
  }

  function goTo(k) {
    pos = Math.max(0, Math.min(k, order.length - 1));
    cards.forEach((c) => c.classList.add('hidden'));
    cards[order[pos]].classList.remove('hidden');
    prevBtn.disabled = pos === 0;
    const last = pos === order.length - 1;
    nextBtn.innerHTML = last
      ? (mode === 'learn' ? 'Vezi rezultatul <i class="fas fa-flag-checkered"></i>' : 'Finalizează simularea <i class="fas fa-check-double"></i>')
      : 'Înainte <i class="fas fa-arrow-right"></i>';
    styleNext();
    renderDots();
    updateHud();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateHud() {
    if (mode === 'learn') {
      const ok = state.filter((s) => s.checked && s.correct).length;
      const bad = state.filter((s) => s.checked && !s.correct).length;
      okCount.textContent = ok;
      badCount.textContent = bad;
      progressText.textContent = 'Întrebarea ' + (pos + 1) + ' din ' + order.length;
      progressFill.style.width = Math.round(((ok + bad) / total) * 100) + '%';
      scoreChips.classList.remove('hidden');
    } else {
      const answered = cards.filter((c) => getAnswer(c).length).length;
      progressText.textContent = answered + ' / ' + total + ' răspunse';
      progressFill.style.width = Math.round((answered / total) * 100) + '%';
      scoreChips.classList.add('hidden');
    }
  }

  function showSummary() {
    const ok = order.filter((i) => state[i].checked && state[i].correct).length;
    const wrong = order.filter((i) => state[i].everWrong).length;
    const pct = order.length ? Math.round((ok / order.length) * 100) : 0;
    const summaryEvent = { examId, score: ok, total: order.length, percent: pct };
    if (getCity()) summaryEvent.city = getCity();
    trackEvent('exam_completed', summaryEvent);
    summaryScore.textContent = ok + ' / ' + order.length;
    summaryText.textContent = pct + '% corecte' + (wrong ? ' · ' + wrong + ' exerciții de reluat' : ' · felicitări, totul corect!');
    retryWrongBtn.classList.toggle('hidden', wrong === 0);
    form.classList.add('hidden');
    wizardNav.classList.add('hidden');
    summary.classList.remove('hidden');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function backToQuestions() {
    summary.classList.add('hidden');
    form.classList.remove('hidden');
    wizardNav.classList.remove('hidden');
  }

  function setMode(m) {
    if (m === mode) return;
    const hasProgress = state.some((s) => s.checked) || cards.some((c) => getAnswer(c).length);
    if (hasProgress && !confirm('Schimbarea modului resetează progresul curent. Continui?')) return;
    mode = m;
    order = shuffle(cards.map((_, i) => i));
    cards.forEach((c, i) => {
      state[i].everWrong = false;
      resetCard(c, i);
      const hint = c.querySelector('.question-hint');
      if (hint) hint.classList.toggle('hidden', mode === 'sim');
      c.querySelector('.check-btn').classList.toggle('hidden', mode === 'sim');
    });
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === m));
    modeDesc.textContent = MODE_DESC[m];
    backToQuestions();
    goTo(0);
  }

  async function submitSim() {
    const answers = {};
    let answered = 0;
    cards.forEach((card) => {
      const vals = getAnswer(card);
      if (vals.length) answered++;
      answers[card.dataset.qid] = JSON.stringify(vals);
    });
    if (!answered) {
      alert('Te rugăm să răspunzi la cel puțin o întrebare.');
      return;
    }
    const city = getCity();
    if (cityInput && !city) {
      alert('Te rugăm să scrii orașul tău (o singură dată) ca să calculăm statisticile pe orașe.');
      cityInput.focus();
      return;
    }
    if (!confirm('Finalizezi simularea? Vei primi scorul și explicațiile.')) return;
    nextBtn.disabled = true;
    try {
      const res = await fetch('/api/exams/' + examId + '/attempts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers, city })
      });
      const data = await res.json();
      if (!res.ok || !data.attemptId) throw new Error(data.error || 'Răspuns invalid');
      const completedEvent = {
        examId,
        score: data.score,
        total: data.total,
        percent: data.percentage,
        attemptId: data.attemptId
      };
      if (city) completedEvent.city = city;
      trackEvent('exam_completed', completedEvent);
      window.location.href = '/result/' + data.attemptId;
    } catch (err) {
      alert('Eroare la trimiterea simulării: ' + (err.message || 'încearcă din nou.'));
      nextBtn.disabled = false;
    }
  }

  // ===== Evenimente =====
  cards.forEach((card, idx) => {
    card.querySelector('.check-btn').addEventListener('click', () => check(card, idx));
    card.querySelector('.retry-btn').addEventListener('click', () => retry(card, idx));

    const hintBtn = card.querySelector('.hint-btn');
    if (hintBtn) {
      hintBtn.addEventListener('click', () => {
        const steps = card.querySelectorAll('.hint-step');
        const st = state[idx];
        if (st.hintsShown < steps.length) {
          steps[st.hintsShown].classList.remove('hidden');
          st.hintsShown++;
          hintBtn.querySelector('.hint-count').textContent = st.hintsShown;
          if (st.hintsShown >= steps.length) hintBtn.disabled = true;
        }
      });
    }

    card.querySelectorAll('input[type="text"], input[type="number"]').forEach((inp) => {
      inp.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          if (mode === 'learn' && !state[idx].checked) check(card, idx);
          else nextBtn.click();
        }
      });
    });
  });

  form.addEventListener('change', () => { if (mode === 'sim') { updateHud(); renderDots(); } });
  form.addEventListener('input', () => { if (mode === 'sim') updateHud(); });

  prevBtn.addEventListener('click', () => goTo(pos - 1));
  nextBtn.addEventListener('click', () => {
    if (pos < order.length - 1) return goTo(pos + 1);
    if (mode === 'learn') showSummary();
    else submitSim();
  });

  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode)));

  retryWrongBtn.addEventListener('click', () => {
    order = shuffle(cards.map((_, i) => i).filter((i) => state[i].everWrong));
    order.forEach((i) => {
      state[i].everWrong = false;
      resetCard(cards[i], i);
    });
    backToQuestions();
    goTo(0);
  });

  restartBtn.addEventListener('click', () => {
    order = shuffle(cards.map((_, i) => i));
    cards.forEach((c, i) => {
      state[i].everWrong = false;
      resetCard(c, i);
    });
    backToQuestions();
    goTo(0);
  });

  initCityField();
  goTo(0);
  const startEvent = { examId };
  if (getCity()) startEvent.city = getCity();
  trackEvent('exam_started', startEvent);
})();
