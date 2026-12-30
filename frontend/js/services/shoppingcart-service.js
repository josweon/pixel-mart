let cartService;

class ShoppingCartService {

    cart = {
        items: [],
        total: 0
    };
    hasShippingAddress = null;

    getItemCount() {
        return this.cart.items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
    }

    getLineTotal(item) {
        const unitPrice = Number((item.product && item.product.price) || 0);
        return Number(item.lineTotal != null ? item.lineTotal : unitPrice * Number(item.quantity || 1));
    }

    buildQtyControl(productId, initialQty) {
        const qtyWrap = document.createElement('div');
        qtyWrap.className = 'pm-qty-control';

        const qtyVal = document.createElement('span');
        qtyVal.className = 'pm-qty-val';
        qtyVal.innerText = initialQty;

        const minusBtn = document.createElement('button');
        minusBtn.type = 'button';
        minusBtn.className = 'pm-qty-btn pm-qty-minus';
        minusBtn.innerText = '-';
        minusBtn.setAttribute('aria-label', 'Decrease quantity');
        minusBtn.disabled = Number(initialQty) <= 1;
        minusBtn.addEventListener('click', () => {
            this.updateQuantity(productId, Number(qtyVal.innerText || 1) - 1);
        });

        const plusBtn = document.createElement('button');
        plusBtn.type = 'button';
        plusBtn.className = 'pm-qty-btn pm-qty-plus';
        plusBtn.innerText = '+';
        plusBtn.setAttribute('aria-label', 'Increase quantity');
        plusBtn.addEventListener('click', () => {
            this.updateQuantity(productId, Number(qtyVal.innerText || 1) + 1);
        });

        qtyWrap.appendChild(minusBtn);
        qtyWrap.appendChild(qtyVal);
        qtyWrap.appendChild(plusBtn);
        return qtyWrap;
    }

    addToCart(productId, triggerBtn) {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            PMUtils.toast('Sign in to add items to your cart.');
            return;
        }

