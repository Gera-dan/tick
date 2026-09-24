(() => {
  'use strict';

  const LOGIN_ENDPOINT = '/api/users/login';

  const loginForm       = document.getElementById('loginForm');
  const loginAlert      = document.getElementById('loginAlert');
  const loginSubmitBtn  = document.getElementById('loginSubmitBtn');
  const togglePasswordBtn  = document.getElementById('togglePasswordBtn');
  const togglePasswordIcon = document.getElementById('togglePasswordIcon');
  const loginPasswordInput = document.getElementById('loginPassword');

  if (!loginForm || !loginAlert || !loginSubmitBtn) return;

  // ── Toggle mostrar/ocultar contraseña ────────────────────────────────────
  if (togglePasswordBtn && loginPasswordInput) {
    togglePasswordBtn.addEventListener('click', () => {
      const isPassword = loginPasswordInput.type === 'password';
      loginPasswordInput.type = isPassword ? 'text' : 'password';
      togglePasswordIcon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  }

  // ── Si ya hay sesión activa, redirigir al dashboard ──────────────────────
  if (localStorage.getItem('entrada_token')) {
    window.location.replace('dashboard.html');
    return;
  }

  // ── Utilidades ────────────────────────────────────────────────────────────
  function showAlert(message, type = 'danger') {
    loginAlert.textContent = message;
    loginAlert.className = `alert alert-${type}`;
    loginAlert.classList.remove('d-none');
  }

  function hideAlert() {
    loginAlert.textContent = '';
    loginAlert.className = 'alert d-none';
  }

  function setLoading(isLoading) {
    loginSubmitBtn.disabled = isLoading;
    loginSubmitBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Verificando...'
      : '<i class="bi bi-box-arrow-in-right me-1"></i>Entrar';
  }

  // ── Envío del formulario ──────────────────────────────────────────────────
  loginForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    hideAlert();

    if (!loginForm.checkValidity()) {
      loginForm.classList.add('was-validated');
      return;
    }

    const formData = new FormData(loginForm);
    const payload = {
      correo:   (formData.get('correo')   || '').trim().toLowerCase(),
      password: (formData.get('password') || ''),
    };

    setLoading(true);

    try {
      const response = await fetch(LOGIN_ENDPOINT, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 200) {
        // Guardar sesión en localStorage
        localStorage.setItem('entrada_token',  data.token           || '');
        localStorage.setItem('entrada_nombre', data.user?.nombre    || 'Usuario');
        localStorage.setItem('entrada_correo', data.user?.correo    || '');
        localStorage.setItem('entrada_id',     data.user?._id       || '');

        showAlert('¡Bienvenido! Redirigiendo a tu panel…', 'success');

        setTimeout(() => {
          window.location.href = 'dashboard.html';
        }, 800);
        return;
      }

      // Cuenta creada pero sin verificar: lo mandamos al paso del código
      if (response.status === 403 && data.requiereVerificacion) {
        showAlert(data.message || 'Todavía no verificas tu correo.', 'warning');
        const correoPendiente = data.correo || payload.correo;
        setTimeout(() => {
          window.location.href = `registro.html?verificar=${encodeURIComponent(correoPendiente)}`;
        }, 1500);
        return;
      }

      if (response.status === 401) {
        showAlert(data.message || 'Correo o contraseña incorrectos.', 'danger');
        return;
      }

      if (response.status === 400) {
        showAlert(data.message || 'Completa todos los campos.', 'warning');
        return;
      }

      if (response.status === 429) {
        showAlert(data.message || 'Demasiados intentos. Inténtalo en unos minutos.', 'warning');
        return;
      }

      showAlert(
        data.message || 'No pudimos iniciar sesión. Inténtalo de nuevo más tarde.',
        'danger'
      );
    } catch {
      showAlert(
        'No fue posible conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.',
        'danger'
      );
    } finally {
      setLoading(false);
    }
  });
})();