/* ═══════════════════════════════════════════════════════════
   MURPHLAD — PREMIUM CONSTRUCTION & BUILDING MATERIALS
   app.js · Multi-Page Shared Architecture · Persistent Cart
═══════════════════════════════════════════════════════════ */

'use strict';

/* ── STATE & PERSISTENCE ───────────────────────────────── */
const STORAGE_KEYS = {
  CART: 'murphlad_cart_v3',
  THEME: 'murphlad_theme_v3',
};

const state = {
  cart: loadCartFromStorage(),
  drawerOpen: false,
  modalOpen: false,
};

function loadCartFromStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CART);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    return [];
  }
}

function saveCartToStorage() {
  try {
    localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(state.cart));
  } catch (e) { }
}

/* ── DOM REFS HELPER ────────────────────────────────────── */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => [...ctx.querySelectorAll(sel)];

/* ══════════════════════════════════════════════════════════
   1. QUICK PAGE REVEAL
══════════════════════════════════════════════════════ */
(function initPageTransitions() {
  const veil = $('.page-transition');
  if (!veil) return;

  window.addEventListener('DOMContentLoaded', () => {
    requestAnimationFrame(() => {
      veil.classList.add('out');
    });
  });
})();

/* ══════════════════════════════════════════════════════════
   2. THEME CONTROLLER (Light / Dark)
══════════════════════════════════════════════════════ */
const SVG_MOON = '<path d="M12.3 2a10 10 0 0 0-.19 20 10 10 0 0 0 8.7-5.11 8 8 0 0 1-8.51-14.89z"/>';
const SVG_SUN = '<path d="M12 7c-2.76 0-5 2.24-5 5s2.24 5 5 5 5-2.24 5-5-2.24-5-5-5zM2 13h2c.55 0 1-.45 1-1s-.45-1-1-1H2c-.55 0-1 .45-1 1s.45 1 1 1zm18 0h2c.55 0 1-.45 1-1s-.45-1-1-1h-2c-.55 0-1 .45-1 1s.45 1 1 1zM11 2v2c0 .55.45 1 1 1s1-.45 1-1V2c0-.55-.45-1-1-1s-1 .45-1 1zm0 18v2c0 .55.45 1 1 1s1-.45 1-1v-2c0-.55-.45-1-1-1s-1 .45-1 1zM5.99 4.58c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41L5.99 4.58zm12.37 12.37c-.39-.39-1.03-.39-1.41 0s-.39 1.03 0 1.41l1.06 1.06c.39.39 1.03.39 1.41 0s.39-1.03 0-1.41l-1.06-1.06zm1.06-10.96c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06zM7.05 18.36c.39-.39.39-1.03 0-1.41s-1.03-.39-1.41 0l-1.06 1.06c-.39.39-.39 1.03 0 1.41s1.03.39 1.41 0l1.06-1.06z"/>';

(function initTheme() {
  const saved = localStorage.getItem(STORAGE_KEYS.THEME);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);

  const toggles = $$('.theme-toggle, #themeToggle');
  toggles.forEach(btn => {
    btn.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      applyTheme(current === 'dark' ? 'light' : 'dark');
    });
  });
})();

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEYS.THEME, theme);
  const icons = $$('#themeIcon');
  icons.forEach(ic => {
    ic.innerHTML = theme === 'dark' ? SVG_SUN : SVG_MOON;
  });
}

/* ══════════════════════════════════════════════════════════
   3. MOBILE NAVIGATION DRAWER
══════════════════════════════════════════════════════ */
(function initMobileNav() {
  const hamburger = $('#hamburgerBtn');
  const drawer = $('#mobileMenuDrawer');

  if (!hamburger || !drawer) return;

  function toggleMenu(show) {
    const isOpen = show !== undefined ? show : !drawer.classList.contains('open');
    drawer.classList.toggle('open', isOpen);
    hamburger.classList.toggle('active', isOpen);
    hamburger.setAttribute('aria-expanded', isOpen);
    document.body.style.overflow = isOpen ? 'hidden' : '';
  }

  hamburger.addEventListener('click', (e) => {
    e.stopPropagation();
    toggleMenu();
  });

  // Close when clicking any nav link or footer action in the drawer
  $$('.mobile-nav-link, .mobile-menu-footer a').forEach(link => {
    link.addEventListener('click', () => toggleMenu(false));
  });

  // Close on Escape key
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.classList.contains('open')) {
      toggleMenu(false);
    }
  });

  // Close when window resized to desktop
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1024 && drawer.classList.contains('open')) {
      toggleMenu(false);
    }
  }, { passive: true });
})();