        axios.post(`${config.baseUrl}/cart/products/${productId}`, null, { headers: userService.getHeaders() })
            .then(response => {
                this.setCart(response.data);
                this.updateCartDisplay();
                if (typeof triggerAddToCartFx === 'function') {
                    triggerAddToCartFx(triggerBtn);
                }
                const addedItem = response.data && response.data.items ? response.data.items[String(productId)] : null;
                const cachedProduct = productService && productService.productsById ? productService.productsById[productId] : null;
                const gameName = (addedItem && addedItem.product && addedItem.product.name)
                    || (cachedProduct && cachedProduct.name)
                    || 'item';
                PMUtils.toast(`Added ${gameName} to your cart!`);
            })
            .catch(() => {
                PMUtils.toast('Add to cart failed.', true);
            });
    }

    updateQuantity(productId, newQuantity) {
        const qty = Number(newQuantity);
        if (qty < 1) return;

        axios.put(`${config.baseUrl}/cart/products/${productId}`, { quantity: qty }, { headers: userService.getHeaders() })
            .then(response => {
                this.setCart(response.data);
                this.updateCartDisplay();
                this.updateCartValuesInPlace();
            })
            .catch(() => {
                PMUtils.toast('Updating quantity failed.', true);
            });
    }

    updateCartValuesInPlace() {
        const itemCount = this.getItemCount();
        const { subtotal, shipping, total, freeShipRemaining } = PMUtils.calcOrderTotals(this.cart.total);

        this.cart.items.forEach(item => {
            const product = item.product;
            const rows = document.querySelectorAll(`[data-product-id="${product.productId}"].pm-cart-row, [data-product-id="${product.productId}"].pm-drawer-item`);
            rows.forEach(row => {
                const qtyVal = row.querySelector('.pm-qty-val');
                const minusBtn = row.querySelector('.pm-qty-minus');
                const lineSticker = row.querySelector('.pm-line-total');

                if (qtyVal) qtyVal.innerText = item.quantity;
                if (minusBtn) minusBtn.disabled = Number(item.quantity) <= 1;
                if (lineSticker) lineSticker.innerText = PMUtils.formatMoney(this.getLineTotal(item));
            });
        });

        const shipHtml = PMUtils.shippingBadgeHtml(shipping);
        const setText = (id, text) => { const el = document.getElementById(id); if (el) el.innerText = text; };
        const setHtml = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };

        setText('drawer-cart-count', itemCount);
        setText('drawer-subtotal', PMUtils.formatMoney(subtotal));
        setHtml('drawer-shipping', shipHtml);
        setText('drawer-total', PMUtils.formatMoney(total));

        setText('cart-summary-items-label', `Items (${itemCount})`);
        setText('cart-summary-subtotal', PMUtils.formatMoney(subtotal));
        setHtml('cart-summary-shipping', shipHtml);
        setText('cart-summary-total', PMUtils.formatMoney(total));

        const freeShipEl = document.getElementById('cart-summary-free-ship');
        if (freeShipEl) {
            if (shipping > 0) {
                freeShipEl.classList.remove('hidden');
                freeShipEl.innerHTML = `Add <strong>${PMUtils.formatMoney(freeShipRemaining)}</strong> more to unlock <strong>FREE shipping</strong>!`;
            } else {
                freeShipEl.classList.add('hidden');
            }
        }
    }

    setCart(data) {
        this.cart = { items: [], total: 0 };
        if (!data) return;
        this.cart.total = Number(data.total || 0);
        if (data.items) {
            Object.values(data.items).forEach(value => this.cart.items.push(value));
        }
    }

    loadCart(callback) {
        if (!userService || !userService.isLoggedIn()) {
            this.cart = { items: [], total: 0 };
            this.updateCartDisplay();
            if (callback) callback();
            return;
        }

        axios.get(`${config.baseUrl}/cart`, { headers: userService.getHeaders() })
            .then(response => {
                this.setCart(response.data);
                this.updateCartDisplay();
                if (callback) callback();
            })
            .catch(error => {
                const status = error && error.response ? error.response.status : 0;
                console.error('Load cart failed:', status, error);
                if (status === 401 || status === 403) {
                    if (userService && typeof userService.clearSession === 'function') {
                        userService.clearSession();
                    }
                    return;
                }
                const detail = status
                    ? `Load cart failed (HTTP ${status}). Try logging out and back in.`
                    : 'Load cart failed (network/CORS error). Check that the API is running.';
                PMUtils.toast(detail, true);
            });
    }

    closeCartDrawer() {
        const host = document.getElementById('cart-drawer-host');
        if (!host) return;
        const backdrop = host.querySelector('.pm-drawer-backdrop');
        if (!backdrop) {
            host.innerHTML = '';
            return;
        }
        if (backdrop.classList.contains('is-closing')) return;
        backdrop.classList.add('is-closing');
        setTimeout(() => {
            if (backdrop.parentNode === host) host.innerHTML = '';
        }, 210);
    }

    openCartDrawer() {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            return;
        }

        const host = document.getElementById('cart-drawer-host');
        if (!host) {
            this.loadCartPage();
            return;
        }
        host.innerHTML = '';

        const itemCount = this.getItemCount();
        const { subtotal, shipping, total } = PMUtils.calcOrderTotals(this.cart.total);

        const backdrop = document.createElement('div');
        backdrop.className = 'pm-drawer-backdrop';
        backdrop.addEventListener('click', (e) => {
            if (e.target === backdrop) this.closeCartDrawer();
        });

        const panel = document.createElement('aside');
        panel.className = 'pm-drawer-panel';
        panel.setAttribute('role', 'dialog');
        panel.setAttribute('aria-label', 'Shopping Cart');

        const header = document.createElement('div');
        header.className = 'pm-drawer-header';
        header.innerHTML = `
            <h5>YOUR CART (<span id="drawer-cart-count">${itemCount}</span>)</h5>
            <button type="button" class="pm-modal-close" onclick="closeCartDrawer()" aria-label="Close cart">×</button>
        `;
        panel.appendChild(header);

        const body = document.createElement('div');
        body.className = 'pm-drawer-body';

        if (this.cart.items.length === 0) {
            body.innerHTML = `
                <div class="pm-empty-state" style="padding:32px 16px;">
                    <h3>CART IS EMPTY</h3>
                    <p>Add games or gear from the shelf to get started.</p>
                    <button type="button" class="pm-btn pm-btn-yellow" onclick="closeCartDrawer()">KEEP SHOPPING</button>
                </div>
            `;
        } else {
            this.cart.items.forEach(item => {
                const p = item.product;
                const row = document.createElement('div');
                row.className = 'pm-drawer-item';
                row.dataset.productId = p.productId;

                const img = document.createElement('img');
                img.className = 'pm-drawer-thumb';
                img.src = PMUtils.productImgSrc(p.imageUrl);
                img.alt = p.name;
                img.onerror = () => { img.onerror = null; img.src = PMUtils.NO_IMAGE; };

                const info = document.createElement('div');
                info.className = 'pm-drawer-item-info';
                info.innerHTML = `
                    <h6>${PMUtils.escapeHtml(p.name)}</h6>
                    <span class="pm-drawer-item-meta">${PMUtils.formatMoney(p.price)} each</span>
                `;

                const right = document.createElement('div');
                right.style.display = 'flex';
                right.style.flexDirection = 'column';
                right.style.alignItems = 'flex-end';
                right.style.gap = '6px';

                const priceBadge = document.createElement('span');
                priceBadge.className = 'pm-price-sticker pm-line-total';
                priceBadge.style.fontSize = '14px';
                priceBadge.style.padding = '3px 8px';
                priceBadge.innerText = PMUtils.formatMoney(this.getLineTotal(item));

                right.appendChild(priceBadge);
                right.appendChild(this.buildQtyControl(p.productId, item.quantity));

                row.appendChild(img);
                row.appendChild(info);
                row.appendChild(right);
                body.appendChild(row);
            });
        }

        panel.appendChild(body);

        if (this.cart.items.length > 0) {
            const footer = document.createElement('div');
            footer.className = 'pm-drawer-footer';
            footer.innerHTML = `
                <div class="pm-summary-line">
                    <span>Subtotal</span>
                    <strong id="drawer-subtotal">${PMUtils.formatMoney(subtotal)}</strong>
                </div>
                <div class="pm-summary-line">
                    <span>Shipping</span>
                    <span id="drawer-shipping">${PMUtils.shippingBadgeHtml(shipping)}</span>
                </div>
                <div class="pm-summary-total" style="font-size:19px; padding-top:8px;">
                    <span>EST. TOTAL</span>
                    <span id="drawer-total" class="pm-price-sticker" style="font-size:18px;">${PMUtils.formatMoney(total)}</span>
                </div>
                <div style="display:flex; gap:10px;">
                    <button type="button" class="pm-btn pm-btn-danger pm-btn-sm" onclick="clearCart()">CLEAR</button>
                    <button type="button" class="pm-btn pm-btn-cobalt" style="flex:1;" onclick="goToCheckoutPage()">CHECKOUT →</button>
                </div>
            `;
            panel.appendChild(footer);
        }

        backdrop.appendChild(panel);
        host.appendChild(backdrop);
    }

    loadCartPage() {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            return;
        }

        const main = document.getElementById('main');
        main.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'pm-page-header';
        header.innerHTML = `
            <div>
                <h1>CHECKOUT</h1>
                <p style="margin:6px 0 0 0; color: var(--pm-muted);">Review your picks and press checkout when ready.</p>
            </div>
            <div style="display:flex; gap:10px;">
                <button type="button" class="pm-btn pm-btn-white" onclick="loadHome()">← KEEP SHOPPING</button>
                ${this.cart.items.length > 0 ? '<button type="button" class="pm-btn pm-btn-danger" onclick="clearCart()">CLEAR CART</button>' : ''}
            </div>
        `;
        main.appendChild(header);

        if (this.cart.items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'pm-empty-state';
            empty.innerHTML = `
                <h3>YOUR CART IS EMPTY</h3>
                <p>Explore Console Games, PC Games, and Pro Accessories to fill your basket.</p>
                <button type="button" class="pm-btn pm-btn-yellow pm-btn-lg" onclick="loadHome()">BROWSE CATALOG →</button>
            `;
            main.appendChild(empty);
            return;
        }

        const layout = document.createElement('div');
        layout.className = 'pm-cart-layout';

        const list = document.createElement('div');
        list.className = 'pm-cart-list';
        this.cart.items.forEach(item => this.buildItem(item, list));

        const itemCount = this.getItemCount();
        const { subtotal, shipping, total, freeShipRemaining } = PMUtils.calcOrderTotals(this.cart.total);

        const summary = document.createElement('aside');
        summary.className = 'pm-summary-card';
        summary.innerHTML = `
            <h3>ORDER SUMMARY</h3>
            <div class="pm-summary-line">
                <span id="cart-summary-items-label">Items (${itemCount})</span>
                <strong id="cart-summary-subtotal">${PMUtils.formatMoney(subtotal)}</strong>
            </div>
            <div class="pm-summary-line">
                <span>Shipping</span>
                <span id="cart-summary-shipping">${PMUtils.shippingBadgeHtml(shipping)}</span>
            </div>
            <div id="cart-summary-free-ship" class="pm-shipping-notice ${shipping > 0 ? '' : 'hidden'}">
                Add <strong>${PMUtils.formatMoney(freeShipRemaining)}</strong> more to unlock <strong>FREE shipping</strong>!
            </div>
            <div class="pm-summary-total">
                <span>TOTAL</span>
                <span id="cart-summary-total" class="pm-price-sticker" style="font-size:20px;">${PMUtils.formatMoney(total)}</span>
            </div>
            <div id="cart-shipping-check" class="pm-shipping-notice">Checking shipping address...</div>
            <button type="button" id="place-order-btn" class="pm-btn pm-btn-cobalt pm-btn-lg" style="width:100%;" onclick="orderService.placeOrder()">
                CHECKOUT →
            </button>
        `;

        layout.appendChild(list);
        layout.appendChild(summary);
        main.appendChild(layout);

        this.loadCartShippingPreview();
    }

    loadCartShippingPreview() {
        const box = document.getElementById('cart-shipping-check');
        if (!box) return;

        axios.get(`${config.baseUrl}/profile`, { headers: userService.getHeaders() })
            .then(res => {
                const p = res.data || {};
                const hasAddress = Boolean(p.address && p.city && p.state && p.zip);
                this.hasShippingAddress = hasAddress;
                if (hasAddress) {
                    box.className = 'pm-shipping-notice';
                    box.innerHTML = `
                        <strong>Ship to:</strong> ${PMUtils.escapeHtml(p.address)}, ${PMUtils.escapeHtml(p.city)}, ${PMUtils.escapeHtml(p.state)} ${PMUtils.escapeHtml(p.zip)}
                        · <a href="#" onclick="editProfile(); return false;" style="color:var(--pm-cobalt); font-weight:700;">Edit</a>
                    `;
                } else {
                    box.className = 'pm-shipping-notice is-warning';
                    box.innerHTML = `
                        <strong>Shipping address required:</strong> Complete your profile before placing an order.
                        <div style="margin-top:8px;">
                            <button type="button" class="pm-btn pm-btn-yellow pm-btn-sm" onclick="editProfile()">COMPLETE PROFILE →</button>
                        </div>
                    `;
                }
            })
            .catch(() => {
                box.innerHTML = `Ships to your saved <a href="#" onclick="editProfile(); return false;" style="color:var(--pm-cobalt); font-weight:700;">Profile address</a>.`;
            });
    }

    buildItem(item, parent) {
        const product = item.product;
        const row = document.createElement('div');
        row.className = 'pm-cart-row';
        row.dataset.productId = product.productId;

        const img = document.createElement('img');
        img.className = 'pm-cart-thumb';
        img.src = PMUtils.productImgSrc(product.imageUrl);
        img.alt = product.name;
        img.onerror = () => { img.onerror = null; img.src = PMUtils.NO_IMAGE; };
        img.addEventListener('click', () => showProductDetailModal(product));

        const details = document.createElement('div');
        details.className = 'pm-cart-details';
        details.innerHTML = `
            <h4>${PMUtils.escapeHtml(product.name)}</h4>
            <p>${PMUtils.escapeHtml(product.description || '')}</p>
            <div style="font-size:13px; font-weight:600; color: var(--pm-cobalt);">${PMUtils.formatMoney(product.price)} each</div>
        `;

        const linePrice = document.createElement('div');
        linePrice.className = 'pm-cart-line-price';
        linePrice.innerHTML = `<span class="pm-price-sticker pm-line-total">${PMUtils.formatMoney(this.getLineTotal(item))}</span>`;

        row.appendChild(img);
        row.appendChild(details);
        row.appendChild(this.buildQtyControl(product.productId, item.quantity));
        row.appendChild(linePrice);
        parent.appendChild(row);
    }

    clearCart() {
        axios.delete(`${config.baseUrl}/cart`, { headers: userService.getHeaders() })
            .then(response => {
                this.setCart(response.data);
                this.updateCartDisplay();
                if (document.querySelector('#cart-drawer-host .pm-drawer-panel')) {
                    this.openCartDrawer();
                }
                if (document.getElementById('cart-shipping-check')) {
                    this.loadCartPage();
                }
                PMUtils.toast('Cart cleared.');
            })
            .catch(() => {
                PMUtils.toast('Empty cart failed.', true);
            });
    }

    updateCartDisplay() {
        const cartControl = document.getElementById('cart-items');
        if (cartControl) {
            cartControl.innerText = this.getItemCount();
        }
    }
}

document.addEventListener('DOMContentLoaded', () => {
    cartService = new ShoppingCartService();
    if (userService && userService.isLoggedIn()) {
        cartService.loadCart();
    }
});
