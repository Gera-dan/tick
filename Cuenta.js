(() => {
  'use strict';

  const LOGIN_ENDPOINT = '/api/users/login';
  const REGISTER_ENDPOINT = '/api/users/register';
  const VERIFY_ENDPOINT = '/api/users/verificar';
  const RESEND_ENDPOINT = '/api/users/reenviar-codigo';
  const PROFILE_ENDPOINT = '/api/users/me';
  const REQ_PASS_ENDPOINT = '/api/users/solicitar-cambio-password';
  const CHANGE_PASS_ENDPOINT = '/api/users/cambiar-password';
  
  const AFTER_LOGIN_PAGE = 'dashboard.html';
  const RESEND_COOLDOWN_S = 60;
  const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const refs = {
    title: document.getElementById('accountTitle'),
    lead: document.getElementById('accountLead'),
    tabLoginBtn: document.getElementById('tabLoginBtn'),
    tabRegisterBtn: document.getElementById('tabRegisterBtn'),
    loginSection: document.getElementById('loginSection'),
    registerSection: document.getElementById('registerSection'),
    goToRegisterLink: document.getElementById('goToRegisterLink'),

    // Login
    loginForm: document.getElementById('loginForm'),
    loginAlert: document.getElementById('loginAlert'),
    loginSubmitBtn: document.getElementById('loginSubmitBtn'),
    togglePasswordBtn: document.getElementById('togglePasswordBtn'),
    togglePasswordIcon: document.getElementById('togglePasswordIcon'),
    loginPasswordInput: document.getElementById('loginPassword'),

    // Registro
    registerForm: document.getElementById('registerForm'),
    registerAlert: document.getElementById('registerAlert'),
    registerSubmitBtn: document.getElementById('registerSubmitBtn'),
    haveCodeWrap: document.getElementById('haveCodeWrap'),
    haveCodeBtn: document.getElementById('haveCodeBtn'),

    // Verificación
    verifyForm: document.getElementById('verifyForm'),
    verifySubmitBtn: document.getElementById('verifySubmitBtn'),
    verifyEmailLabel: document.getElementById('verifyEmailLabel'),
    codigo: document.getElementById('codigo'),
    resendBtn: document.getElementById('resendBtn'),
    changeEmailBtn: document.getElementById('changeEmailBtn'),
  };

  const state = { correo: '', resendTimer: null };

  function showAlert(alertEl, message, type = 'danger') {
    if (!alertEl) return;
    if (!message) {
      alertEl.textContent = '';
      alertEl.className = 'alert d-none';
      return;
    }
    alertEl.textContent = message;
    alertEl.className = `alert alert-${type}`;
  }

  async function postJson(url, body, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  async function putJson(url, body, token = null) {
    const headers = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const response = await fetch(url, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });
    const data = await response.json().catch(() => ({}));
    return { response, data };
  }

  // =====================================
  // MANEJO DE PESTAÑAS
  // =====================================
  function showLoginTab() {
    if(!refs.tabLoginBtn) return;
    refs.tabLoginBtn.classList.add('active');
    refs.tabRegisterBtn.classList.remove('active');
    refs.loginSection.classList.remove('d-none');
    refs.registerSection.classList.add('d-none');
    refs.title.textContent = 'Iniciar sesión';
    refs.lead.textContent = 'Accede a tu cuenta para gestionar tus boletos y próximos eventos.';
  }

  function showRegisterTab() {
    if(!refs.tabRegisterBtn) return;
    refs.tabRegisterBtn.classList.add('active');
    refs.tabLoginBtn.classList.remove('active');
    refs.registerSection.classList.remove('d-none');
    refs.loginSection.classList.add('d-none');
    refs.title.textContent = 'Crear cuenta';
    refs.lead.textContent = 'Regístrate para administrar tus accesos y futuras compras de boletos.';
  }

  refs.tabLoginBtn?.addEventListener('click', showLoginTab);
  refs.tabRegisterBtn?.addEventListener('click', showRegisterTab);
  refs.goToRegisterLink?.addEventListener('click', showRegisterTab);

  // =====================================
  // LOGIN
  // =====================================
  if (refs.togglePasswordBtn && refs.loginPasswordInput) {
    refs.togglePasswordBtn.addEventListener('click', () => {
      const isPassword = refs.loginPasswordInput.type === 'password';
      refs.loginPasswordInput.type = isPassword ? 'text' : 'password';
      refs.togglePasswordIcon.className = isPassword ? 'bi bi-eye-slash' : 'bi bi-eye';
    });
  }

  function setLoginLoading(isLoading) {
    refs.loginSubmitBtn.disabled = isLoading;
    refs.loginSubmitBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Verificando...'
      : '<i class="bi bi-box-arrow-in-right me-1"></i>Entrar';
  }

  refs.loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    showAlert(refs.loginAlert, '');

    if (!refs.loginForm.checkValidity()) {
      refs.loginForm.classList.add('was-validated');
      return;
    }

    const formData = new FormData(refs.loginForm);
    const payload = {
      correo: (formData.get('correo') || '').trim().toLowerCase(),
      password: formData.get('password') || '',
    };

    setLoginLoading(true);
    try {
      const { response, data } = await postJson(LOGIN_ENDPOINT, payload);

      if (response.status === 403 && data.requiereVerificacion) {
        showAlert(refs.loginAlert, data.message || 'Todavía no verificas tu correo.', 'warning');
        const correoPendiente = data.correo || payload.correo;
        setTimeout(() => {
          showRegisterTab();
          openVerifyStep(correoPendiente);
          showAlert(refs.registerAlert, 'Tu cuenta aún no está verificada. Escribe el código o pide uno nuevo.', 'info');
        }, 1200);
        return;
      }
      if (response.status === 401) { showAlert(refs.loginAlert, data.message || 'Correo o contraseña incorrectos.', 'danger'); return; }
      if (response.status === 400) { showAlert(refs.loginAlert, data.message || 'Completa todos los campos.', 'warning'); return; }
      if (response.status === 429) { showAlert(refs.loginAlert, data.message || 'Demasiados intentos. Inténtalo en unos minutos.', 'warning'); return; }
      if (!response.ok) { showAlert(refs.loginAlert, data.message || 'No pudimos iniciar sesión. Inténtalo de nuevo más tarde.', 'danger'); return; }

      localStorage.setItem('entrada_token', data.token || '');
      localStorage.setItem('entrada_nombre', data.user?.nombre || 'Usuario');
      localStorage.setItem('entrada_correo', data.user?.correo || '');
      localStorage.setItem('entrada_id', data.user?._id || '');

      showAlert(refs.loginAlert, '¡Bienvenido! Redirigiendo a tu panel…', 'success');
      setTimeout(() => { window.location.href = AFTER_LOGIN_PAGE; }, 800);
    } catch (error) {
      showAlert(refs.loginAlert, 'No fue posible conectar con el servidor. Verifica tu conexión.', 'danger');
    } finally {
      setLoginLoading(false);
    }
  });

  // =====================================
  // REGISTRO
  // =====================================
  function setRegisterLoading(isLoading) {
    refs.registerSubmitBtn.disabled = isLoading;
    refs.registerSubmitBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Registrando...'
      : '<i class="bi bi-person-check me-1"></i>Crear cuenta';
  }

  refs.registerForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    showAlert(refs.registerAlert, '');

    if (!refs.registerForm.checkValidity()) {
      refs.registerForm.classList.add('was-validated');
      return;
    }

    const formData = new FormData(refs.registerForm);
    const payload = {
      nombre: (formData.get('nombre') || '').trim(),
      correo: (formData.get('correo') || '').trim().toLowerCase(),
      password: formData.get('password') || '',
      passwordConfirm: formData.get('passwordConfirm') || '',
    };

    if (payload.password !== payload.passwordConfirm) {
      refs.registerForm.classList.add('was-validated');
      showAlert(refs.registerAlert, 'La confirmación de contraseña no coincide.', 'warning');
      return;
    }
    if (payload.password.length < 8) {
      refs.registerForm.classList.add('was-validated');
      showAlert(refs.registerAlert, 'La contraseña debe tener al menos 8 caracteres.', 'warning');
      return;
    }

    setRegisterLoading(true);
    try {
      const { response, data } = await postJson(REGISTER_ENDPOINT, payload);
      if (response.status === 201) {
        refs.registerForm.reset();
        refs.registerForm.classList.remove('was-validated');
        openVerifyStep(data.correo || payload.correo);
        showAlert(refs.registerAlert, data.message || 'Cuenta creada. Revisa tu correo.', 'success');
        return;
      }
      if (response.status === 409) { showAlert(refs.registerAlert, data.message || 'Ese correo ya está registrado.', 'warning'); return; }
      if (response.status === 400) { showAlert(refs.registerAlert, data.message || 'Revisa los campos del formulario.', 'warning'); return; }
      if (response.status === 429) { showAlert(refs.registerAlert, data.message || 'Demasiados intentos. Inténtalo más tarde.', 'warning'); return; }
      showAlert(refs.registerAlert, data.message || 'No pudimos completar tu registro.', 'danger');
    } catch (error) {
      showAlert(refs.registerAlert, 'No fue posible conectar con el servidor.', 'danger');
    } finally {
      setRegisterLoading(false);
    }
  });

  // =====================================
  // VERIFICACIÓN
  // =====================================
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
    showAlert(refs.registerAlert, '');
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

  refs.verifyForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    showAlert(refs.registerAlert, '');

    const codigo = refs.codigo.value.trim();
    if (!/^\d{6}$/.test(codigo)) {
      refs.codigo.classList.add('is-invalid');
      return;
    }
    refs.codigo.classList.remove('is-invalid');

    refs.verifySubmitBtn.disabled = true;
    refs.verifySubmitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Verificando...';

    try {
      const { response, data } = await postJson(VERIFY_ENDPOINT, { correo: state.correo, codigo });
      if (!response.ok) {
        showAlert(refs.registerAlert, data.message || 'No se pudo verificar el código.', 'danger');
        refs.verifySubmitBtn.disabled = false;
        refs.verifySubmitBtn.innerHTML = '<i class="bi bi-shield-check me-1"></i>Verificar cuenta';
        return;
      }
      showAlert(refs.registerAlert, data.message || '¡Cuenta verificada correctamente!', 'success');
      setTimeout(() => {
        closeVerifyStep();
        showLoginTab();
        showAlert(refs.loginAlert, 'Cuenta verificada. Ya puedes iniciar sesión.', 'success');
      }, 1200);
    } catch (error) {
      showAlert(refs.registerAlert, 'No pudimos conectar con el servidor.', 'danger');
      refs.verifySubmitBtn.disabled = false;
      refs.verifySubmitBtn.innerHTML = '<i class="bi bi-shield-check me-1"></i>Verificar cuenta';
    }
  });

  refs.resendBtn?.addEventListener('click', async () => {
    showAlert(refs.registerAlert, '');
    refs.resendBtn.disabled = true;
    try {
      const { response, data } = await postJson(RESEND_ENDPOINT, { correo: state.correo });
      if (!response.ok) {
        showAlert(refs.registerAlert, data.message || 'No se pudo reenviar el código.', 'danger');
        refs.resendBtn.disabled = false;
        return;
      }
      showAlert(refs.registerAlert, data.message || 'Te mandamos un nuevo código.', 'success');
      startResendCooldown();
    } catch (error) {
      showAlert(refs.registerAlert, 'No pudimos conectar con el servidor.', 'danger');
      refs.resendBtn.disabled = false;
    }
  });

  refs.changeEmailBtn?.addEventListener('click', closeVerifyStep);
  refs.haveCodeBtn?.addEventListener('click', () => {
    const correo = refs.registerForm.correo.value.trim().toLowerCase();
    if (!EMAIL_REGEX.test(correo)) {
      showAlert(refs.registerAlert, 'Escribe primero tu correo en el formulario para verificarlo.', 'warning');
      refs.registerForm.correo.focus();
      return;
    }
    showAlert(refs.registerAlert, '');
    openVerifyStep(correo);
  });
  refs.codigo?.addEventListener('input', () => {
    refs.codigo.value = refs.codigo.value.replace(/\D/g, '').slice(0, 6);
  });

  // =====================================
  // GESTIÓN DE PERFIL (Solo en Dashboard)
  // =====================================
  const initProfileManagement = () => {
    const token = localStorage.getItem('entrada_token');
    if (!token) return;

    // Poblar nombre en el input si existe
    const inputNombrePerfil = document.getElementById('inputNuevoNombre');
    if (inputNombrePerfil) {
      inputNombrePerfil.value = localStorage.getItem('entrada_nombre') || '';
    }

    // Cambiar Nombre
    document.getElementById('btnGuardarPerfil')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnGuardarPerfil');
      const nuevoNombre = inputNombrePerfil.value.trim();
      
      if (nuevoNombre.length < 3) {
        alert('El nombre debe tener al menos 3 caracteres.');
        return;
      }

      btn.disabled = true;
      btn.innerHTML = 'Guardando...';
      try {
        const { response, data } = await putJson(PROFILE_ENDPOINT, { nombre: nuevoNombre }, token);
        if (response.ok) {
          localStorage.setItem('entrada_nombre', data.user.nombre);
          alert('Perfil actualizado con éxito');
          location.reload(); 
        } else {
          alert(data.message || 'Error al actualizar el perfil.');
        }
      } catch (err) {
        alert('Error de conexión.');
      } finally {
        btn.disabled = false;
        btn.innerHTML = 'Guardar Cambios';
      }
    });

    // Solicitar Código Contraseña
    document.getElementById('btnSolicitarCodigoPass')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnSolicitarCodigoPass');
      btn.disabled = true;
      btn.innerHTML = 'Enviando...';
      try {
        const response = await fetch(REQ_PASS_ENDPOINT, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (response.ok) {
          document.getElementById('pasoSolicitarCodigo').classList.add('d-none');
          document.getElementById('pasoCambiarPassword').classList.remove('d-none');
        } else {
          alert(data.message || 'Error al solicitar el código.');
          btn.disabled = false;
          btn.innerHTML = 'Solicitar código al correo';
        }
      } catch (err) {
        alert('Error de conexión.');
        btn.disabled = false;
        btn.innerHTML = 'Solicitar código al correo';
      }
    });

    // Confirmar Nueva Contraseña
    document.getElementById('btnConfirmarPassword')?.addEventListener('click', async () => {
      const btn = document.getElementById('btnConfirmarPassword');
      const codigo = document.getElementById('inputCodigoPass').value.trim();
      const nuevaPassword = document.getElementById('inputNuevaPass').value;

      if (!/^\d{6}$/.test(codigo)) { alert('Ingresa un código de 6 dígitos.'); return; }
      if (nuevaPassword.length < 8) { alert('La contraseña debe tener al menos 8 caracteres.'); return; }

      btn.disabled = true;
      btn.innerHTML = 'Verificando...';
      try {
        const { response, data } = await postJson(CHANGE_PASS_ENDPOINT, { codigo, nuevaPassword }, token);
        if (response.ok) {
          alert('¡Tu contraseña ha sido cambiada de forma segura!');
          document.getElementById('pasoCambiarPassword').classList.add('d-none');
          document.getElementById('pasoSolicitarCodigo').classList.remove('d-none');
          document.getElementById('inputCodigoPass').value = '';
          document.getElementById('inputNuevaPass').value = '';
          btn.innerHTML = 'Confirmar y Cambiar Contraseña';
        } else {
          alert(data.message || 'El código es incorrecto o expiró.');
          btn.innerHTML = 'Confirmar y Cambiar Contraseña';
        }
      } catch (err) {
        alert('Error de conexión.');
        btn.innerHTML = 'Confirmar y Cambiar Contraseña';
      } finally {
        btn.disabled = false;
      }
    });
  };