/* ══════════════════════════════════════════════════════════
   4. CART CONTROLLER & PERSISTENCE
══════════════════════════════════════════════════════ */
const cartDrawer = $('#cartDrawer');
const drawerOverlay = $('#drawerOverlay');
const cartCloseBtn = $('#cartCloseBtn');
const cartBody = $('#cartBody');
const cartEmpty = $('#cartEmpty');
const cartSummary = $('#cartSummary');
const cartTotalItems = $('#cartTotalItems');
const checkoutBtn = $('#checkoutBtn');

function initCartTriggers() {
  $$('.cart-btn, #cartBtn').forEach(btn => {
    btn.addEventListener('click', () => {
      state.drawerOpen ? closeDrawer() : openDrawer();
    });
  });

  if (cartCloseBtn) cartCloseBtn.addEventListener('click', closeDrawer);
  if (drawerOverlay) {
    drawerOverlay.addEventListener('click', () => {
      if (state.drawerOpen) closeDrawer();
      if (state.modalOpen) closeModal();
    });
  }

  // Quantity controls on product cards
  $$('.product-card').forEach(card => {
    const minus = $('.qty-minus', card);
    const plus = $('.qty-plus', card);
    const input = $('.qty-input', card);

    if (minus && plus && input) {
      minus.addEventListener('click', () => {
        const val = parseInt(input.value, 10);
        if (val > 1) input.value = val - 1;
      });

      plus.addEventListener('click', () => {
        const val = parseInt(input.value, 10);
        if (val < 999) input.value = val + 1;
      });

      input.addEventListener('change', () => {
        let val = parseInt(input.value, 10);
        if (isNaN(val) || val < 1) val = 1;
        if (val > 999) val = 999;
        input.value = val;
      });
    }

    const addBtn = $('.add-to-order-btn', card);
    if (addBtn && input) {
      addBtn.addEventListener('click', () => {
        const id = addBtn.dataset.id;
        const name = addBtn.dataset.name;
        const price = addBtn.dataset.price || '';
        const qty = parseInt(input.value, 10) || 1;

        addToCart({ id, name, qty, price });

        const origHTML = addBtn.innerHTML;
        addBtn.innerHTML = '<span>Added!</span>';
        addBtn.style.background = 'var(--accent)';
        addBtn.style.color = 'var(--accent-text)';
        addBtn.style.borderColor = 'var(--accent)';
        setTimeout(() => {
          addBtn.innerHTML = origHTML;
          addBtn.style.background = '';
          addBtn.style.color = '';
          addBtn.style.borderColor = '';
        }, 1400);
      });
    }
  });

  updateCartUI();
}

function addToCart(item) {
  const existing = state.cart.find(c => c.id === item.id);
  if (existing) {
    existing.qty += item.qty;
  } else {
    state.cart.push({ ...item });
  }
  saveCartToStorage();
  updateCartUI();
  showToast(`Added ${item.qty}t of ${item.name} to order`);
}

function removeFromCart(id) {
  const item = state.cart.find(c => c.id === id);
  state.cart = state.cart.filter(c => c.id !== id);
  saveCartToStorage();
  updateCartUI();
  if (item) showToast(`Removed ${item.name}`);
}

function updateCartUI() {
  const total = state.cart.reduce((sum, item) => sum + item.qty, 0);

  $$('.cart-count').forEach(badge => {
    if (total > 0) {
      badge.textContent = total > 99 ? '99+' : total;
      badge.classList.add('visible');
    } else {
      badge.classList.remove('visible');
    }
  });

  if (!cartBody || !cartEmpty) return;

  renderCartItems();

  if (state.cart.length > 0) {
    cartEmpty.style.display = 'none';
    if (cartSummary) cartSummary.style.display = 'block';
    if (checkoutBtn) checkoutBtn.style.display = 'flex';
    if (cartTotalItems) cartTotalItems.textContent = total;
  } else {
    cartEmpty.style.display = 'flex';
    if (cartSummary) cartSummary.style.display = 'none';
    if (checkoutBtn) checkoutBtn.style.display = 'none';
  }
}

