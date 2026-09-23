/* ==========================================================================
   MODAL
   ========================================================================== */
.modal-content {
  border-radius: 8px;
  border: none;
}
.modal-header {
  border-bottom: 1px solid var(--paper-dim);
}
.modal-footer {
  border-top: 1px solid var(--paper-dim);
}
.form-control:focus,
.form-select:focus {
  border-color: var(--ink);
  box-shadow: 0 0 0 0.2rem rgba(0, 172, 172, 0.18);
}

/* ==========================================================================
   FORMULARIO DE CONTACTO
   ========================================================================== */
.contact-form {
  display: grid;
  gap: 0.85rem;
}

.contact-form .form-control,
.contact-form .form-select {
  border-radius: 6px;
  border: 1px solid rgba(0, 0, 0, 0.15);
}

.contact-form .form-control:focus,
.contact-form .form-select:focus {
  border-color: var(--stamp-red);
  box-shadow: 0 0 0 0.2rem rgba(0, 172, 172, 0.16);
}

.contact-form textarea {
  resize: vertical;
  min-height: 120px;
}

.contact-alert {
  min-height: 24px;
  margin-top: 0.5rem;
  font-size: 0.95rem;
}

.contact-alert.success {
  color: #0f5132;
}

.contact-alert.error {
  color: #842029;
}

/* ==========================================================================
   FOOTER
   ========================================================================== */
.footer-heading {
  font-family: var(--font-body);
  font-weight: 700;
  font-size: 0.95rem;
  color: var(--paper);
  margin-bottom: 1rem;
}
.footer-links {
  list-style: none;
  padding: 0;
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
}
.footer-links a {
  color: rgba(255, 255, 255, 0.78);
  text-decoration: none;
  font-size: 0.92rem;
}
.footer-links a:hover { color: var(--stage-teal); }
.footer-links li { color: rgba(255, 255, 255, 0.78); font-size: 0.92rem; }

.footer-map {
  margin-top: 1rem;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.2);
}
.footer-map__canvas {
  width: 100%;
  height: 200px;
  background-color: var(--paper-dim);
}
.footer-map__canvas .leaflet-pane,
.footer-map__canvas .leaflet-control { z-index: 1; }

.map-pin-icon {
  color: var(--stamp-red);
  font-size: 1.9rem;
  text-shadow: 0 2px 3px rgba(0, 0, 0, 0.35);
}

.footer-map__actions {
  display: flex;
}
.footer-map__link {
  flex: 1;
  display: block;
  background-color: rgba(255, 255, 255, 0.08);
  color: var(--paper);
  text-align: center;
  font-size: 0.82rem;
  padding: 0.5rem;
  text-decoration: none;
}
.footer-map__link:hover {
  background-color: rgba(255, 255, 255, 0.16);
  color: var(--paper);
}
.footer-map__link--directions {
  background-color: var(--stamp-red);
  font-weight: 600;
}
.footer-map__link--directions:hover {
  background-color: var(--stamp-red-dark);
  color: #fff;
}

.social-icons a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: var(--paper);
  margin-right: 0.5rem;
  text-decoration: none;
}
.social-icons a:hover {
  background-color: var(--stamp-red);
  border-color: var(--stamp-red);
}

.footer-divider {
  border-color: rgba(255, 255, 255, 0.15);
  margin: 2rem 0 1.5rem;
}

/* ==========================================================================
   RESPONSIVE
   ========================================================================== */
@media (max-width: 991.98px) {
  .carousel-caption { margin-left: 0; }
  .section { padding: 3.5rem 0; }
}
