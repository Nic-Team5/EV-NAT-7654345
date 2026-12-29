(function () {
  // Meniu mobil
  const menuBtn = document.getElementById('mobileMenuBtn');
  const menu = document.getElementById('mobileMenu');
  if (menuBtn && menu) {
    menuBtn.addEventListener('click', () => menu.classList.toggle('open'));
  }
})();