function renderCartItems() {
  $$('.cart-item', cartBody).forEach(el => el.remove());

  state.cart.forEach(item => {
    const el = document.createElement('div');
    el.className = 'cart-item';
    el.dataset.id = item.id;
    el.innerHTML = `
      <div class="cart-item-icon">
        <svg viewBox="0 0 24 24" style="width:20px;height:20px;fill:currentColor;"><path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-7 14H6v-4h6v4zm0-6H6V7h6v4zm7 6h-5v-4h5v4zm0-6h-5V7h5v4z"/></svg>
      </div>
      <div class="cart-item-info">
        <div class="cart-item-name">${escapeHtml(item.name)}</div>
        <div class="cart-item-qty">Quantity: ${item.qty} tonne${item.qty !== 1 ? 's' : ''}</div>
      </div>
      <div class="cart-item-price">${item.price ? formatPrice(item.price) : 'Quote'}</div>
      <button class="cart-item-remove" aria-label="Remove ${escapeHtml(item.name)}">
        <svg viewBox="0 0 24 24" style="width:18px;height:18px;fill:currentColor;"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"/></svg>
      </button>
    `;
    el.querySelector('.cart-item-remove').addEventListener('click', () => {
      removeFromCart(item.id);
    });
    cartBody.insertBefore(el, cartEmpty);
  });
}

function openDrawer() {
  if (!cartDrawer || !drawerOverlay) return;
  cartDrawer.classList.add('open');
  drawerOverlay.classList.add('open');
  state.drawerOpen = true;
  document.body.style.overflow = 'hidden';
}

function closeDrawer() {
  if (!cartDrawer || !drawerOverlay) return;
  cartDrawer.classList.remove('open');
  drawerOverlay.classList.remove('open');
  state.drawerOpen = false;
  if (!state.modalOpen) document.body.style.overflow = '';
}

/* ══════════════════════════════════════════════════════════
   5. CHECKOUT MODAL & WHATSAPP
══════════════════════════════════════════════════════ */
const modalOverlay = $('#modalOverlay');
const checkoutModal = $('#checkoutModal');
const modalCloseBtn = $('#modalCloseBtn');
const checkoutForm = $('#checkoutForm');
const checkoutOrderSummary = $('#checkoutOrderSummary');

function initCheckoutModal() {
  if (checkoutBtn) {
    checkoutBtn.addEventListener('click', () => {
      closeDrawer();
      setTimeout(openModal, 200);
    });
  }

  if (modalCloseBtn) modalCloseBtn.addEventListener('click', closeModal);

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const nameVal = $('#cName')?.value.trim();
      const phoneVal = $('#cPhone')?.value.trim();
      const addressVal = $('#cAddress')?.value.trim();
      const noteVal = $('#cNote')?.value.trim();

      $$('.form-error').forEach(el => el.textContent = '');
      $$('.form-group input, .form-group textarea').forEach(el => el.classList.remove('error'));

      let valid = true;
      if (!nameVal) {
        $('#nameError').textContent = 'Please enter your name.';
        $('#cName')?.classList.add('error');
        valid = false;
      }
      if (!phoneVal) {
        $('#phoneError').textContent = 'Please enter your phone number.';
        $('#cPhone')?.classList.add('error');
        valid = false;
      }
      if (!addressVal) {
        $('#addressError').textContent = 'Please enter the delivery site address.';
        $('#cAddress')?.classList.add('error');
        valid = false;
      }

      if (!valid) return;

      const orderLines = state.cart.map(item =>
        `  • ${item.name}: ${item.qty} tonne${item.qty !== 1 ? 's' : ''}`
      ).join('\n');

      const msg = [
        `🪨 *NEW ORDER INQUIRY — MURPHLAD BUILDING MATERIALS*`,
        `📍 *Source:* Ratcon Quarry, Ikija, Lagos Expressway, Ibadan`,
        ``,
        `👤 *Client Name:* ${nameVal}`,
        `📞 *Contact Phone:* ${phoneVal}`,
        `🚛 *Delivery Site:* ${addressVal}`,
        noteVal ? `📝 *Notes:* ${noteVal}` : '',
        ``,
        `📦 *Materials Requested:*`,
        orderLines,
        ``,
        `_Please confirm current per-tonne pricing and haulage to our site._`
      ].filter(Boolean).join('\n');

      const waUrl = `https://wa.me/2348055352334?text=${encodeURIComponent(msg)}`;
      window.open(waUrl, '_blank', 'noopener');

      checkoutForm.innerHTML = `
        <div style="text-align:center; padding: 2.5rem 1rem; display:flex; flex-direction:column; align-items:center; gap:1.25rem;">
          <div style="width:68px;height:68px;border-radius:50%;background:rgba(37,211,102,0.15);display:flex;align-items:center;justify-content:center;color:#25d366;">
            <svg viewBox="0 0 24 24" style="width:36px;height:36px;fill:currentColor;"><path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2z"/></svg>
          </div>
          <div>
            <h3 style="font-family:var(--font-serif);font-size:1.5rem;font-weight:600;color:var(--text-primary);margin-bottom:0.5rem;">Order Sent to WhatsApp!</h3>
            <p style="color:var(--text-secondary);font-size:0.9375rem;line-height:1.6;max-width:36ch;margin:0 auto;">Our Ratcon Quarry dispatch team has received your order request and will provide delivery details shortly.</p>
          </div>
          <button class="btn btn--gold btn--md" id="closeSuccessBtn"><span>Close &amp; Done</span></button>
        </div>
      `;

      $('#closeSuccessBtn')?.addEventListener('click', () => {
        closeModal();
        state.cart = [];
        saveCartToStorage();
        updateCartUI();
        setTimeout(() => location.reload(), 300);
      });
    });
  }
}

