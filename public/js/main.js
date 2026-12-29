(function () {
  // Meniu mobil
  const menuBtn = document.getElementById('mobileMenuBtn');
  const menu = document.getElementById('mobileMenu');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => menu.classList.toggle('open'));
  }

  // Progres în timp real pe pagina de examen
  const form = document.getElementById('examForm');
  if (form) {
    const cards = form.querySelectorAll('.question-card');
    const fill = document.getElementById('progressFill');
    const text = document.getElementById('progressText');

    const update = () => {
      let answered = 0;
      cards.forEach((card) => {
        const filled = [...card.querySelectorAll('input')].some((input) =>
          input.type === 'radio' || input.type === 'checkbox'
            ? input.checked
            : input.value.trim() !== ''
        );
        if (filled) answered++;
      });
      const pct = cards.length ? Math.round((answered / cards.length) * 100) : 0;
      if (fill) fill.style.width = pct + '%';
      if (text) text.textContent = `${answered} / ${cards.length} răspunse`;
    };

    form.addEventListener('change', update);
    form.addEventListener('input', update);
    update();
  }
})();
