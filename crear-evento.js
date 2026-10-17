(() => {
  'use strict';

  const PRESETS = [
    { label: 'Música',   cat: 'Música',            src: '/assets/slider/slider1.png' },
    { label: 'Deportes', cat: 'Deportes',          src: '/assets/slider/Slider2.png' },
    { label: 'Teatro',   cat: 'Teatro',            src: '/assets/slider/slider3.png' },
    { label: 'Feria',    cat: 'Feria Tradicional', src: '/assets/slider/slider4.png' }
  ];
  const DEFAULT_IMG = PRESETS[0].src;

  const $ = (id) => document.getElementById(id);
  const refs = {};
  const state = { presetSrc: '', submitting: false, modal: null, lastId: '' };

  const money = (n) => '$' + Number(n || 0).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MXN';

  function cacheRefs() {
    [
      'org-form-create', 'org-preview-img', 'org-preview-title', 'org-preview-cat', 'org-preview-date',
      'org-preview-location', 'org-preview-price', 'org-preview-tickets', 'org-calc-revenue', 'org-calc-aforo',
      'org-calc-precio', 'org-input-nombre', 'org-select-cat', 'org-textarea-desc', 'org-input-slogan',
      'org-input-fecha', 'org-select-puertas', 'org-select-municipio', 'org-input-recinto', 'org-check-gratis',
      'org-input-precio', 'org-input-boletos', 'org-select-limite', 'org-input-imagen', 'org-input-org-name',
      'org-input-org-tel', 'org-select-edad', 'org-check-terminos', 'org-btn-submit', 'org-btn-spinner',
      'org-btn-label', 'org-form-error', 'org-desc-counter', 'org-presets', 'org-modal-success',
      'org-success-name', 'org-success-summary', 'org-success-id', 'org-success-link', 'org-btn-copy', 'org-btn-another'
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
      mark(r['org-input-org-tel'], /^\d{10}$/.test(r['org-input-org-tel'].value.trim())),
      mark(r['org-check-terminos'], r['org-check-terminos'].checked)
    ];
    if (!r['org-check-gratis'].checked) results.push(mark(r['org-input-precio'], Number(r['org-input-precio'].value) >= 1));
    if (img) results.push(mark(r['org-input-imagen'], isHttpUrl(img) || img.startsWith('/assets/')));
    return results.every(Boolean);
  }

  // ---------- Envío ----------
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
    const payload = buildPayload();
    setLoading(true);
    try {
      const res = await fetch('/api/events', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || data.error || 'No se pudo publicar el evento (' + res.status + ').');
      const id = data._id || (data.event && data.event._id) || (data.evento && data.evento._id) || '';
      showSuccess(payload, id);
    } catch (err) {
      console.error('[crear-evento] Error al publicar:', err);
      refs['org-form-error'].textContent = err.message || 'Error de conexión. Revisa tu red e inténtalo de nuevo.';
      refs['org-form-error'].classList.remove('d-none');
    } finally {
      setLoading(false);
    }
  }

  // ---------- Modal de éxito ----------
  const shareUrl = (id) => new URL('evento.html?id=' + encodeURIComponent(id), window.location.href).href;

  function showSuccess(p, id) {
    state.lastId = id;
    refs['org-success-name'].textContent = p.nombre;
    refs['org-success-summary'].textContent =
      new Date(p.fechaHora).toLocaleString('es-MX', { dateStyle: 'medium', timeStyle: 'short' }) + ' · ' + p.ubicacion +
      ' · ' + p.cantidadBoletos + ' boletos · ' + (p.precioBoleto ? money(p.precioBoleto) : 'Gratis');
    refs['org-success-id'].textContent = id || 'no devuelto por la API';
    refs['org-success-link'].href = id ? 'evento.html?id=' + encodeURIComponent(id) : 'index.html#comprador';
    refs['org-btn-copy'].disabled = !id;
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
    setMinDate();
    renderPresets();
    refs['org-form-create'].addEventListener('input', updatePreview);
    refs['org-form-create'].addEventListener('change', updatePreview);
    refs['org-input-imagen'].addEventListener('input', () => { state.presetSrc = ''; });
    refs['org-check-gratis'].addEventListener('change', onFreeToggle);
    refs['org-form-create'].addEventListener('submit', onSubmit);
    refs['org-btn-copy'].addEventListener('click', copyLink);
    refs['org-btn-another'].addEventListener('click', resetAll);
    updatePreview();
  });
})();
