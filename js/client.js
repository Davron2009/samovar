import { store } from './store.js';
import { CATEGORIES, AVAILABLE_TABLES } from './data.js';
import { formatCurrency } from './receipt.js';

let tempSelectedTable = store.selectedTable || 'Stol 1';
let tempGuestCount = store.guestCount || 2;
let orderStatusPoller = null;
const orderTrackingStorageKey = 'samovar_active_order_v1';
const validOrderStatuses = new Set(['yangi', 'tayyorlanmoqda', 'yetkazildi', 'tolandi']);
let trackedOrder = loadTrackedOrder();
let lastOrderStatusErrorAt = 0;

function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, character => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[character]);
}

export function initClientApp() {
  updateTableInfoPill();
  renderCategories();
  renderClientProducts();
  renderClientOrderTracker();
  renderStickyCartBar();
  renderCartDrawer();
  bindClientEvents();
  if (trackedOrder && trackedOrder.status !== 'tolandi') startOrderStatusPolling();

  // If table and guests haven't been confirmed yet (first open via QR code), prompt immediately!
  if (!store.isTableConfirmed) {
    setTimeout(() => {
      openTableAndGuestsModal(false);
    }, 200);
  }
}

export function updateTableInfoPill() {
  const pillText = document.getElementById('client-table-info-text');
  if (pillText) {
    pillText.textContent = `${store.selectedTable} • ${store.guestCount} kishi ▾`;
  }
}

// Render horizontal category navigation
export function renderCategories() {
  const container = document.getElementById('client-categories-nav');
  if (!container) return;

  container.innerHTML = CATEGORIES.map(cat => {
    const isActive = store.activeCategory === cat.id;
    return `
      <button 
        class="category-chip ${isActive ? 'active' : ''}" 
        data-cat-id="${cat.id}"
        id="client-cat-btn-${cat.id.replace(/\s+/g, '-').toLowerCase()}"
      >
        <span>${cat.icon}</span>
        <span>${cat.name}</span>
      </button>
    `;
  }).join('');

  // Wire click handlers
  container.querySelectorAll('.category-chip').forEach(btn => {
    btn.onclick = () => {
      const catId = btn.getAttribute('data-cat-id');
      store.setCategory(catId);
    };
  });
}

