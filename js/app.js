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
  currency: "$",
  // Envío gratis cuando el subtotal es igual o mayor a este monto (0 para desactivar):
  freeDeliveryThreshold: 25,
  // Costo base de envío cuando el pedido es menor o igual al mínimo de envío gratis:
  deliveryFee: 2.5,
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
    // Descarta entradas corruptas (id no textual o cantidad inválida)
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        Number.isInteger(item.qty) &&
        item.qty > 0
    );
  } catch {
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(CONFIG.storageKey, JSON.stringify(state.cart));
  } catch {
    // Silenciar errores de almacenamiento en navegación privada estricta
  }
}

/* ==========================================================================
   Utilidades
   ========================================================================== */
function formatMoney(amount) {
  return `${CONFIG.currency}${Number(amount).toFixed(2)}`;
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
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({ id: productId, qty: 1 });
  }

  saveCart();
  renderCart();
  renderMenu();
  bumpCartTrigger();
  showToast(`"${product.name}" agregado al pedido`);

  if (triggerButton) {
    triggerButton.classList.add("is-added");
    const originalText = triggerButton.textContent;
    triggerButton.textContent = "¡Agregado!";
    setTimeout(() => {
      triggerButton.classList.remove("is-added");
      // Actualizar texto si sigue en DOM
      if (document.body.contains(triggerButton)) {
        const current = state.cart.find((c) => c.id === productId);
        // Solo las tarjetas del menú muestran el contador "(+n)"; los demás
        // botones (p. ej. el de la promo) recuperan su texto original.
        const isMenuButton = triggerButton.closest(".product-card");
        triggerButton.textContent =
          current && isMenuButton ? `Agregar (+${current.qty})` : originalText;
      }
    }, 650);
  }
}

function updateQuantity(productId, delta) {
  const idx = state.cart.findIndex((item) => item.id === productId);
  if (idx === -1) return;

  state.cart[idx].qty += delta;
  if (state.cart[idx].qty <= 0) {
    state.cart.splice(idx, 1);
  }

  saveCart();
  renderCart();
  renderMenu();
}

function removeFromCart(productId) {
  state.cart = state.cart.filter((item) => item.id !== productId);
  saveCart();
  renderCart();
  renderMenu();
}

function clearCart() {
  state.cart = [];
  saveCart();
  renderCart();
  renderMenu();
}

function getSelectedMethod() {
  const checked = document.querySelector('input[name="orderMethod"]:checked');
  return checked ? checked.value : "delivery";
}

