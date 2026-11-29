/**
 * ============================================================================
 * DON SMASH BURGERS - CONFIGURACIÓN Y LÓGICA PRINCIPAL
 * Edita el objeto CONFIG de abajo para cambiar WhatsApp, nombre o moneda.
 * ============================================================================
 */
const CONFIG = {
  businessName: "Don Smash Burgers",
  // Número de WhatsApp en formato internacional sin "+", espacios ni guiones (Miami, EE.UU.):
  whatsappNumber: "13055550198",
  whatsappDisplay: "+1 305 555 0198",
  // Mensaje inicial prellenado para los botones "Pedir por WhatsApp":
  whatsappGreeting: "¡Hola Don Smash Burgers! Quiero hacer un pedido 🍔",
  currency: "$",
  // Envío gratis cuando el subtotal es igual o mayor a este monto (0 para desactivar):
  freeDeliveryThreshold: 25,
  // Costo de envío a domicilio cuando el subtotal no llega al mínimo de envío gratis:
  deliveryFee: 2.5,
  // Tiempo estimado de entrega mostrado solo en modalidad Delivery:
  deliveryEta: "25–40 min",
  // Máximo de unidades por producto en el carrito:
  maxQtyPerItem: 99,
  // Clave de localStorage (formato [{ id, qty }]; se mantiene v1 para no perder carritos guardados):
  storageKey: "don_smash_burgers_cart_v1",
};

/* ==========================================================================
   Estado de la aplicación
   ========================================================================== */
const state = {
  activeCategory: "Todas",
  cart: loadCart(),
  toastTimer: null,
};

