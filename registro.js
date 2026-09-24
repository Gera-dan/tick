(() => {
  'use strict';

  const REGISTER_ENDPOINT = '/api/users/register';
  const VERIFY_ENDPOINT = '/api/users/verificar';
  const RESEND_ENDPOINT = '/api/users/reenviar-codigo';
  const LOGIN_PAGE = 'login.html';
  const RESEND_COOLDOWN_S = 60;

  const refs = {
    alert: document.getElementById('registerAlert'),
    registerForm: document.getElementById('registerForm'),
    registerBtn: document.getElementById('registerSubmitBtn'),
    haveCodeWrap: document.getElementById('haveCodeWrap'),
    haveCodeBtn: document.getElementById('haveCodeBtn'),
    verifyForm: document.getElementById('verifyForm'),
    verifyBtn: document.getElementById('verifySubmitBtn'),
    verifyEmailLabel: document.getElementById('verifyEmailLabel'),
    codigo: document.getElementById('codigo'),
    resendBtn: document.getElementById('resendBtn'),
    changeEmailBtn: document.getElementById('changeEmailBtn'),
  };

  const state = { correo: '', resendTimer: null };

  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function showAlert(message, type) {
    if (!refs.alert) return;
    if (!message) {
      refs.alert.textContent = '';
      refs.alert.className = 'alert d-none';
      return;
    }
    refs.alert.textContent = message;
    refs.alert.className = `alert alert-${type}`;
  }

  function setLoading(button, isLoading, loadingText, idleHtml) {
    if (!button) return;
    button.disabled = isLoading;
    if (isLoading) {
      button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>${loadingText}`;
    } else {
      button.innerHTML = idleHtml;
    }
  }

  const REGISTER_IDLE = '<i class="bi bi-person-check me-1"></i>Crear cuenta';
  const VERIFY_IDLE = '<i class="bi bi-shield-check me-1"></i>Verificar cuenta';

  async function postJson(url, body) {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  // ---------- Paso 2: verificación ----------
  function openVerifyStep(correo) {
    state.correo = correo;
    refs.verifyEmailLabel.textContent = correo;
    refs.registerForm.classList.add('d-none');
    refs.haveCodeWrap.classList.add('d-none');
    refs.verifyForm.classList.remove('d-none');
    refs.codigo.value = '';
    refs.codigo.classList.remove('is-invalid');
    refs.codigo.focus();
    startResendCooldown();
  }

  function closeVerifyStep() {
    refs.verifyForm.classList.add('d-none');
    refs.registerForm.classList.remove('d-none');
    refs.haveCodeWrap.classList.remove('d-none');
    showAlert('', 'info');
  }

  function startResendCooldown() {
    clearInterval(state.resendTimer);
    let left = RESEND_COOLDOWN_S;
    refs.resendBtn.disabled = true;
    refs.resendBtn.textContent = `Reenviar código (${left}s)`;

    state.resendTimer = setInterval(() => {
      left -= 1;
      if (left <= 0) {
        clearInterval(state.resendTimer);
        refs.resendBtn.disabled = false;
        refs.resendBtn.textContent = 'Reenviar código';
        return;
      }
      refs.resendBtn.textContent = `Reenviar código (${left}s)`;
    }, 1000);
  }

  async function handleVerify(event) {
    event.preventDefault();
    showAlert('', 'info');

    const codigo = refs.codigo.value.trim();
    if (!/^\d{6}$/.test(codigo)) {
      refs.codigo.classList.add('is-invalid');
      return;
    }
    refs.codigo.classList.remove('is-invalid');

    setLoading(refs.verifyBtn, true, 'Verificando...', VERIFY_IDLE);
    try {
      const { response, data } = await postJson(VERIFY_ENDPOINT, { correo: state.correo, codigo });
      if (!response.ok) {
        showAlert(data.message || 'No se pudo verificar el código.', 'danger');
        return;
      }
      showAlert(data.message || '¡Cuenta verificada correctamente!', 'success');
      refs.verifyBtn.disabled = true;
      setTimeout(() => { window.location.href = LOGIN_PAGE; }, 1500);
    } catch (error) {
      console.error('[Registro] Error al verificar:', error);
      showAlert('No pudimos conectar con el servidor. Inténtalo de nuevo.', 'danger');
    } finally {
      if (!refs.verifyBtn.disabled) setLoading(refs.verifyBtn, false, '', VERIFY_IDLE);
      else refs.verifyBtn.innerHTML = VERIFY_IDLE;
    }
  }

  async function handleResend() {
    showAlert('', 'info');
    refs.resendBtn.disabled = true;
    try {
      const { response, data } = await postJson(RESEND_ENDPOINT, { correo: state.correo });
      if (!response.ok) {
        showAlert(data.message || 'No se pudo reenviar el código.', 'danger');
        refs.resendBtn.disabled = false;
        return;
      }
      showAlert(data.message || 'Te mandamos un nuevo código.', 'success');
      startResendCooldown();
    } catch (error) {
      console.error('[Registro] Error al reenviar:', error);
      showAlert('No pudimos conectar con el servidor. Inténtalo de nuevo.', 'danger');
      refs.resendBtn.disabled = false;
    }
  }

  // ---------- Paso 1: registro ----------
  async function handleRegister(event) {
    event.preventDefault();
    event.stopPropagation();
    showAlert('', 'info');

    const form = refs.registerForm;
    const password = form.password.value;
    const passwordConfirm = form.passwordConfirm.value;

    if (!form.checkValidity()) {
      form.classList.add('was-validated');
      return;
    }
    if (password !== passwordConfirm) {
      showAlert('La confirmación de contraseña no coincide.', 'warning');
      return;
    }

    const payload = {
      nombre: form.nombre.value.trim(),
      correo: form.correo.value.trim().toLowerCase(),
      password,
      passwordConfirm,
    };

    setLoading(refs.registerBtn, true, 'Creando cuenta...', REGISTER_IDLE);
    try {
      const { response, data } = await postJson(REGISTER_ENDPOINT, payload);
      if (!response.ok) {
        showAlert(data.message || 'No se pudo completar el registro.', 'danger');
        return;
      }

      form.reset();
      form.classList.remove('was-validated');
      openVerifyStep(data.correo || payload.correo);
      showAlert(data.message || 'Cuenta creada. Revisa tu correo.', 'success');
    } catch (error) {
      console.error('[Registro] Error al registrar:', error);
      showAlert('No pudimos conectar con el servidor. Inténtalo de nuevo.', 'danger');
    } finally {
      setLoading(refs.registerBtn, false, '', REGISTER_IDLE);
    }
  }

  function handleHaveCode() {
    const correo = refs.registerForm.correo.value.trim().toLowerCase();
    if (!EMAIL_REGEX.test(correo)) {
      showAlert('Escribe primero tu correo en el formulario para verificarlo.', 'warning');
      refs.registerForm.correo.focus();
      return;
    }
    showAlert('', 'info');
    openVerifyStep(correo);
  }

  function bindEvents() {
    refs.registerForm?.addEventListener('submit', handleRegister);
    refs.verifyForm?.addEventListener('submit', handleVerify);
    refs.resendBtn?.addEventListener('click', handleResend);
    refs.changeEmailBtn?.addEventListener('click', closeVerifyStep);
    refs.haveCodeBtn?.addEventListener('click', handleHaveCode);
    // Solo números en el código
    refs.codigo?.addEventListener('input', () => {
      refs.codigo.value = refs.codigo.value.replace(/\D/g, '').slice(0, 6);
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    bindEvents();

    // Si viene del login con ?verificar=correo, abre directo el paso del código
    const params = new URLSearchParams(window.location.search);
    const correo = (params.get('verificar') || '').trim().toLowerCase();
    if (EMAIL_REGEX.test(correo)) {
      openVerifyStep(correo);
      showAlert('Tu cuenta aún no está verificada. Escribe el código que te enviamos o pide uno nuevo.', 'info');
    }
  });
})();