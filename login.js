(() => {
  const form = document.getElementById('loginForm');
  if (!form) return;
  const alertBox = document.getElementById('loginAlert');
  const button = document.getElementById('loginSubmitBtn');
  const show = (message, type = 'danger') => { alertBox.textContent = message; alertBox.className = `alert alert-${type}`; };
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    alertBox.className = 'alert d-none';
    if (!form.checkValidity()) { form.classList.add('was-validated'); return; }
    button.disabled = true; button.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Validando...';
    try {
      const data = Object.fromEntries(new FormData(form));
      const response = await fetch('/api/auth/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) { show(result.message || 'Usuario o contraseña no válidos.'); return; }
      window.location.assign('dashboard.html');
    } catch (error) { show('No fue posible conectar con el servidor. Inténtalo de nuevo.'); }
    finally { button.disabled = false; button.innerHTML = '<i class="bi bi-box-arrow-in-right me-1"></i>Entrar'; }
  });
})();