function openModal() {
  if (!modalOverlay) return;
  renderCheckoutOrderSummary();
  modalOverlay.classList.add('open');
  state.modalOpen = true;
  document.body.style.overflow = 'hidden';
  setTimeout(() => $('#cName', checkoutModal)?.focus(), 100);
}

function closeModal() {
  if (!modalOverlay) return;
  modalOverlay.classList.remove('open');
  state.modalOpen = false;
  if (!state.drawerOpen) document.body.style.overflow = '';
}

function renderCheckoutOrderSummary() {
  if (!checkoutOrderSummary) return;
  checkoutOrderSummary.innerHTML = `
    <div class="checkout-order-summary-title">Selected Order Materials</div>
    ${state.cart.map(item => `
      <div class="checkout-order-item">
        <span class="checkout-order-item-name">${escapeHtml(item.name)}</span>
        <span class="checkout-order-item-qty">${item.qty} tonne${item.qty !== 1 ? 's' : ''}</span>
      </div>
    `).join('')}
  `;
}

/* ══════════════════════════════════════════════════════════
   6. CONTACT QUOTE FORM
══════════════════════════════════════════════════════ */
function initQuoteForm() {
  const quoteForm = $('#quoteForm');
  if (!quoteForm) return;

  quoteForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const name = $('#qName')?.value.trim();
    const phone = $('#qPhone')?.value.trim();
    const site = $('#qSite')?.value.trim();
    const tonnes = $('#qTonnes')?.value.trim() || 'Undetermined';
    const notes = $('#qNotes')?.value.trim();

    const selectedMats = $$('input[name="material"]:checked', quoteForm).map(cb => cb.value);

    let valid = true;
    if (!name) {
      $('#qNameError').textContent = 'Please enter your name.';
      $('#qName').classList.add('error');
      valid = false;
    }
    if (!phone) {
      $('#qPhoneError').textContent = 'Please enter your phone number.';
      $('#qPhone').classList.add('error');
      valid = false;
    }
    if (!site) {
      $('#qSiteError').textContent = 'Please enter the site delivery location.';
      $('#qSite').classList.add('error');
      valid = false;
    }

    if (!valid) return;

    const materialsText = selectedMats.length > 0 ? selectedMats.join(', ') : 'General Inquiry';

    const msg = [
      `🏛️ *QUARRY DIRECT QUOTE REQUEST — MURPHLAD*`,
      `📍 *Source:* Ratcon Quarry, Ikija, Lagos Expressway, Ibadan`,
      ``,
      `👤 *Client:* ${name}`,
      `📞 *Phone:* ${phone}`,
      `📍 *Site Location:* ${site}`,
      `⚖️ *Est. Tonnage:* ${tonnes}`,
      `🪨 *Materials Required:* ${materialsText}`,
      notes ? `📝 *Project Description:* ${notes}` : '',
      ``,
      `_Requesting pricing, haulage estimates and delivery timeline._`
    ].filter(Boolean).join('\n');

    const waUrl = `https://wa.me/2348055352334?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, '_blank', 'noopener');
    showToast('Quote request forwarded to WhatsApp!');
  });
}

/* ══════════════════════════════════════════════════════════
   7. CATEGORY FILTER (products.html)
══════════════════════════════════════════════════════ */
function initCategoryFilter() {
  const filterBtns = $$('.filter-btn');
  const cards = $$('.product-card');
  if (!filterBtns.length || !cards.length) return;
  const searchInput = $('#productSearch');
  const resultsLabel = $('#catalogResults');
  const emptyState = $('#catalogEmpty');
  let activeFilter = 'all';

  function applyFilters() {
    const query = searchInput ? searchInput.value.trim().toLowerCase() : '';
    let visibleCount = 0;

    cards.forEach((card, i) => {
      const matchesCategory = activeFilter === 'all' || card.dataset.category === activeFilter;
      const matchesSearch = !query || card.textContent.toLowerCase().includes(query);
      const matches = matchesCategory && matchesSearch;

      if (matches) {
        visibleCount += 1;
        card.classList.remove('hidden');
        card.classList.remove('in-view');
        setTimeout(() => card.classList.add('in-view'), 30 + i * 35);
      } else {
        card.classList.add('hidden');
      }
    });

    if (resultsLabel) {
      resultsLabel.textContent = `Showing ${visibleCount} ${visibleCount === 1 ? 'material' : 'materials'}`;
    }
    if (emptyState) emptyState.hidden = visibleCount > 0;
  }

  filterBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      filterBtns.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      activeFilter = btn.dataset.filter;
      applyFilters();
    });
  });

  if (searchInput) searchInput.addEventListener('input', applyFilters);
  applyFilters();
}

/* ══════════════════════════════════════════════════════════
   8. HERO SLIDESHOW
══════════════════════════════════════════════════════ */
function initHeroSlides() {
  const slides = $$('.hero-slide');
  if (!slides.length) return;
  let current = 0;
  setInterval(() => {
    slides[current].classList.remove('active');
    current = (current + 1) % slides.length;
    slides[current].classList.add('active');
  }, 5000);
}

/* ══════════════════════════════════════════════════════════
   9. SCROLL REVEAL & HEADER SHADOW
══════════════════════════════════════════════════════ */
function initScrollReveal() {
  const header = $('#siteHeader');
  window.addEventListener('scroll', () => {
    if (header) {
      if (window.scrollY > 20) {
        header.classList.add('scrolled');
      } else {
        header.classList.remove('scrolled');
      }
    }
  }, { passive: true });

  const targets = $$('.reveal-up, .reveal-card');
  if (!targets.length) return;

  if (!('IntersectionObserver' in window)) {
    targets.forEach(el => el.classList.add('in-view'));
    return;
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      }
    });
  }, {
    threshold: 0.08,
    rootMargin: '0px 0px -40px 0px',
  });

  targets.forEach(el => observer.observe(el));
}

/* ══════════════════════════════════════════════════════
   10. TOAST NOTIFICATION
══════════════════════════════════════════════════════ */
let toastTimer = null;
function showToast(msg, duration = 2600) {
  let toast = $('#toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'toast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  if (toastTimer) clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), duration);
}

/* ══════════════════════════════════════════════════════
   11. UTILITIES
══════════════════════════════════════════════════════ */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatPrice(price) {
  if (!price) return 'Quote';
  const num = parseFloat(price);
  if (isNaN(num)) return price;
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
  }).format(num);
}

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (state.modalOpen) closeModal();
    else if (state.drawerOpen) closeDrawer();
  }
});

/* ── BOOTSTRAP ─────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initCartTriggers();
  initCheckoutModal();
  initQuoteForm();
  initCategoryFilter();
  initHeroSlides();
  initScrollReveal();
});