// Render product cards with MAVJUD / TUGADI status
export function renderClientProducts() {
  const feed = document.getElementById('client-food-feed');
  if (!feed) return;

  const currentCat = store.activeCategory;
  const search = store.searchQuery;

  const filtered = store.products.filter(p => {
    const matchesCat = currentCat === 'all' || p.category === currentCat;
    const matchesSearch = !search || 
      p.name.toLowerCase().includes(search) || 
      p.description.toLowerCase().includes(search);
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    feed.innerHTML = `
      <div style="text-align: center; padding: 40px 20px; color: var(--text-tertiary);">
        <div style="font-size: 2.5rem; margin-bottom: 8px;">🍽️</div>
        <h4 style="font-family: var(--font-display); color: var(--teal-900); font-size: 1.1rem;">Taomlar topilmadi</h4>
        <p style="font-size: 0.8rem; margin-top: 4px;">Boshqa kategoriya yoki qidiruv so'zini sinab ko'ring</p>
      </div>
    `;
    return;
  }

  feed.innerHTML = filtered.map(prod => {
    const isOutOfStock = prod.status === 'tugadi';
    const cartQty = store.cart[prod.id] || 0;

    return `
      <div 
        class="food-card ${isOutOfStock ? 'card-out-of-stock' : ''}" 
        id="client-product-card-${prod.id}"
      >
        <!-- Food Thumbnail -->
        <div class="food-card-thumb">
          <img src="${escapeHTML(prod.image)}" alt="${escapeHTML(prod.name)}" loading="lazy" onerror="this.style.background='#ECEFF0'">
        </div>

        <!-- Food Details -->
        <div class="food-card-body">
          <div class="food-card-title-row">
            <h3 class="food-card-name">${escapeHTML(prod.name)}</h3>
            ${isOutOfStock
              ? `<span class="status-badge-chip status-tugadi" title="Ushbu taom omborda tugagan">Tugadi</span>`
              : `<span class="status-badge-chip status-mavjud" title="Buyurtma berish mumkin">Mavjud</span>`}
          </div>
          
          <p class="food-card-desc">${escapeHTML(prod.description)}</p>

          ${prod.badge ? `<span class="food-card-tag">${escapeHTML(prod.badge)}</span>` : ''}

          <div class="food-card-footer">
            <div class="food-card-price-block">
              <div class="food-card-price">
                ${new Intl.NumberFormat('uz-UZ').format(prod.price)} <span>so'm</span>
              </div>
            </div>

            <!-- Action: Stepper, Add button, or Disabled Button for TUGADI -->
            <div class="cart-action-container">
              ${isOutOfStock ? `
                <button 
                  class="btn-add-food disabled-btn" 
                  disabled 
                  title="Taom tugagan, buyurtma qilib bo'lmaydi"
                  id="btn-add-${prod.id}"
                >
                  Tugadi
                </button>
              ` : cartQty > 0 ? `
                <div class="quantity-stepper" id="stepper-${prod.id}">
                  <button class="stepper-btn btn-cart-minus" data-id="${prod.id}" title="Kamaytirish">−</button>
                  <span class="stepper-qty">${cartQty}</span>
                  <button class="stepper-btn btn-cart-plus" data-id="${prod.id}" title="Ko'paytirish">+</button>
                </div>
              ` : `
                <button 
                  class="btn-add-food btn-cart-add-direct" 
                  data-id="${prod.id}"
                  id="btn-add-${prod.id}"
                >
                  <span>+</span> Savatga
                </button>
              `}
            </div>
          </div>
        </div>
      </div>
    `;
  }).join('');

  // Wire product card actions
  feed.querySelectorAll('.btn-cart-add-direct').forEach(btn => {
    btn.onclick = () => {
      const prodId = btn.getAttribute('data-id');
      store.addToCart(prodId, 1);
    };
  });

  feed.querySelectorAll('.btn-cart-plus').forEach(btn => {
    btn.onclick = () => {
      const prodId = btn.getAttribute('data-id');
      store.addToCart(prodId, 1);
    };
  });

  feed.querySelectorAll('.btn-cart-minus').forEach(btn => {
    btn.onclick = () => {
      const prodId = btn.getAttribute('data-id');
      store.decrementCart(prodId);
    };
  });
}

// Render bottom floating sticky cart bar
export function renderStickyCartBar() {
  const bar = document.getElementById('client-sticky-cart');
  if (!bar) return;

  const summary = store.getCartSummary();

  if (summary.count > 0) {
    bar.classList.add('visible');
    const countBadge = document.getElementById('sticky-cart-count-badge');
    const countText = document.getElementById('sticky-cart-count-text');
    const totalPrice = document.getElementById('sticky-cart-total');

    if (countBadge) countBadge.textContent = summary.count;
    if (countText) countText.textContent = `${summary.count} ta taom tanlandi`;
    if (totalPrice) totalPrice.textContent = formatCurrency(summary.total);
  } else {
    bar.classList.remove('visible');
  }
}

// Render cart drawer modal
export function renderCartDrawer() {
  const listContainer = document.getElementById('cart-drawer-items-list');
  const summaryBlock = document.getElementById('cart-drawer-summary-block');
  const tableGuestBanner = document.getElementById('cart-table-guest-info');
  if (!listContainer || !summaryBlock) return;

  const summary = store.getCartSummary();

  if (tableGuestBanner) {
    tableGuestBanner.innerHTML = `
      <div style="display: flex; align-items: center; justify-content: space-between; background: var(--teal-50); border: 1px solid var(--teal-100); padding: 8px 12px; border-radius: var(--radius-md); margin-bottom: 10px;">
        <span style="font-weight: 700; color: var(--teal-900); font-size: 0.82rem;">
          📍           ${escapeHTML(store.selectedTable)} • 👥 ${escapeHTML(store.guestCount)} kishi
        </span>
        <button type="button" id="btn-change-table-cart" style="background: transparent; border: none; color: var(--gold-700); font-weight: 700; font-size: 0.75rem; cursor: pointer; text-decoration: underline;">
          O'zgartirish
        </button>
      </div>
    `;
    const changeBtn = document.getElementById('btn-change-table-cart');
    if (changeBtn) {
      changeBtn.onclick = () => {
        closeCartDrawer();
        openTableAndGuestsModal(true);
      };
    }
  }

  if (summary.items.length === 0) {
    listContainer.innerHTML = `
      <div style="text-align: center; padding: 30px 10px; color: var(--text-tertiary);">
        <div style="font-size: 2rem; margin-bottom: 6px;">🛒</div>
        <p style="font-size: 0.85rem; font-weight: 600;">Savatingiz hozircha bo'sh</p>
        <p style="font-size: 0.75rem; margin-top: 2px;">Menyudan lazzatli taomlarni tanlang</p>
      </div>
    `;
    summaryBlock.innerHTML = '';
    const submitBtn = document.getElementById('btn-confirm-order');
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  const submitBtn = document.getElementById('btn-confirm-order');
  if (submitBtn) submitBtn.disabled = false;

  listContainer.innerHTML = summary.items.map(item => `
    <div class="cart-drawer-item-row">
      <div class="cart-item-details">
        <span class="cart-item-title">${escapeHTML(item.product.name)}</span>
        <span class="cart-item-unit-price">${formatCurrency(item.product.price)} x ${item.quantity}</span>
      </div>

      <div style="display: flex; align-items: center; gap: 8px;">
        <span style="font-weight: 800; font-family: var(--font-display); font-size: 0.9rem; color: var(--teal-900);">
          ${formatCurrency(item.totalPrice)}
        </span>
        <div class="quantity-stepper">
          <button class="stepper-btn drawer-minus" data-id="${escapeHTML(item.product.id)}">−</button>
          <span class="stepper-qty">${item.quantity}</span>
          <button class="stepper-btn drawer-plus" data-id="${escapeHTML(item.product.id)}">+</button>
        </div>
      </div>
    </div>
  `).join('');

  summaryBlock.innerHTML = `
    <div class="summary-calc-row">
      <span>Taomlar jami:</span>
      <span>${formatCurrency(summary.subtotal)}</span>
    </div>
    <div class="summary-calc-row">
      <span>Choyxona xizmat haqi (10%):</span>
      <span>${formatCurrency(summary.serviceFee)}</span>
    </div>
    <div class="summary-calc-row total-row">
      <span>Umumiy to'lov:</span>
      <span style="color: var(--teal-950);">${formatCurrency(summary.total)}</span>
    </div>
  `;

  // Stepper handlers inside drawer
  listContainer.querySelectorAll('.drawer-plus').forEach(b => {
    b.onclick = () => store.addToCart(b.getAttribute('data-id'), 1);
  });
  listContainer.querySelectorAll('.drawer-minus').forEach(b => {
    b.onclick = () => store.decrementCart(b.getAttribute('data-id'));
  });
}

export function openCartDrawer() {
  const overlay = document.getElementById('cart-drawer-overlay');
  if (overlay) {
    renderCartDrawer();
    overlay.classList.add('active');
  }
}

export function closeCartDrawer() {
  const overlay = document.getElementById('cart-drawer-overlay');
  if (overlay) {
    overlay.classList.remove('active');
  }
}

// ============================================================================
// INITIAL TABLE & GUEST SELECTION MODAL (9 TABLES & GUEST COUNT)
// ============================================================================

export function openTableAndGuestsModal(canClose = true) {
  const modal = document.getElementById('table-guest-modal');
  const grid = document.getElementById('tables-selection-grid');
  const closeBtn = document.getElementById('btn-close-table-guest-modal');
  const guestDisplay = document.getElementById('selected-guest-count-display');
  if (!modal || !grid) return;

  tempSelectedTable = store.selectedTable || 'Stol 1';
  tempGuestCount = store.guestCount || 2;

  // If initial QR open, user cannot close until table is selected
  if (closeBtn) {
    closeBtn.style.display = canClose ? 'flex' : 'none';
  }

  // Render exactly 9 tables (Table 1 to Table 9)
  grid.innerHTML = AVAILABLE_TABLES.map(tbl => {
    const isSelected = tbl === tempSelectedTable;
    return `
      <button 
        type="button"
        class="table-choice-btn ${isSelected ? 'selected' : ''}" 
        data-table="${tbl}"
      >
        <span>${tbl}</span>
      </button>
    `;
  }).join('');

  grid.querySelectorAll('.table-choice-btn').forEach(btn => {
    btn.onclick = () => {
      grid.querySelectorAll('.table-choice-btn').forEach(b => b.classList.remove('selected'));
      btn.classList.add('selected');
      tempSelectedTable = btn.getAttribute('data-table');
    };
  });

  // Guest count display
  if (guestDisplay) {
    guestDisplay.textContent = `${tempGuestCount} kishi`;
  }

  // Update preset chips active state
  updateGuestPresetChips(tempGuestCount);

  modal.classList.add('active');
}

export function closeTableAndGuestsModal() {
  const modal = document.getElementById('table-guest-modal');
  if (modal) {
    modal.classList.remove('active');
  }
}

function updateGuestPresetChips(count) {
  document.querySelectorAll('.guest-preset-chip').forEach(chip => {
    const val = parseInt(chip.getAttribute('data-guests'));
    if (val === count) {
      chip.classList.add('active');
    } else {
      chip.classList.remove('active');
    }
  });
}

export function showOrderSuccessModal(order) {
  const modal = document.getElementById('order-status-modal');
  const details = document.getElementById('order-status-details');
  if (!modal || !details) return;

  details.innerHTML = `
    <div style="text-align: center; margin-bottom: 16px;">
      <div style="font-size: 3rem; margin-bottom: 8px;">🎉</div>
      <h3 style="font-family: var(--font-display); font-size: 1.3rem; color: var(--teal-950); font-weight: 800;">
        Buyurtma Qabul Qilindi!
      </h3>
      <p style="font-size: 0.85rem; color: var(--text-secondary); margin-top: 4px;">
        Chek raqami: <strong style="font-family: var(--font-mono); color: var(--teal-900);">${escapeHTML(order.orderNumber || order.id)}</strong> • 
        <strong>${escapeHTML(order.table)} (${escapeHTML(order.guestCount)} kishi)</strong>
      </p>
    </div>

    <div role="status" aria-live="polite" style="text-align: center; background: var(--teal-50); padding: 14px; border-radius: var(--radius-md);">
      <span style="font-size: 0.82rem; color: var(--text-secondary);">Buyurtma holati</span>
      <strong id="client-order-live-status" style="display: block; margin-top: 4px; color: var(--teal-900);">
        ${escapeHTML(formatOrderStatus(order.status))}
      </strong>
      <span style="font-size: 0.72rem; color: var(--text-tertiary);">Holat avtomatik yangilanadi</span>
    </div>

    <!-- Summary of Ordered Items -->
    <div style="background: var(--surface-subtle); border-radius: var(--radius-md); padding: 12px; margin-top: 14px; font-size: 0.82rem;">
      <div style="font-weight: 700; color: var(--teal-950); margin-bottom: 6px;">Taomlar ro'yxati:</div>
      ${order.items.map(i => `
        <div style="display: flex; justify-content: space-between; margin-bottom: 4px;">
          <span>${escapeHTML(i.quantity)}x ${escapeHTML(i.name)}</span>
          <span style="font-weight: 600;">${formatCurrency(i.price * i.quantity)}</span>
        </div>
      `).join('')}
      <div style="display: flex; justify-content: space-between; border-top: 1px dashed var(--surface-border); padding-top: 6px; margin-top: 6px; font-weight: 800; color: var(--teal-900);">
        <span>Jami to'lov (xizmat haqi bilan):</span>
        <span>${formatCurrency(order.total)}</span>
      </div>
    </div>
  `;

  modal.classList.add('active');
  startOrderStatusPolling(order);
}

function formatOrderStatus(status) {
  const labels = {
    yangi: 'Yangi — buyurtma qabul qilindi',
    tayyorlanmoqda: 'Oshxonada tayyorlanmoqda',
    yetkazildi: 'Stolga yetkazildi',
    tolandi: 'To‘lov kassir tomonidan tasdiqlandi'
  };
  return labels[status] || 'Holat noma’lum';
}

function loadTrackedOrder() {
  try {
    const saved = JSON.parse(localStorage.getItem(orderTrackingStorageKey) || 'null');
    if (
      saved &&
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(saved.id) &&
      typeof saved.orderNumber === 'string' &&
      validOrderStatuses.has(saved.status)
    ) {
      return saved;
    }
    if (saved) localStorage.removeItem(orderTrackingStorageKey);
  } catch (error) {
    console.warn('Buyurtma holatini tiklab bo‘lmadi:', error);
  }
  return null;
}

function saveTrackedOrder() {
  try {
    if (trackedOrder) localStorage.setItem(orderTrackingStorageKey, JSON.stringify(trackedOrder));
    else localStorage.removeItem(orderTrackingStorageKey);
  } catch (error) {
    console.warn('Buyurtma holatini saqlab bo‘lmadi:', error);
  }
}

function renderClientOrderTracker() {
  const tracker = document.getElementById('client-order-tracker');
  if (!tracker) return;

  if (!trackedOrder || trackedOrder.status === 'tolandi') {
    tracker.hidden = true;
    return;
  }

  const orderNumber = document.getElementById('client-order-tracker-number');
  const status = document.getElementById('client-order-tracker-status');
  if (orderNumber) orderNumber.textContent = trackedOrder.orderNumber;
  if (status) status.textContent = formatOrderStatus(trackedOrder.status);
  tracker.hidden = false;
}

function clearTrackedOrder() {
  trackedOrder = null;
  saveTrackedOrder();
  renderClientOrderTracker();
  stopOrderStatusPolling();
}

function startOrderStatusPolling(order = trackedOrder) {
  if (order && trackedOrder?.id !== order.id) stopOrderStatusPolling();
  if (order) {
    trackedOrder = {
      id: order.id,
      orderNumber: String(order.orderNumber || order.id),
      status: order.status
    };
    saveTrackedOrder();
    renderClientOrderTracker();
  }
  if (!trackedOrder || trackedOrder.status === 'tolandi' || orderStatusPoller !== null) return;

  let requestPending = false;
  const updateStatus = async () => {
    if (document.visibilityState === 'hidden' || requestPending || !trackedOrder) return;
    const orderId = trackedOrder.id;
    requestPending = true;
    try {
      const current = await store.request(`/orders/${encodeURIComponent(orderId)}/status`);
      if (trackedOrder?.id !== orderId) return;
      trackedOrder = { ...trackedOrder, status: current.status, orderNumber: current.orderNumber };
      saveTrackedOrder();
      renderClientOrderTracker();
      const status = document.getElementById('client-order-live-status');
      if (status) status.textContent = formatOrderStatus(current.status);
      lastOrderStatusErrorAt = 0;
      if (current.status === 'tolandi') clearTrackedOrder();
    } catch (error) {
      if (trackedOrder?.id !== orderId) return;
      if (error.status === 404) {
        clearTrackedOrder();
        store.notify('operation-error', error.message);
      } else if (Date.now() - lastOrderStatusErrorAt > 30000) {
        lastOrderStatusErrorAt = Date.now();
        store.notify('operation-error', error.message);
      }
    } finally {
      requestPending = false;
    }
  };
  updateStatus();
  orderStatusPoller = window.setInterval(updateStatus, 5000);
}

function stopOrderStatusPolling() {
  if (orderStatusPoller !== null) {
    window.clearInterval(orderStatusPoller);
    orderStatusPoller = null;
  }
}

function bindClientEvents() {
  // Table info pill click
  const tableBtn = document.getElementById('client-table-info-btn');
  if (tableBtn) {
    tableBtn.onclick = () => openTableAndGuestsModal(true);
  }

  // Modal Table selection confirm button
  const confirmTableBtn = document.getElementById('btn-confirm-table-guests');
  if (confirmTableBtn) {
    confirmTableBtn.onclick = () => {
      store.setTableAndGuests(tempSelectedTable, tempGuestCount);
      updateTableInfoPill();
      closeTableAndGuestsModal();
    };
  }

  // Close Table & Guests modal button
  const closeTableModalBtn = document.getElementById('btn-close-table-guest-modal');
  if (closeTableModalBtn) {
    closeTableModalBtn.onclick = () => closeTableAndGuestsModal();
  }

  // Guest count increment & decrement
  const guestPlusBtn = document.getElementById('btn-guest-plus');
  const guestMinusBtn = document.getElementById('btn-guest-minus');
  const guestDisplay = document.getElementById('selected-guest-count-display');

  if (guestPlusBtn) {
    guestPlusBtn.onclick = () => {
      tempGuestCount = Math.min(20, tempGuestCount + 1);
      if (guestDisplay) guestDisplay.textContent = `${tempGuestCount} kishi`;
      updateGuestPresetChips(tempGuestCount);
    };
  }

  if (guestMinusBtn) {
    guestMinusBtn.onclick = () => {
      tempGuestCount = Math.max(1, tempGuestCount - 1);
      if (guestDisplay) guestDisplay.textContent = `${tempGuestCount} kishi`;
      updateGuestPresetChips(tempGuestCount);
    };
  }

  // Preset chips click
  document.querySelectorAll('.guest-preset-chip').forEach(chip => {
    chip.onclick = () => {
      tempGuestCount = parseInt(chip.getAttribute('data-guests')) || 2;
      if (guestDisplay) guestDisplay.textContent = `${tempGuestCount} kishi`;
      updateGuestPresetChips(tempGuestCount);
    };
  });

  // Search input
  const searchInput = document.getElementById('client-search-input');
  if (searchInput) {
    searchInput.oninput = (e) => {
      store.setSearch(e.target.value);
    };
  }

  // Open drawer from sticky cart
  const openDrawerBtn = document.getElementById('btn-open-cart-drawer');
  const stickyCartLeft = document.getElementById('sticky-cart-left-click');
  if (openDrawerBtn) openDrawerBtn.onclick = openCartDrawer;
  if (stickyCartLeft) stickyCartLeft.onclick = openCartDrawer;

  // Close drawer
  const closeDrawerBtn = document.getElementById('btn-close-cart-drawer');
  const drawerOverlay = document.getElementById('cart-drawer-overlay');
  if (closeDrawerBtn) closeDrawerBtn.onclick = closeCartDrawer;
  if (drawerOverlay) {
    drawerOverlay.onclick = (e) => {
      if (e.target === drawerOverlay) closeCartDrawer();
    };
  }

  // Fast order submit from sticky bar
  const fastOrderBtn = document.getElementById('btn-sticky-fast-order');
  if (fastOrderBtn) {
    fastOrderBtn.onclick = async () => {
      try {
        const order = await store.placeOrder("Mijoz tezkor buyurtmasi", "Karta / Payme");
        if (order) showOrderSuccessModal(order);
      } catch (error) {
        store.notify('operation-error', error.message);
      }
    };
  }

  // Confirm order inside drawer
  const confirmOrderBtn = document.getElementById('btn-confirm-order');
  if (confirmOrderBtn) {
    confirmOrderBtn.onclick = async () => {
      const notesInput = document.getElementById('cart-customer-notes');
      const paymentSelect = document.getElementById('cart-payment-method');
      const notes = notesInput ? notesInput.value : '';
      const paymentMethod = paymentSelect ? paymentSelect.value : 'Karta / Naqd';

      confirmOrderBtn.disabled = true;
      try {
        const order = await store.placeOrder(notes, paymentMethod);
        if (order) {
          closeCartDrawer();
          showOrderSuccessModal(order);
          if (notesInput) notesInput.value = '';
        }
      } catch (error) {
        store.notify('operation-error', error.message);
      } finally {
        confirmOrderBtn.disabled = false;
      }
    };
  }

  // Call waiter button
  const callWaiterBtn = document.getElementById('btn-call-waiter');
  if (callWaiterBtn) {
    callWaiterBtn.onclick = async () => {
      callWaiterBtn.disabled = true;
      try {
        await store.callWaiter();
      } catch (error) {
        store.notify('operation-error', error.message);
      } finally {
        callWaiterBtn.disabled = false;
      }
    };
  }
}