function calculateTotals() {
  let subtotal = 0;
  let totalItems = 0;

  for (const item of state.cart) {
    const product = getProductById(item.id);
    if (!product) continue;
    subtotal += product.price * item.qty;
    totalItems += item.qty;
  }

  const method = getSelectedMethod();
  const qualifiesFreeDelivery = subtotal >= CONFIG.freeDeliveryThreshold;
  const deliveryCost =
    method === "delivery" && totalItems > 0 && !qualifiesFreeDelivery
      ? CONFIG.deliveryFee
      : 0;

  return {
    subtotal,
    totalItems,
    method,
    qualifiesFreeDelivery,
    deliveryCost,
    total: subtotal + deliveryCost,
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
  const totalEl = document.getElementById("cart-total");
  const shippingBar = document.getElementById("free-shipping-bar");

  const totals = calculateTotals();

  if (badge) {
    badge.textContent = String(totals.totalItems);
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
      const lineTotal = product.price * item.qty;

      return `
        <div class="cart-item" data-cart-id="${escapeHtml(item.id)}">
          <div class="cart-item-info">
            <h4>${escapeHtml(product.name)}</h4>
            <p class="cart-item-price">${formatMoney(product.price)} c/u &bull; Subtotal: <strong>${formatMoney(lineTotal)}</strong></p>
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

  if (subtotalEl) subtotalEl.textContent = formatMoney(totals.subtotal);

  if (deliveryRowEl && deliveryEl) {
    if (totals.method === "pickup") {
      deliveryRowEl.hidden = true;
    } else {
      deliveryRowEl.hidden = false;
      deliveryEl.textContent =
        totals.deliveryCost === 0 ? "GRATIS" : formatMoney(totals.deliveryCost);
    }
  }

  if (totalEl) totalEl.textContent = formatMoney(totals.total);

  if (shippingBar) {
    if (totals.method === "pickup") {
      shippingBar.className = "free-shipping-bar is-unlocked";
      shippingBar.textContent =
        "Retiro en local seleccionado: sin costo de envío.";
    } else if (totals.qualifiesFreeDelivery) {
      shippingBar.className = "free-shipping-bar is-unlocked";
      shippingBar.textContent =
        "¡Desbloqueaste ENVÍO GRATIS en tu pedido!";
    } else {
      const remaining = Math.max(0, CONFIG.freeDeliveryThreshold - totals.subtotal);
      shippingBar.className = "free-shipping-bar";
      shippingBar.textContent = `Te faltan ${formatMoney(remaining)} para envío gratis`;
    }
  }
}

function bumpCartTrigger() {
  const trigger = document.getElementById("header-cart-trigger");
  if (!trigger) return;
  trigger.classList.remove("is-bumped");
  void trigger.offsetWidth;
  trigger.classList.add("is-bumped");
}

function showToast(message) {
  const toast = document.getElementById("toast");
  const toastMsg = document.getElementById("toast-message");
  if (!toast || !toastMsg) return;

  toastMsg.textContent = message;
  toast.classList.add("is-visible");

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

  const nameInput = document.getElementById("customer-name");
  const addressInput = document.getElementById("customer-address");
  const notesInput = document.getElementById("customer-notes");

  const name = (nameInput?.value || "").trim();
  const address = (addressInput?.value || "").trim();
  const notes = (notesInput?.value || "").trim();

  if (!name) {
    if (feedback) feedback.textContent = "Por favor, escribe tu nombre.";
    nameInput?.focus();
    return;
  }

  if (totals.method === "delivery" && !address) {
    if (feedback) {
      feedback.textContent =
        "Por favor, indica tu dirección para el delivery.";
    }
    addressInput?.focus();
    return;
  }

  const lines = [
    `🍔 *NUEVO PEDIDO - ${CONFIG.businessName.toUpperCase()}*`,
    "",
    `👤 *Cliente:* ${name}`,
    `🚚 *Modalidad:* ${totals.method === "delivery" ? "Delivery" : "Recoger en local"}`,
  ];

  if (totals.method === "delivery") {
    lines.push(`📍 *Dirección:* ${address}`);
  }

  lines.push("", "*Detalle del pedido:*");
  for (const item of state.cart) {
    const product = getProductById(item.id);
    if (!product) continue;
    lines.push(
      `• ${item.qty}x ${product.name} (${formatMoney(product.price * item.qty)})`
    );
  }

  lines.push("");
  lines.push(`Subtotal: ${formatMoney(totals.subtotal)}`);
  if (totals.method === "delivery") {
    lines.push(
      `Envío: ${totals.deliveryCost === 0 ? "GRATIS" : formatMoney(totals.deliveryCost)}`
    );
  }
  lines.push(`💰 *TOTAL:* ${formatMoney(totals.total)}`);

  if (notes) {
    lines.push("", `📝 *Notas:* ${notes}`);
  }

  const encodedMessage = encodeURIComponent(lines.join("\n"));
  const whatsappUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${encodedMessage}`;

  window.open(whatsappUrl, "_blank", "noopener,noreferrer");
}

function hydrateWhatsAppLinks() {
  const genericMsg = encodeURIComponent(
    `¡Hola ${CONFIG.businessName}! Quiero hacer un pedido 🍔`
  );
  const directUrl = `https://wa.me/${CONFIG.whatsappNumber}?text=${genericMsg}`;

  document.querySelectorAll("[data-wa-link]").forEach((anchor) => {
    anchor.setAttribute("href", directUrl);
  });

  document.querySelectorAll("[data-wa-display]").forEach((el) => {
    el.textContent = CONFIG.whatsappDisplay;
  });
}

/* ==========================================================================
   Navegación móvil, Acordeón FAQ y Scroll Reveal
   ========================================================================== */
function setupMobileMenu() {
  const toggle = document.getElementById("menu-toggle");
  const drawer = document.getElementById("mobile-nav");
  if (!toggle || !drawer) return;

  function setOpen(isOpen) {
    toggle.setAttribute("aria-expanded", String(isOpen));
    drawer.classList.toggle("is-open", isOpen);
    drawer.setAttribute("aria-hidden", String(!isOpen));
    document.body.style.overflow = isOpen ? "hidden" : "";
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
      setOpen(false);
      toggle.focus();
    }
  });
}

function setupFaqAccordion() {
  const triggers = document.querySelectorAll(".faq-trigger");
  triggers.forEach((btn) => {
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
  });
}

function setupScrollReveal() {
  const elements = document.querySelectorAll(".reveal");
  if (!elements.length) return;

  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  if (prefersReduced || !("IntersectionObserver" in window)) {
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

  // Envío de pedido
  document
    .getElementById("checkout-form")
    ?.addEventListener("submit", handleCheckoutSubmit);
}

function setupWhatsAppScrollBehavior() {
  const waBtn = document.querySelector(".whatsapp-float");
  if (!waBtn) return;

  // Debe coincidir con el breakpoint del CSS (icono circular por debajo de 900px)
  const COMPACT_MAX_WIDTH = 900;

  let lastY = window.scrollY;
  let stopTimer = null;
  const visibleSections = new Set();

  function syncWhatsAppVisibility(hiddenByScroll) {
    if (window.innerWidth >= COMPACT_MAX_WIDTH) {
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
      if (window.innerWidth >= COMPACT_MAX_WIDTH) {
        syncWhatsAppVisibility(false);
        return;
      }

      const currentY = window.scrollY;
      const scrollingDown = currentY > lastY && currentY > 80;
      syncWhatsAppVisibility(scrollingDown);
      lastY = currentY;

      if (stopTimer) clearTimeout(stopTimer);
      stopTimer = setTimeout(() => {
        syncWhatsAppVisibility(false);
      }, 450);
    },
    { passive: true }
  );
}

document.addEventListener("DOMContentLoaded", () => {
  hydrateWhatsAppLinks();
  renderCategoryFilters();
  renderMenu();
  syncAddressField();
  renderCart();
  setupMobileMenu();
  setupFaqAccordion();
  setupEventListeners();
  setupScrollReveal();
  setupWhatsAppScrollBehavior();
});