// =====================================================================
  // RECUPERACIÓN DE CONTRASEÑA (DESDE EL LOGIN)
  // =====================================================================
  let correoRecuperacion = '';

  // 1. Mostrar la pantalla de recuperación al dar clic en "¿Olvidaste tu contraseña?"
  document.getElementById('btnForgotPass')?.addEventListener('click', () => {
    if (refs.accountTabs) refs.accountTabs.classList.add('d-none');
    if (refs.loginSection) refs.loginSection.classList.add('d-none');
    if (refs.registerSection) refs.registerSection.classList.add('d-none');
    
    const recoverSection = document.getElementById('recoverSection');
    if (recoverSection) recoverSection.classList.remove('d-none');
    
    document.getElementById('recoverEmailForm').classList.remove('d-none');
    document.getElementById('recoverPassForm').classList.add('d-none');
    
    // Ocultar el "Volver al inicio" del layout principal
    const volverInicioBtn = document.querySelector('article > p:last-child');
    if (volverInicioBtn) volverInicioBtn.classList.add('d-none');

    if (refs.title) refs.title.textContent = 'Ayuda con tu cuenta';
    if (refs.lead) refs.lead.textContent = 'Restablece tu contraseña de forma segura.';
    
    const alertEl = document.getElementById('recoverAlert');
    if (alertEl) { alertEl.classList.add('d-none'); alertEl.textContent = ''; }
  });

  // Botón para volver al Login
  document.getElementById('backToLoginBtn')?.addEventListener('click', () => {
    location.reload(); 
  });

  // 2. Enviar el correo y solicitar el código
  document.getElementById('recoverEmailForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('recoverEmailBtn');
    const inputCorreo = document.getElementById('recoverCorreo');
    const alertEl = document.getElementById('recoverAlert');
    
    correoRecuperacion = inputCorreo.value.trim().toLowerCase();
    
    btn.disabled = true; 
    btn.innerHTML = 'Enviando...';
    
    try {
      const response = await fetch('/api/users/recuperar-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoRecuperacion })
      });
      
      const data = await response.json().catch(() => ({}));
      
      if (response.ok) {
        document.getElementById('recoverEmailForm').classList.add('d-none');
        document.getElementById('recoverPassForm').classList.remove('d-none');
        if (alertEl) alertEl.classList.add('d-none');
      } else { 
        alertEl.textContent = data.message || 'No pudimos enviar el código. Verifica el correo.';
        alertEl.className = 'alert alert-warning mb-3';
      }
    } catch (err) { 
      alertEl.textContent = 'Error de conexión con el servidor.';
      alertEl.className = 'alert alert-danger mb-3';
    } finally { 
      btn.disabled = false; 
      btn.innerHTML = '<i class="bi bi-envelope me-1"></i> Enviar código'; 
    }
  });

  // 3. Validar el código y guardar la nueva contraseña
  document.getElementById('recoverPassForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('recoverPassBtn');
    const codigoInput = document.getElementById('recoverCodigo');
    const passInput = document.getElementById('recoverNuevaPass');
    const alertEl = document.getElementById('recoverAlert');
    
    const codigo = codigoInput.value.trim();
    const nuevaPassword = passInput.value;
    
    if (nuevaPassword.length < 8) {
      alertEl.textContent = 'La contraseña debe tener al menos 8 caracteres.';
      alertEl.className = 'alert alert-warning mb-3';
      return; 
    }
    
    btn.disabled = true; 
    btn.innerHTML = 'Guardando...';
    
    try {
      const response = await fetch('/api/users/restablecer-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ correo: correoRecuperacion, codigo, nuevaPassword })
      });
      
      const data = await response.json().catch(() => ({}));
      
      if (response.ok) { 
        alert('¡Contraseña restablecida con éxito!'); 
        location.reload(); 
      } else { 
        alertEl.textContent = data.message || 'Código incorrecto o expirado.';
        alertEl.className = 'alert alert-danger mb-3';
      }
    } catch (err) { 
      alertEl.textContent = 'Error de conexión con el servidor.';
      alertEl.className = 'alert alert-danger mb-3';
    } finally { 
      btn.disabled = false; 
      btn.innerHTML = 'Guardar nueva contraseña'; 
    }
  });
  
  document.addEventListener('DOMContentLoaded', () => {
    // Si estamos en Cuenta.html y ya hay token, manda a dashboard
    if (window.location.pathname.includes('Cuenta.html') && localStorage.getItem('entrada_token')) {
      window.location.replace(AFTER_LOGIN_PAGE);
      return;
    }

    // Manejo de redirección inicial en Cuenta.html
    const params = new URLSearchParams(window.location.search);
    const tab = (params.get('tab') || '').toLowerCase();
    const correoVerificar = (params.get('verificar') || '').trim().toLowerCase();

    if (EMAIL_REGEX.test(correoVerificar)) {
      showRegisterTab();
      openVerifyStep(correoVerificar);
      showAlert(refs.registerAlert, 'Tu cuenta aún no está verificada. Escribe el código que te enviamos o pide uno nuevo.', 'info');
    } else if (tab === 'registro' || tab === 'register') {
      showRegisterTab();
    } else if (refs.tabLoginBtn) {
      showLoginTab();
    }

    // Iniciar funciones de perfil (solo actúan si el HTML de perfil existe)
    initProfileManagement();
  });
})();