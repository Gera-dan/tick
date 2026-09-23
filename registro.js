(() => {
  'use strict';

  const REGISTER_ENDPOINT = '/api/users/register';

  const registerForm = document.getElementById('registerForm');
  const registerAlert = document.getElementById('registerAlert');
  const registerSubmitBtn = document.getElementById('registerSubmitBtn');

  if (!registerForm || !registerAlert || !registerSubmitBtn) return;

  function showAlert(message, type = 'danger') {
    registerAlert.textContent = message;
    registerAlert.className = `alert alert-${type}`;
    registerAlert.classList.remove('d-none');
  }

  function hideAlert() {
    registerAlert.textContent = '';
    registerAlert.className = 'alert d-none';
  }

  function setLoading(isLoading) {
    registerSubmitBtn.disabled = isLoading;
    registerSubmitBtn.innerHTML = isLoading
      ? '<span class="spinner-border spinner-border-sm me-2" aria-hidden="true"></span>Registrando...'
      : '<i class="bi bi-person-check me-1"></i>Crear cuenta';
  }

  function getRegistrationPayload(form) {
    const formData = new FormData(form);
    return {
      nombre: (formData.get('nombre') || '').trim(),
      correo: (formData.get('correo') || '').trim().toLowerCase(),
      password: formData.get('password') || '',
      passwordConfirm: formData.get('passwordConfirm') || '',
    };
  }

  registerForm.addEventListener('submit', async (event) => {
    event.preventDefault();
    event.stopPropagation();
    hideAlert();

    if (!registerForm.checkValidity()) {
      registerForm.classList.add('was-validated');
      return;
    }

    const payload = getRegistrationPayload(registerForm);

    if (payload.password !== payload.passwordConfirm) {
      registerForm.classList.add('was-validated');
      showAlert('La confirmación de contraseña no coincide.', 'warning');
      return;
    }

    if (payload.password.length < 8) {
      registerForm.classList.add('was-validated');
      showAlert('La contraseña debe tener al menos 8 caracteres.', 'warning');
      return;
    }

    setLoading(true);

    try {
      const response = await fetch(REGISTER_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json().catch(() => ({}));

      if (response.status === 201) {
        registerForm.reset();
        registerForm.classList.remove('was-validated');
        showAlert('¡Registro exitoso! Ya puedes continuar en la plataforma.', 'success');
        return;
      }

      if (response.status === 409) {
        showAlert(data.message || 'Ese correo ya está registrado. Intenta con otro.', 'warning');
        return;
      }

      if (response.status === 400) {
        showAlert(data.message || 'Revisa los campos del formulario.', 'warning');
        return;
      }

      showAlert(
        data.message || 'No pudimos completar tu registro. Inténtalo de nuevo más tarde.',
        'danger'
      );
    } catch (error) {
      showAlert('No fue posible conectar con el servidor. Verifica tu conexión e inténtalo de nuevo.', 'danger');
    } finally {
      setLoading(false);
    }
  });
})();