function loadCart() {
  try {
    const raw = localStorage.getItem(CONFIG.storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    // Valida cada entrada, descarta productos que ya no existen en el catálogo,
    // une duplicados y limita la cantidad máxima.
    const merged = new Map();
    for (const item of parsed) {
      if (!item || typeof item.id !== "string") continue;
      if (!Number.isInteger(item.qty) || item.qty <= 0) continue;
      if (!getProductById(item.id)) continue;
      const qty = Math.min(CONFIG.maxQtyPerItem, (merged.get(item.id) || 0) + item.qty);
      merged.set(item.id, qty);
    }
    return Array.from(merged, ([id, qty]) => ({ id, qty }));
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    if (state.cart.length === 0) {
      localStorage.removeItem(CONFIG.storageKey);
    } else {
      localStorage.setItem(CONFIG.storageKey, JSON.stringify(state.cart));
    }
  } catch {
    // Silenciar errores de almacenamiento (modo privado estricto o cuota llena)
  }
}

/* ==========================================================================
   Utilidades
   ========================================================================== */
// Dinero en centavos (enteros) para evitar errores de redondeo decimal.
function toCents(amount) {
  return Math.round(Number(amount) * 100);
}

function formatCents(cents) {
  return `${CONFIG.currency}${(cents / 100).toFixed(2)}`;
}

function formatMoney(amount) {
  return formatCents(toCents(amount));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function getBadgeClass(badge) {
  const normalized = badge.toLowerCase();
  if (normalized.includes("picante") || normalized.includes("valientes")) {
    return "sticker sticker--fire";
  }
  if (normalized.includes("vegetariana")) {
    return "sticker sticker--veggie";
  }
  return "sticker";
}

function getProductById(id) {
  return (window.PRODUCTS || []).find((item) => item.id === id);
}

// Anuncia un mensaje a lectores de pantalla (región #sr-status, role="status").
function announce(message) {
  const el = document.getElementById("sr-status");
  if (!el) return;
  el.textContent = "";
  setTimeout(() => {
    el.textContent = message;
  }, 50);
}

// Actualiza solo el texto de los botones "Agregar" sin reconstruir las tarjetas:
// conserva el foco del teclado y evita volver a pintar todas las imágenes.
function syncMenuButtons() {
  document.querySelectorAll(".add-btn[data-add-id]").forEach((btn) => {
    if (btn.classList.contains("is-added")) return;
    const inCart = state.cart.find((c) => c.id === btn.dataset.addId);
    btn.textContent = inCart ? `Agregar (+${inCart.qty})` : "Agregar";
  });
}

// Re-pinta el carrito y devuelve el foco al mismo control (o al más cercano si ya no existe).
function rerenderCartKeepingFocus() {
  const active = document.activeElement;
  let attr = null;
  let id = null;
  if (active && active.closest && active.closest("#cart-items-container")) {
    attr = ["data-qty-dec", "data-qty-inc", "data-remove-id"].find((a) => active.hasAttribute(a));
    id = attr ? active.getAttribute(attr) : null;
  }

  renderCart();
  if (!attr) return;

  const target =
    document.querySelector(`#cart-items-container [${attr}="${CSS.escape(id)}"]`) ||
    document.querySelector("#cart-items-container [data-remove-id]") ||
    document.querySelector("#cart-empty a");
  if (target) target.focus();
}

/* ==========================================================================
   Renderizado del Menú
   ========================================================================== */
function renderCategoryFilters() {
  const container = document.getElementById("menu-filters");
  if (!container) return;

  const categories = [
    "Todas",
    "Hamburguesas",
    "Combos",
    "Acompañantes",
    "Bebidas",
    "Postres",
  ];

  container.innerHTML = categories
    .map((cat) => {
      const isActive = state.activeCategory === cat;
      return `
        <button
          type="button"
          class="filter-btn ${isActive ? "is-active" : ""}"
          data-category="${escapeHtml(cat)}"
          aria-pressed="${isActive}"
        >
          ${escapeHtml(cat)}
        </button>
      `;
    })
    .join("");
}

function renderMenu() {
  const grid = document.getElementById("menu-grid");
  if (!grid) return;

  const products = window.PRODUCTS || [];
  const filtered =
    state.activeCategory === "Todas"
      ? products
      : products.filter((item) => item.category === state.activeCategory);

  grid.innerHTML = filtered
    .map((product) => {
      const badgesHtml = (product.badges || [])
        .map(
          (badge) =>
            `<span class="${getBadgeClass(badge)}">${escapeHtml(badge)}</span>`
        )
        .join("");

      const inCart = state.cart.find((c) => c.id === product.id);
      const btnLabel = inCart ? `Agregar (+${inCart.qty})` : "Agregar";

      return `
        <article class="product-card" data-product-id="${escapeHtml(product.id)}">
          <div class="product-media">
            ${badgesHtml ? `<div class="product-badges">${badgesHtml}</div>` : ""}
            <img
              src="${escapeHtml(product.image)}"
              alt="${escapeHtml(product.alt || product.name)}"
              loading="lazy"
              decoding="async"
              width="600"
              height="375"
            />
          </div>
          <div class="product-body">
            <div class="product-top">
              <h3 class="product-name">${escapeHtml(product.name)}</h3>
              <span class="product-price">${formatMoney(product.price)}</span>
            </div>
            <p class="product-desc">${escapeHtml(product.description)}</p>
            <div class="product-footer">
              <span class="product-category-label">${escapeHtml(product.category)}</span>
              <button
                type="button"
                class="add-btn"
                data-add-id="${escapeHtml(product.id)}"
                aria-label="Agregar ${escapeHtml(product.name)} al carrito"
              >
                ${btnLabel}
              </button>
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

/* ==========================================================================
   Gestión del Carrito
   ========================================================================== */
function addToCart(productId, triggerButton) {
  const product = getProductById(productId);
  if (!product) return;

  const existing = state.cart.find((item) => item.id === productId);
  if (existing && existing.qty >= CONFIG.maxQtyPerItem) {
    showToast(`Máximo ${CONFIG.maxQtyPerItem} unidades de "${product.name}" por pedido`);
    return;
  }
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: productId, qty: 1 });
  }

  saveCart();
  renderCart();
  syncMenuButtons();
  bumpCartTrigger();
  showToast(`"${product.name}" agregado al pedido`);

  if (triggerButton) {
    // El texto original se guarda solo la primera vez (con clics rápidos no se queda en "¡Agregado!").
    if (!triggerButton.classList.contains("is-added")) {
      triggerButton.dataset.originalText = triggerButton.textContent.trim();
    }
    triggerButton.classList.add("is-added");
    triggerButton.textContent = "¡Agregado!";
    clearTimeout(triggerButton._resetTimer);
    triggerButton._resetTimer = setTimeout(() => {
      triggerButton.classList.remove("is-added");
      // Solo las tarjetas del menú muestran el contador "(+n)"; los demás
      // botones (p. ej. el de la promo) recuperan su texto original.
      if (triggerButton.classList.contains("add-btn")) {
        syncMenuButtons();
      } else {
        triggerButton.textContent = triggerButton.dataset.originalText || "Agregar";
      }
    }, 650);
  }
}

function updateQuantity(productId, delta) {
  const idx = state.cart.findIndex((item) => item.id === productId);
  if (idx === -1) return;

  const product = getProductById(productId);
  const newQty = Math.min(CONFIG.maxQtyPerItem, state.cart[idx].qty + delta);
  const removed = newQty <= 0;
  if (removed) {
    state.cart.splice(idx, 1);
  } else {
    state.cart[idx].qty = newQty;
  }

  saveCart();
  rerenderCartKeepingFocus();
  syncMenuButtons();
  if (product) {
    announce(removed ? `${product.name} eliminado del pedido` : `${product.name}: ${newQty} en el pedido`);
  }
}

function removeFromCart(productId) {
  const product = getProductById(productId);
  state.cart = state.cart.filter((item) => item.id !== productId);
  saveCart();
  rerenderCartKeepingFocus();
  syncMenuButtons();
  if (product) announce(`${product.name} eliminado del pedido`);
}

function clearCart() {
  state.cart = [];
  saveCart();
  renderCart();
  syncMenuButtons();
  announce("Pedido vaciado");
  // El botón "Vaciar" desaparece: el foco pasa al enlace del carrito vacío.
  document.querySelector("#cart-empty a")?.focus();
}

function getSelectedMethod() {
  const checked = document.querySelector('input[name="orderMethod"]:checked');
  return checked ? checked.value : "delivery";
}

function calculateTotals() {
  let subtotalCents = 0;
  let totalItems = 0;

  for (const item of state.cart) {
    const product = getProductById(item.id);
    if (!product) continue;
    subtotalCents += toCents(product.price) * item.qty;
    totalItems += item.qty;
  }

  const method = getSelectedMethod();
  const thresholdCents = toCents(CONFIG.freeDeliveryThreshold);
  const freeDeliveryEnabled = thresholdCents > 0;
  const qualifiesFreeDelivery = freeDeliveryEnabled && subtotalCents >= thresholdCents;
  const deliveryCents =
    method === "delivery" && totalItems > 0 && !qualifiesFreeDelivery
      ? toCents(CONFIG.deliveryFee)
      : 0;

  return {
    subtotalCents,
    totalItems,
    method,
    freeDeliveryEnabled,
    qualifiesFreeDelivery,
    remainingCents: Math.max(0, thresholdCents - subtotalCents),
    deliveryCents,
    totalCents: subtotalCents + deliveryCents,
  };
}

function renderCart() {
  const badge = document.getElementById("header-cart-count");
  const listContainer = document.getElementById("cart-items-container");
  const emptyState = document.getElementById("cart-empty");
  const summaryEl = document.getElementById("cart-summary");
  const clearBtn = document.getElementById("clear-cart-btn");
  const submitBtn = document.getElementById("checkout-submit-btn");

  const subtotalEl = document.getElementById("cart-subtotal");
  const deliveryRowEl = document.getElementById("cart-delivery-row");
  const deliveryEl = document.getElementById("cart-delivery");
  const etaRowEl = document.getElementById("cart-eta-row");
  const etaEl = document.getElementById("cart-eta");
  const totalEl = document.getElementById("cart-total");
  const shippingBar = document.getElementById("free-shipping-bar");

  const totals = calculateTotals();

  if (badge) {
    badge.textContent = String(totals.totalItems);
  }

  // El aria-label del enlace reemplaza su contenido, así que incluye el contador.
  const cartTrigger = document.getElementById("header-cart-trigger");
  if (cartTrigger) {
    cartTrigger.setAttribute(
      "aria-label",
      totals.totalItems > 0
        ? `Ir al carrito de pedido, ${totals.totalItems} ${totals.totalItems === 1 ? "producto" : "productos"}`
        : "Ir al carrito de pedido"
    );
  }

  if (submitBtn) {
    submitBtn.disabled = totals.totalItems === 0;
  }

  if (!listContainer || !emptyState || !summaryEl) return;

  if (totals.totalItems === 0) {
    emptyState.hidden = false;
    listContainer.innerHTML = "";
    summaryEl.hidden = true;
    if (deliveryRowEl) deliveryRowEl.hidden = true;
    if (etaRowEl) etaRowEl.hidden = true;
    if (shippingBar) shippingBar.textContent = "";
    if (clearBtn) clearBtn.hidden = true;
    return;
  }

  emptyState.hidden = true;
  summaryEl.hidden = false;
  if (clearBtn) clearBtn.hidden = false;

  listContainer.innerHTML = state.cart
    .map((item) => {
      const product = getProductById(item.id);
      if (!product) return "";
      const lineTotalCents = toCents(product.price) * item.qty;

      return `
        <div class="cart-item" data-cart-id="${escapeHtml(item.id)}">
          <div class="cart-item-info">
            <h3>${escapeHtml(product.name)}</h3>
            <p class="cart-item-price">${formatMoney(product.price)} c/u &bull; Subtotal: <strong>${formatCents(lineTotalCents)}</strong></p>
          </div>
          <div class="cart-item-controls">
            <button
              type="button"
              class="qty-btn"
              data-qty-dec="${escapeHtml(item.id)}"
              aria-label="Disminuir cantidad de ${escapeHtml(product.name)}"
            >−</button>
            <span class="qty-value" aria-live="polite">${item.qty}</span>
            <button
              type="button"
              class="qty-btn"
              data-qty-inc="${escapeHtml(item.id)}"
              aria-label="Aumentar cantidad de ${escapeHtml(product.name)}"
            >+</button>
            <button
              type="button"
              class="remove-btn"
              data-remove-id="${escapeHtml(item.id)}"
              aria-label="Eliminar ${escapeHtml(product.name)} del carrito"
              title="Quitar"
            >&times;</button>
          </div>
        </div>
      `;
    })
    .join("");

  if (subtotalEl) subtotalEl.textContent = formatCents(totals.subtotalCents);

  if (deliveryRowEl && deliveryEl) {
    if (totals.method === "pickup") {
      deliveryRowEl.hidden = true;
    } else {
      deliveryRowEl.hidden = false;
      deliveryEl.textContent =
        totals.deliveryCents === 0 ? "GRATIS" : formatCents(totals.deliveryCents);
    }
  }

  if (etaRowEl && etaEl) {
    etaEl.textContent = CONFIG.deliveryEta;
    etaRowEl.hidden = totals.method !== "delivery";
  }

  if (totalEl) totalEl.textContent = formatCents(totals.totalCents);

  if (shippingBar) {
    if (totals.method === "pickup") {
      shippingBar.className = "free-shipping-bar is-unlocked";
      shippingBar.textContent =
        "Retiro en local seleccionado: sin costo de envío.";
    } else if (totals.qualifiesFreeDelivery) {
      shippingBar.className = "free-shipping-bar is-unlocked";
      shippingBar.textContent =
        "¡Desbloqueaste ENVÍO GRATIS en tu pedido!";
    } else if (totals.freeDeliveryEnabled) {
      shippingBar.className = "free-shipping-bar";
      shippingBar.textContent = `Te faltan ${formatCents(totals.remainingCents)} para envío gratis`;
    } else {
      shippingBar.className = "free-shipping-bar";
      shippingBar.textContent = "";
    }
  }
}

// Reinicia la animación CSS sin forzar reflow síncrono (sin leer offsetWidth).
function bumpCartTrigger() {
  const trigger = document.getElementById("header-cart-trigger");
  if (!trigger) return;
  trigger.classList.remove("is-bumped");
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      trigger.classList.add("is-bumped");
    });
  });
}

function showToast(message) {
  const toast = document.getElementById("toast");
  const toastMsg = document.getElementById("toast-message");
  if (!toast || !toastMsg) return;

  toastMsg.textContent = message;
  toast.classList.add("is-visible");
  announce(message);

  if (state.toastTimer) {
    clearTimeout(state.toastTimer);
  }
  state.toastTimer = setTimeout(() => {
    toast.classList.remove("is-visible");
  }, 2800);
}

/* ==========================================================================
   Formulario de Checkout y WhatsApp
   ========================================================================== */
function syncAddressField() {
  const method = getSelectedMethod();
  const addressGroup = document.getElementById("address-group");
  const addressInput = document.getElementById("customer-address");
  if (!addressGroup || !addressInput) return;

  const isDelivery = method === "delivery";
  addressGroup.hidden = !isDelivery;
  addressInput.required = isDelivery;
  if (!isDelivery) setFieldError(addressInput, "customer-address-error", "");
}

// Muestra u oculta el mensaje de error junto a un campo (accesible con aria-invalid).
function setFieldError(input, errorId, message) {
  if (!input) return;
  const errorEl = document.getElementById(errorId);
  if (message) {
    input.setAttribute("aria-invalid", "true");
    input.classList.add("is-invalid");
    if (errorEl) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    }
  } else {
    input.removeAttribute("aria-invalid");
    input.classList.remove("is-invalid");
    if (errorEl) {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }
}

// Valida nombre y (solo en delivery) dirección. Devuelve los valores limpios.
function validateCheckoutForm(method) {
  const nameInput = document.getElementById("customer-name");
  const addressInput = document.getElementById("customer-address");
  const notesInput = document.getElementById("customer-notes");

  const name = (nameInput?.value || "").trim();
  const address = (addressInput?.value || "").trim();
  const notes = (notesInput?.value || "").trim();

  let nameError = "";
  if (!name) {
    nameError = "Escribe tu nombre para que sepamos a quién entregar el pedido.";
  } else if (name.length < 2) {
    nameError = "El nombre es muy corto. Escribe al menos 2 letras.";
  }

  let addressError = "";
  if (method === "delivery") {
    if (!address) {
      addressError = "Indica tu dirección de entrega (calle, número o referencia).";
    } else if (address.length < 5) {
      addressError = "La dirección es muy corta. Agrega calle, número o referencia.";
    }
  }

  setFieldError(nameInput, "customer-name-error", nameError);
  setFieldError(addressInput, "customer-address-error", addressError);

  const firstInvalid = nameError ? nameInput : addressError ? addressInput : null;
  return { valid: !firstInvalid, firstInvalid, name, address, notes };
}

function buildWhatsAppOrderMessage(totals, { name, address, notes }) {
  const isDelivery = totals.method === "delivery";
  const lines = [
    `🍔 *NUEVO PEDIDO - ${CONFIG.businessName.toUpperCase()}*`,
    "",
    `👤 *Cliente:* ${name}`,
    `🚚 *Modalidad:* ${isDelivery ? "Delivery" : "Recoger en local"}`,
  ];

  if (isDelivery) {
    lines.push(`📍 *Dirección:* ${address}`);
  }

  lines.push("", "*Detalle del pedido:*");
  for (const item of state.cart) {
    const product = getProductById(item.id);
    if (!product) continue;
    const lineCents = toCents(product.price) * item.qty;
    lines.push(`• ${item.qty}x ${product.name} - ${formatCents(lineCents)}`);
  }

  lines.push("", `Subtotal: ${formatCents(totals.subtotalCents)}`);
  if (isDelivery) {
    lines.push(
      `Envío: ${totals.deliveryCents === 0 ? "GRATIS" : formatCents(totals.deliveryCents)}`
    );
  } else {
    lines.push("Envío: sin costo (retiro en local)");
  }
  lines.push(`💰 *TOTAL:* ${formatCents(totals.totalCents)}`);

  if (notes) {
    lines.push("", `📝 *Notas:* ${notes}`);
  }

  return lines.join("\n");
}

function handleCheckoutSubmit(event) {
  event.preventDefault();
  const feedback = document.getElementById("checkout-feedback");
  if (feedback) feedback.textContent = "";

  const totals = calculateTotals();
  if (totals.totalItems === 0) {
    if (feedback) {
      feedback.textContent =
        "Agrega al menos un producto del menú antes de enviar tu pedido.";
    }
    return;
  }

  const result = validateCheckoutForm(totals.method);
  if (!result.valid) {
    result.firstInvalid?.focus();
    return;
  }

  const message = buildWhatsAppOrderMessage(totals, result);
  const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodeURIComponent(message)}`;

  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

function hydrateWhatsAppLinks() {
  const genericMsg = encodeURIComponent(CONFIG.whatsappGreeting);
  const directUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${genericMsg}`;

  document.querySelectorAll("[data-wa-link]").forEach((anchor) => {
    anchor.setAttribute("href", directUrl);
    anchor.setAttribute("target", "_blank");
    anchor.setAttribute("rel", "noopener noreferrer");
  });

  document.querySelectorAll("[data-tel-link]").forEach((anchor) => {
    anchor.setAttribute("href", `tel:+${CONFIG.whatsappNumber}`);
  });

  document.querySelectorAll("[data-wa-display]").forEach((el) => {
    el.textContent = CONFIG.whatsappDisplay;
  });
}

/* ==========================================================================
   Navegación móvil, Acordeón FAQ, Scroll Reveal y Mapa diferido
   ========================================================================== */
function setupMobileMenu(desktopQuery) {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-nav");
  if (!toggle || !drawer) return;

  // Con el drawer abierto, el resto de la página no recibe foco ni clics (atributo inert).
  const behindDrawer = document.querySelectorAll("main, footer.site-footer, .whatsapp-float");
  const desktop = desktopQuery || window.matchMedia("(min-width: 960px)");

  function setOpen(isOpen, { restoreFocus = false } = {}) {
    toggle.setAttribute("aria-expanded", String(isOpen));
    drawer.classList.toggle("is-open", isOpen);
    drawer.setAttribute("aria-hidden", String(!isOpen));
    behindDrawer.forEach((el) => {
      el.inert = isOpen;
    });
    document.body.style.overflow = isOpen ? "hidden" : "";
    if (isOpen) {
      drawer.querySelector("a")?.focus();
    } else if (restoreFocus) {
      toggle.focus();
    }
  }

  toggle.addEventListener("click", () => {
    const currentlyOpen = toggle.getAttribute("aria-expanded") === "true";
    setOpen(!currentlyOpen);
  });

  drawer.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => setOpen(false));
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && drawer.classList.contains("is-open")) {
      setOpen(false, { restoreFocus: true });
    }
  });

  // Si se rota la pantalla o se agranda la ventana con el drawer abierto, se cierra y libera el scroll.
  desktop.addEventListener("change", (e) => {
    if (e.matches) setOpen(false);
  });
}

function setupFaqAccordion() {
  const triggers = Array.from(document.querySelectorAll(".faq-trigger"));
  triggers.forEach((btn, index) => {
    btn.addEventListener("click", () => {
      const expanded = btn.getAttribute("aria-expanded") === "true";
      const panelId = btn.getAttribute("aria-controls");
      const panel = panelId ? document.getElementById(panelId) : null;

      // Cerrar otros items para mantener limpio el acordeón
      triggers.forEach((otherBtn) => {
        if (otherBtn !== btn) {
          otherBtn.setAttribute("aria-expanded", "false");
          const otherId = otherBtn.getAttribute("aria-controls");
          const otherPanel = otherId ? document.getElementById(otherId) : null;
          if (otherPanel) otherPanel.hidden = true;
        }
      });

      btn.setAttribute("aria-expanded", String(!expanded));
      if (panel) panel.hidden = expanded;
    });

    btn.addEventListener("keydown", (e) => {
      let targetIndex = null;
      if (e.key === "ArrowDown") targetIndex = (index + 1) % triggers.length;
      else if (e.key === "ArrowUp") targetIndex = (index - 1 + triggers.length) % triggers.length;
      else if (e.key === "Home") targetIndex = 0;
      else if (e.key === "End") targetIndex = triggers.length - 1;

      if (targetIndex !== null) {
        e.preventDefault();
        triggers[targetIndex].focus();
      }
    });
  });
}

function setupScrollReveal(prefersReduced) {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;

  const reduced =
    typeof prefersReduced === "boolean"
      ? prefersReduced
      : window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduced || !("IntersectionObserver" in window)) {
    elements.forEach((el) => el.classList.add("is-visible"));
    return;
  }

  const observer = new IntersectionObserver(
    (entries, obs) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          obs.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.12, rootMargin: "0px 0px -30px 0px" }
  );

  elements.forEach((el) => observer.observe(el));
}

function setupMarqueePause() {
  const btn = document.getElementById("marquee-toggle");
  const wrap = document.querySelector(".marquee-wrap");
  if (!btn || !wrap) return;

  btn.addEventListener("click", () => {
    const paused = btn.getAttribute("aria-pressed") !== "true";
    btn.setAttribute("aria-pressed", String(paused));
    wrap.classList.toggle("is-paused", paused);
  });
}

// Carga el iframe de Google Maps solo cuando la persona se acerca a #ubicacion.
function setupLazyMap() {
  const iframe = document.querySelector(".map-frame iframe[data-src]");
  if (!iframe) return;

  const loadMap = () => {
    const src = iframe.dataset.src;
    if (!src) return;
    iframe.src = src;
    iframe.removeAttribute("data-src");
  };

  if (!("IntersectionObserver" in window)) {
    loadMap();
    return;
  }

  const target = iframe.closest("#ubicacion") || iframe;
  const observer = new IntersectionObserver(
    (entries, obs) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        loadMap();
        obs.disconnect();
      }
    },
    { rootMargin: "300px 0px" }
  );

  observer.observe(target);
}

/* ==========================================================================
   Eventos delegados & Inicialización
   ========================================================================== */
function setupEventListeners() {
  // Filtros de categoría
  const filterContainer = document.getElementById("menu-filters");
  filterContainer?.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-category]");
    if (!btn) return;
    state.activeCategory = btn.dataset.category;
    renderCategoryFilters();
    renderMenu();
    // Los botones se re-pintan: se devuelve el foco al activo y se anuncia el resultado.
    filterContainer.querySelector('[aria-pressed="true"]')?.focus();
    const count = document.querySelectorAll("#menu-grid .product-card").length;
    announce(`${count} ${count === 1 ? "producto" : "productos"} en ${state.activeCategory}`);
  });

  filterContainer?.addEventListener("keydown", (e) => {
    const buttons = Array.from(filterContainer.querySelectorAll("[data-category]"));
    const currentIndex = buttons.indexOf(document.activeElement);
    if (currentIndex === -1) return;

    let targetIndex = null;
    if (e.key === "ArrowRight") targetIndex = (currentIndex + 1) % buttons.length;
    else if (e.key === "ArrowLeft") targetIndex = (currentIndex - 1 + buttons.length) % buttons.length;
    else if (e.key === "Home") targetIndex = 0;
    else if (e.key === "End") targetIndex = buttons.length - 1;

    if (targetIndex !== null) {
      e.preventDefault();
      buttons[targetIndex].focus();
    }
  });

  // Botones Agregar en menú y promociones
  document.addEventListener("click", (e) => {
    const addBtn = e.target.closest("[data-add-id]");
    if (addBtn) {
      addToCart(addBtn.dataset.addId, addBtn);
      return;
    }

    const decBtn = e.target.closest("[data-qty-dec]");
    if (decBtn) {
      updateQuantity(decBtn.dataset.qtyDec, -1);
      return;
    }

    const incBtn = e.target.closest("[data-qty-inc]");
    if (incBtn) {
      updateQuantity(incBtn.dataset.qtyInc, 1);
      return;
    }

    const removeBtn = e.target.closest("[data-remove-id]");
    if (removeBtn) {
      removeFromCart(removeBtn.dataset.removeId);
    }
  });

  // Vaciar carrito
  document
    .getElementById("clear-cart-btn")
    ?.addEventListener("click", clearCart);

  // Cambio Delivery / Recoger
  document
    .querySelectorAll('input[name="orderMethod"]')
    .forEach((radio) => {
      radio.addEventListener("change", () => {
        syncAddressField();
        renderCart();
      });
    });

  // Limpia el error de un campo en cuanto la persona vuelve a escribir
  [
    ["customer-name", "customer-name-error"],
    ["customer-address", "customer-address-error"],
  ].forEach(([inputId, errorId]) => {
    const input = document.getElementById(inputId);
    input?.addEventListener("input", () => setFieldError(input, errorId, ""));
  });

  // Envío de pedido
  document
    .getElementById("checkout-form")
    ?.addEventListener("submit", handleCheckoutSubmit);
}

function setupWhatsAppScrollBehavior(initialScrollY, wideQuery) {
  const waBtn = document.querySelector(".whatsapp-float");
  if (!waBtn) return;

  // Debe coincidir con el breakpoint del CSS (icono circular por debajo de 900px)
  const isWide = wideQuery || window.matchMedia("(min-width: 900px)");

  let lastY = typeof initialScrollY === "number" ? initialScrollY : window.scrollY;
  let stopTimer = null;
  let scrollRafId = 0;
  const visibleSections = new Set();

  function syncWhatsAppVisibility(hiddenByScroll) {
    if (isWide.matches) {
      waBtn.classList.remove("is-hidden-scroll", "is-hidden-area");
      return;
    }

    if (hiddenByScroll !== undefined) {
      waBtn.classList.toggle("is-hidden-scroll", hiddenByScroll);
    }
    waBtn.classList.toggle("is-hidden-area", visibleSections.size > 0);
  }

  // Ocultar en móvil mientras el carrito o el footer estén visibles
  if ("IntersectionObserver" in window) {
    const cartEl = document.getElementById("carrito");
    const footerEl = document.querySelector("footer.site-footer");
    const areaObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleSections.add(entry.target);
          } else {
            visibleSections.delete(entry.target);
          }
        });
        syncWhatsAppVisibility();
      },
      { threshold: 0.05 }
    );
    if (cartEl) areaObserver.observe(cartEl);
    if (footerEl) areaObserver.observe(footerEl);
  }

  window.addEventListener(
    "scroll",
    () => {
      if (scrollRafId) return;
      // Agrupa lectura de scrollY y escritura de clases dentro del mismo frame
      scrollRafId = requestAnimationFrame(() => {
        scrollRafId = 0;
        if (isWide.matches) {
          syncWhatsAppVisibility(false);
          return;
        }

        const currentY = window.scrollY;
        const scrollingDown = currentY > lastY && currentY > 80;
        lastY = currentY;
        syncWhatsAppVisibility(scrollingDown);

        if (stopTimer) clearTimeout(stopTimer);
        stopTimer = setTimeout(() => {
          syncWhatsAppVisibility(false);
        }, 450);
      });
    },
    { passive: true }
  );
}

document.addEventListener("DOMContentLoaded", () => {
  // 1. Fase de lecturas de layout/media queries ANTES de escribir en el DOM (evita forced reflow)
  const initialScrollY = window.scrollY;
  const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const wideMediaQuery = window.matchMedia("(min-width: 900px)");
  const desktopMediaQuery = window.matchMedia("(min-width: 960px)");

  // 2. Fase de escrituras del DOM y registro de observadores/eventos
  hydrateWhatsAppLinks();
  renderCategoryFilters();
  renderMenu();
  syncAddressField();
  renderCart();
  setupMobileMenu(desktopMediaQuery);
  setupFaqAccordion();
  setupEventListeners();
  setupScrollReveal(prefersReduced);
  setupMarqueePause();
  setupWhatsAppScrollBehavior(initialScrollY, wideMediaQuery);
  setupLazyMap();
});
