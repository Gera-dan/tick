(() => {
  'use strict';

  // ======================================================================
  // CONFIGURACIÓN DE CONEXIÓN CON EL BACKEND
  //   false -> MODO DEMOSTRACIÓN: no se envía ni guarda nada; solo se
  //            simula la publicación y se muestra "¡Publicado con éxito!".
  //   true  -> se envía el evento a la API real (ver guía en publish()).
  // ======================================================================
const USE_BACKEND = true;
  const API_EVENTS_URL = '/api/events';

  const PRESETS = [
    { label: 'Música',   cat: 'Música',            src: '/assets/slider/slider1.png' },
    { label: 'Deportes', cat: 'Deportes',          src: '/assets/slider/Slider2.png' },
    { label: 'Teatro',   cat: 'Teatro',            src: '/assets/slider/slider3.png' },
    { label: 'Feria',    cat: 'Feria Tradicional', src: '/assets/slider/slider4.png' }
  ];
  const DEFAULT_IMG = PRESETS[0].src;

  const $ = (id) => document.getElementById(id);
  const refs = {};
  const state = { presetSrc: '', submitting: false, modal: null, termsModal: null, accepted: false, lastId: '' };

  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MXN';

  function cacheRefs() {
    [
      'org-form-create', 'org-preview-img', 'org-preview-title', 'org-preview-cat', 'org-preview-date',
      'org-preview-location', 'org-preview-price', 'org-preview-tickets', 'org-calc-revenue', 'org-calc-aforo',
      'org-calc-precio', 'org-input-nombre', 'org-select-cat', 'org-textarea-desc', 'org-input-slogan',
      'org-input-fecha', 'org-select-puertas', 'org-select-municipio', 'org-input-recinto', 'org-check-gratis',
      'org-input-precio', 'org-input-boletos', 'org-select-limite', 'org-input-imagen', 'org-input-org-name',
      'org-input-org-tel', 'org-select-edad', 'org-btn-submit', 'org-btn-spinner',
      'org-btn-label', 'org-form-error', 'org-desc-counter', 'org-presets', 'org-modal-success',
      'org-success-name', 'org-success-summary', 'org-success-id', 'org-success-link', 'org-btn-copy', 'org-btn-another',
      'org-modal-terms', 'org-terms-body', 'org-terms-progress', 'org-terms-hint',
      'org-btn-terms-accept', 'org-btn-terms-decline',
      'org-success-icon', 'org-verify-msg', 'org-verify-spinner', 'org-success-actions'
    ].forEach((id) => { refs[id] = $(id); });
  }

  // ---------- Fecha mínima (no retroactiva) ----------
  function setMinDate() {
    const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000);
    refs['org-input-fecha'].min = d.toISOString().slice(0, 16);
  }

  // ---------- Imagen ----------
  const isHttpUrl = (v) => /^https?:\/\/\S+$/i.test(v);
  const currentImage = () => {
    const v = refs['org-input-imagen'].value.trim();
    return isHttpUrl(v) ? v : (state.presetSrc || DEFAULT_IMG);
  };

  function renderPresets() {
    refs['org-presets'].innerHTML = '';
    PRESETS.forEach((p) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'org-preset';
      b.setAttribute('aria-label', 'Usar portada ' + p.label);
      b.innerHTML = '<img src="' + p.src + '" alt="' + p.label + '">';
      b.addEventListener('click', () => {
        state.presetSrc = p.src;
        refs['org-input-imagen'].value = p.src;
        refs['org-input-imagen'].classList.remove('is-invalid');
        if (!refs['org-select-cat'].value) refs['org-select-cat'].value = p.cat;
        updatePreview();
      });
      b.dataset.src = p.src;
      refs['org-presets'].appendChild(b);
    });
  }

  // ---------- Preview + calculadora ----------
  function updatePreview() {
    const nombre = refs['org-input-nombre'].value.trim();
    const cat = refs['org-select-cat'].value;
    const fecha = refs['org-input-fecha'].value;
    const recinto = refs['org-input-recinto'].value.trim();
    const mun = refs['org-select-municipio'].value;
    const gratis = refs['org-check-gratis'].checked;
    const precio = gratis ? 0 : Number(refs['org-input-precio'].value) || 0;
    const aforo = parseInt(refs['org-input-boletos'].value, 10) || 0;

    refs['org-preview-title'].textContent = nombre || 'Nombre de tu evento';
    refs['org-preview-title'].classList.toggle('org-preview-muted', !nombre);
    refs['org-preview-cat'].textContent = cat || 'Categoría';
    refs['org-preview-date'].textContent = fecha
      ? new Date(fecha).toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' })
      : 'Fecha por definir';
    refs['org-preview-location'].textContent = [recinto, mun].filter(Boolean).join(', ') || 'Recinto';
    refs['org-preview-tickets'].textContent = (aforo ? aforo.toLocaleString('es-MX') : '—') + ' boletos';
    refs['org-preview-price'].textContent = gratis ? 'Gratis' : money(precio);

    const img = currentImage();
    if (refs['org-preview-img'].getAttribute('src') !== img) refs['org-preview-img'].src = img;
    refs['org-presets'].querySelectorAll('.org-preset').forEach((b) => b.classList.toggle('is-active', b.dataset.src === img));

    refs['org-calc-aforo'].textContent = aforo.toLocaleString('es-MX') + ' boletos';
    refs['org-calc-precio'].textContent = gratis ? 'Gratis' : money(precio);
    refs['org-calc-revenue'].textContent = gratis ? 'Evento gratuito · acceso libre' : money(aforo * precio);

    const len = refs['org-textarea-desc'].value.length;
    refs['org-desc-counter'].textContent = len + ' caracteres (mín. 20)';
  }

  function onFreeToggle() {
    const p = refs['org-input-precio'];
    const gratis = refs['org-check-gratis'].checked;
    p.disabled = gratis;
    p.required = !gratis;
    p.value = gratis ? '0' : '';
    p.classList.remove('is-invalid', 'is-valid');
    updatePreview();
  }

  // ---------- Validación ----------
  function mark(el, ok) {
    el.classList.toggle('is-valid', ok);
    el.classList.toggle('is-invalid', !ok);
    return ok;
  }

  function validate() {
    const r = refs;
    const fecha = r['org-input-fecha'].value;
    const img = r['org-input-imagen'].value.trim();
    const nombre = r['org-input-nombre'].value.trim();
    const results = [
      mark(r['org-input-nombre'], nombre.length >= 5 && nombre.length <= 80),
      mark(r['org-select-cat'], !!r['org-select-cat'].value),
      mark(r['org-textarea-desc'], r['org-textarea-desc'].value.trim().length >= 20),
      mark(r['org-input-fecha'], !!fecha && new Date(fecha).getTime() > Date.now()),
      mark(r['org-select-municipio'], !!r['org-select-municipio'].value),
      mark(r['org-input-recinto'], r['org-input-recinto'].value.trim().length >= 4),
      mark(r['org-input-boletos'], Number.isInteger(Number(r['org-input-boletos'].value)) && Number(r['org-input-boletos'].value) >= 1),
      mark(r['org-input-org-name'], r['org-input-org-name'].value.trim().length >= 3),
      mark(r['org-input-org-tel'], /^\d{10}$/.test(r['org-input-org-tel'].value.trim()))
    ];
    if (!r['org-check-gratis'].checked) results.push(mark(r['org-input-precio'], Number(r['org-input-precio'].value) >= 1));
    if (img) results.push(mark(r['org-input-imagen'], isHttpUrl(img) || img.startsWith('/assets/')));
    return results.every(Boolean);
  }

  // ---------- Envío ----------
  // Arma el JSON del evento. Guía para conectar con el backend: ver publish().
  function buildPayload() {
    const r = refs;
    const gratis = r['org-check-gratis'].checked;
    const extras = [
      r['org-input-slogan'].value.trim(),
      r['org-textarea-desc'].value.trim(),
      'Apertura de puertas: ' + r['org-select-puertas'].value + '. Clasificación: ' + r['org-select-edad'].value +
        '. Máximo ' + r['org-select-limite'].value + ' boletos por compra.',
      'Organiza: ' + r['org-input-org-name'].value.trim() + ' · WhatsApp: ' + r['org-input-org-tel'].value.trim()
    ].filter(Boolean);

    return {
      nombre: r['org-input-nombre'].value.trim(),
      categoria: r['org-select-cat'].value,
      fechaHora: new Date(r['org-input-fecha'].value).toISOString(),
      ubicacion: r['org-input-recinto'].value.trim() + ', ' + r['org-select-municipio'].value,
      descripcion: extras.join('\n\n'),
      precioBoleto: gratis ? 0 : Number(r['org-input-precio'].value),
      cantidadBoletos: parseInt(r['org-input-boletos'].value, 10),
      imagen: currentImage()
    };
  }

  function setLoading(on) {
    state.submitting = on;
    refs['org-btn-submit'].disabled = on;
    refs['org-btn-spinner'].classList.toggle('d-none', !on);
    refs['org-btn-label'].textContent = on ? 'Publicando…' : 'Publicar evento';
  }

  async function onSubmit(e) {
    e.preventDefault();
    if (state.submitting) return;
    refs['org-form-error'].classList.add('d-none');
    if (!validate()) {
      const first = refs['org-form-create'].querySelector('.is-invalid');
      if (first) first.focus();
      return;
    }
    openTerms();
  }

  // ---------- Términos y condiciones (pop-up con scroll obligatorio) ----------
  const END_TOLERANCE = 4; // px de margen para considerar que llegó al final

  function unlockAccept() {
    if (!refs['org-btn-terms-accept'].disabled) return;
    refs['org-btn-terms-accept'].disabled = false;
    refs['org-terms-hint'].innerHTML = '<i class="bi bi-check-circle-fill me-1"></i>Listo, ya puedes aceptar.';
  }

  function updateTermsProgress() {
    const el = refs['org-terms-body'];
    const max = el.scrollHeight - el.clientHeight;
    const pct = max <= 0 ? 100 : Math.min(100, Math.round((el.scrollTop / max) * 100));
    refs['org-terms-progress'].style.width = pct + '%';
    refs['org-terms-progress'].parentElement.setAttribute('aria-valuenow', pct);
    if (max <= 0 || el.scrollTop >= max - END_TOLERANCE) unlockAccept();
  }

  function openTerms() {
    state.accepted = false;
    state.termsModal.show();
  }

  function onTermsShown() {
    refs['org-terms-body'].scrollTop = 0;
    refs['org-btn-terms-accept'].disabled = true;
    refs['org-terms-hint'].textContent = 'Desplázate hasta el final para habilitar «Aceptar».';
    updateTermsProgress();
    refs['org-terms-body'].focus();
  }

  function onTermsHidden() {
    if (state.accepted) {
      state.accepted = false;
      publish();
    } else {
      refs['org-form-error'].textContent = 'Para publicar tu evento debes aceptar los Términos y Condiciones.';
      refs['org-form-error'].classList.remove('d-none');
    }
  }

  /**
   * PUBLICAR EVENTO
   * ----------------------------------------------------------------------
   * Se ejecuta DESPUÉS de que el usuario aceptó los Términos y Condiciones.
   * Estado actual: MODO DEMOSTRACIÓN (USE_BACKEND = false), no guarda nada.
   *
   * GUÍA PARA QUIEN IMPLEMENTE EL BACKEND:
   *  1. Cambiar USE_BACKEND a true (y ajustar API_EVENTS_URL si cambia).
   *  2. Endpoint esperado: POST /api/events  (routes/web.js), body JSON.
   *     Si se agrega autenticación, enviar aquí el token/sesión en headers.
   *  3. Body que envía buildPayload() (alinear con models/Event.js):
   *       nombre          string
   *       categoria       string  (Música, Teatro, Comedia, Deportes,
   *                                Gastronomía, Feria Tradicional)
   *       fechaHora       string  ISO 8601 (UTC)
   *       ubicacion       string  "Recinto, Municipio"
   *       descripcion     string  (incluye frase corta, apertura de puertas,
   *                                clasificación, máx. por compra, organizador
   *                                y WhatsApp, concatenados en texto)
   *       precioBoleto    number  (0 = evento gratuito)
   *       cantidadBoletos integer
   *       imagen          string  (URL http(s) o ruta /assets/slider/...)
   *     Si el modelo recibe campos propios para puertas, clasificación,
   *     límite por compra u organizador, separarlos en buildPayload().
   *  4. Respuesta esperada: 2xx con JSON que incluya `_id` (también se
   *     acepta `event._id` o `evento._id`). El id se usa en el modal de
   *     éxito para el enlace evento.html?id=<id> y el botón de copiar.
   *     Errores: respuesta no 2xx con { message } o { error }; el texto se
   *     muestra en el formulario (#org-form-error).
   *  5. Aceptación de Términos y Condiciones: hoy solo se valida en el
   *     frontend (scroll hasta el final). Si se requiere registrarla,
   *     agregar al payload, por ejemplo, terminosVersion ("1.1") y
   *     terminosAceptadosEn (ISO) y crear esos campos en el modelo.
   *  6. Al terminar, showSuccess() muestra el modal "¡Publicado con éxito!".
   *     No hay que tocar nada más del flujo de interfaz.
   */
  async function publish() {
    const payload = buildPayload();
    setLoading(true);
    try {
      let id = '';

      if (USE_BACKEND) {
        const res = await fetch(API_EVENTS_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(data.message || data.error || 'No se pudo publicar el evento (' + res.status + ').');
        id = data._id || (data.event && data.event._id) || (data.evento && data.evento._id) || '';
      } else {
        // MODO DEMOSTRACIÓN: simula la espera de la red y no envía nada.
        await new Promise((resolve) => setTimeout(resolve, 600));
        console.info('[crear-evento] MODO DEMO: no se envió nada. Esto es lo que se enviaría:', payload);
      }

      showSuccess(payload, id);
    } catch (err) {
      console.error('[crear-evento] Error al publicar:', err);
      refs['org-form-error'].textContent = err.message || 'Error de conexión. Revisa tu red e inténtalo de nuevo.';
      refs['org-form-error'].classList.remove('d-none');
    } finally {
      setLoading(false);
    }
  }

  // ---------- Verificación con la XIAO ----------
  let verifyTimer = null;

  function stopVerifyPolling() {
    if (verifyTimer) { clearInterval(verifyTimer); verifyTimer = null; }
  }

  // estado: 'pendiente' | 'verificado' | 'rechazado' | 'sin-id'
  function setVerifyUI(estado) {
    const icon = refs['org-success-icon'];
    const title = $('orgModalTitle');
    const msg = refs['org-verify-msg'];
    const spinner = refs['org-verify-spinner'];
    const actions = refs['org-success-actions'];

    if (estado === 'verificado') {
      icon.className = 'bi bi-patch-check-fill org-success-icon';
      title.textContent = '¡Evento verificado y publicado!';
      msg.textContent = 'Tu evento ya aparece en la cartelera.';
      spinner.classList.add('d-none');
      actions.classList.remove('d-none');
    } else if (estado === 'rechazado') {
      icon.className = 'bi bi-x-circle-fill org-success-icon';
      title.textContent = 'Evento no verificado';
      msg.textContent = 'No pudimos verificar tu evento. Contáctanos para revisarlo.';
      spinner.classList.add('d-none');
      actions.classList.add('d-none');
    } else if (estado === 'sin-id') {
      icon.className = 'bi bi-hourglass-split org-success-icon';
      title.textContent = 'Evento enviado: falta verificarlo';
      msg.textContent = 'No pudimos consultar el estado automáticamente. Acércate al kiosko de verificación.';
      spinner.classList.add('d-none');
      actions.classList.add('d-none');
    } else {
      icon.className = 'bi bi-hourglass-split org-success-icon';
      title.textContent = 'Evento enviado: falta verificarlo';
      msg.textContent = 'Acércate al kiosko de verificación y muestra el objeto a la cámara. Esta ventana se actualiza sola.';
      spinner.classList.remove('d-none');
      actions.classList.add('d-none');
    }
  }

  function startVerifyPolling(id) {
    stopVerifyPolling();
    if (!id) { setVerifyUI('sin-id'); return; }
    setVerifyUI('pendiente');

    const check = async () => {
      try {
        const res = await fetch('/api/events/' + encodeURIComponent(id) + '/estado');
        if (!res.ok) return;
        const data = await res.json();
        if (data.estado === 'verificado' || data.estado === 'rechazado') {
          stopVerifyPolling();
          setVerifyUI(data.estado);
        }
      } catch (err) {
        console.error('[crear-evento] No se pudo consultar la verificación:', err);
      }
    };
    check();
    verifyTimer = setInterval(check, 3000);
  }

  // ---------- Modal de éxito ----------
  const shareUrl = (id) => new URL('evento.html?id=' + encodeURIComponent(id), window.location.href).href;

  function showSuccess(p, id) {
    state.lastId = id;
    refs['org-success-name'].textContent = p.nombre;
    refs['org-success-summary'].textContent =
      new Date(p.fechaHora).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + p.ubicacion +
      ' · ' + p.cantidadBoletos + ' boletos · ' + (p.precioBoleto ? money(p.precioBoleto) : 'Gratis');
    refs['org-success-id'].textContent = id || (USE_BACKEND ? 'no devuelto por la API' : 'modo demostración');
    refs['org-success-link'].href = id ? 'evento.html?id=' + encodeURIComponent(id) : 'index.html#comprador';
    refs['org-btn-copy'].disabled = !id;
    if (USE_BACKEND) startVerifyPolling(id); else setVerifyUI('verificado');
    state.modal.show();
  }

  async function copyLink() {
    if (!state.lastId) return;
    const url = shareUrl(state.lastId);
    try {
      await navigator.clipboard.writeText(url);
      refs['org-btn-copy'].innerHTML = '<i class="bi bi-check2 me-1"></i>Enlace copiado';
    } catch (err) {
      console.error('[crear-evento] No se pudo copiar:', err);
      window.prompt('Copia este enlace:', url);
    }
  }

  function resetAll() {
    stopVerifyPolling();
    refs['org-form-create'].reset();
    refs['org-form-create'].querySelectorAll('.is-valid, .is-invalid').forEach((el) => el.classList.remove('is-valid', 'is-invalid'));
    state.presetSrc = '';
    refs['org-btn-copy'].innerHTML = '<i class="bi bi-clipboard me-1"></i>Copiar enlace para compartir';
    onFreeToggle();
    state.modal.hide();
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    cacheRefs();
    state.modal = new bootstrap.Modal(refs['org-modal-success']);
    state.termsModal = new bootstrap.Modal(refs['org-modal-terms']);
    setMinDate();
    renderPresets();
    refs['org-form-create'].addEventListener('input', updatePreview);
    refs['org-form-create'].addEventListener('change', updatePreview);
    refs['org-input-imagen'].addEventListener('input', () => { state.presetSrc = ''; });
    refs['org-check-gratis'].addEventListener('change', onFreeToggle);
    refs['org-form-create'].addEventListener('submit', onSubmit);
    refs['org-btn-copy'].addEventListener('click', copyLink);
    refs['org-btn-another'].addEventListener('click', resetAll);
    refs['org-terms-body'].addEventListener('scroll', updateTermsProgress);
    refs['org-modal-terms'].addEventListener('shown.bs.modal', onTermsShown);
    refs['org-modal-terms'].addEventListener('hidden.bs.modal', onTermsHidden);
    refs['org-btn-terms-accept'].addEventListener('click', () => { state.accepted = true; state.termsModal.hide(); });
    refs['org-btn-terms-decline'].addEventListener('click', () => state.termsModal.hide());
    updatePreview();
  });
})();