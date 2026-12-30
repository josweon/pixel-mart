let orderService;

class OrderService {
    receiptStorageKey = 'pixelmart_order_receipts';

    getSavedReceipts() {
        try {
            const raw = localStorage.getItem(this.receiptStorageKey);
            const parsed = raw ? JSON.parse(raw) : {};
            return parsed && typeof parsed === 'object' ? parsed : {};
        } catch (e) {
            return {};
        }
    }

    saveReceipt(orderId, receipt) {
        if (!orderId) return;
        const all = this.getSavedReceipts();
        all[String(orderId)] = receipt;
        try {
            localStorage.setItem(this.receiptStorageKey, JSON.stringify(all));
        } catch (e) {
            // Ignore storage quota errors
        }
    }

    handleMissingAddress(message) {
        if (typeof playMgsAlertSfx === 'function') playMgsAlertSfx();
        PMUtils.toast(`! ${message}`, true);
        editProfile();
        PMUtils.scrollToTop(true);
    }

    loadOrders() {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            return;
        }

        axios.get(`${config.baseUrl}/orders`, { headers: userService.getHeaders() })
            .then(response => this.renderOrdersPage(response.data || []))
            .catch(() => PMUtils.toast('Loading order history failed.', true));
    }

    placeOrder() {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            return;
        }

        if (!cartService || cartService.cart.items.length === 0) {
            PMUtils.toast('Your cart is empty.', true);
            return;
        }

        if (cartService.hasShippingAddress === false) {
            this.handleMissingAddress('Complete your shipping address before checkout.');
            return;
        }

        const snapshotItems = cartService.cart.items.map(item => {
            const p = item.product || {};
            const qty = Number(item.quantity || 1);
            const unitPrice = Number(p.price || 0);
            return {
                productId: p.productId,
                name: p.name || 'Item',
                imageUrl: p.imageUrl || 'no-image.svg',
                quantity: qty,
                unitPrice,
                lineTotal: cartService.getLineTotal(item)
            };
        });
        const totals = PMUtils.calcOrderTotals(cartService.cart.total);

        axios.post(`${config.baseUrl}/orders`, null, { headers: userService.getHeaders() })
            .then(response => {
                const order = response.data || {};
                const shipping = Number(order.shippingAmount != null ? order.shippingAmount : totals.shipping);
                const receiptData = {
                    items: snapshotItems,
                    subtotal: totals.subtotal,
                    shipping,
                    total: totals.subtotal + shipping
                };
                this.saveReceipt(order.orderId, receiptData);

                cartService.cart = { items: [], total: 0 };
                cartService.updateCartDisplay();
                if (document.getElementById('cart-shipping-check')) {
                    cartService.loadCartPage();
                }

                this.showOrderReceiptModal(order, receiptData);
            })
            .catch(error => {
                const status = error && error.response ? error.response.status : 0;
                const msg = (error.response && error.response.data && error.response.data.message)
                    ? error.response.data.message
                    : 'Complete your shipping address before checkout.';

                if (status === 400 && /address|profile|shipping/i.test(msg)) {
                    this.handleMissingAddress(msg);
                    return;
                }
                PMUtils.toast(msg, true);
            });
    }

    showOrderReceiptModal(order, receipt) {
        if (typeof playChestOpenSfx === 'function') playChestOpenSfx();
        if (typeof spawnCheckoutTreasureSparks === 'function') spawnCheckoutTreasureSparks();

        const host = document.getElementById('login');
        if (!host) return;
        host.innerHTML = '';

        const backdrop = document.createElement('div');
        backdrop.id = 'receipt-modal';
        backdrop.className = 'pm-modal-backdrop';
        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) hideModalForm();
        });

        const dateText = order.date || 'Today';
        const addr = [order.address, order.city, order.state, order.zip].filter(Boolean).join(', ');

        const box = document.createElement('div');
        box.className = 'pm-modal-box pm-receipt-pop-modal';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.innerHTML = `
            <div class="pm-modal-header" style="background-color: var(--pm-green);">
                <h5>★ ORDER #${order.orderId || ''} CONFIRMED!</h5>
                <button type="button" class="pm-modal-close" onclick="hideModalForm()" aria-label="Close">×</button>
            </div>
            <div class="pm-modal-body pm-modal-scroll">
                <div style="text-align:center; padding-bottom:6px;">
                    <span class="pm-badge pm-badge-yellow">LOOT UNLOCKED · THANKS FOR SHOPPING AT PIXELMART</span>
                </div>
                <div class="pm-summary-line">
                    <span style="color: var(--pm-muted);">Order Date</span>
                    <strong>${PMUtils.escapeHtml(dateText)}</strong>
                </div>
                <div class="pm-summary-line">
                    <span style="color: var(--pm-muted);">Ship To</span>
                    <strong style="text-align:right;">${PMUtils.escapeHtml(addr || 'On file')}</strong>
                </div>
                <div class="pm-receipt-list">
                    ${PMUtils.buildReceiptRowsHtml(receipt.items)}
                </div>
                <div class="pm-summary-line">
                    <span style="color: var(--pm-muted);">Subtotal</span>
                    <strong>${PMUtils.formatMoney(receipt.subtotal)}</strong>
                </div>
                <div class="pm-summary-line">
                    <span style="color: var(--pm-muted);">Shipping</span>
                    ${PMUtils.shippingBadgeHtml(receipt.shipping)}
                </div>
                <div class="pm-summary-total">
                    <span>TOTAL PAID</span>
                    <span class="pm-price-sticker" style="font-size:20px;">${PMUtils.formatMoney(receipt.total)}</span>
                </div>
            </div>
            <div class="pm-modal-footer" style="justify-content: space-between;">
                <button type="button" class="pm-btn pm-btn-white pm-btn-sm" onclick="showOrders()">ALL ORDERS</button>
                <button type="button" class="pm-btn pm-btn-cobalt" onclick="hideModalForm(); loadHome();">KEEP SHOPPING →</button>
            </div>
        `;

        backdrop.appendChild(box);
        host.appendChild(backdrop);
    }

    renderOrdersPage(orders) {
        const host = document.getElementById('login');
        host.innerHTML = '';

        const backdrop = document.createElement('div');
        backdrop.id = 'orders-modal';
        backdrop.className = 'pm-modal-backdrop';
        backdrop.addEventListener('click', (event) => {
            if (event.target === backdrop) hideModalForm();
        });

        const box = document.createElement('div');
        box.className = 'pm-modal-box xl';
        box.setAttribute('role', 'dialog');
        box.setAttribute('aria-modal', 'true');
        box.setAttribute('aria-labelledby', 'orders-modal-title');

        const header = document.createElement('div');
        header.className = 'pm-modal-header';
        header.innerHTML = `
            <h5 id="orders-modal-title">ORDER HISTORY (${orders.length})</h5>
            <button type="button" class="pm-modal-close" onclick="hideModalForm()" aria-label="Close">×</button>
        `;
        box.appendChild(header);

        const body = document.createElement('div');
        body.className = 'pm-modal-body pm-modal-scroll';

        if (!orders || orders.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'pm-empty-state';
            empty.style.padding = '36px 20px';
            empty.innerHTML = `
                <h3>NO ORDERS YET</h3>
                <p>Grab some classics from the shelf and hit checkout to see your orders here.</p>
                <button type="button" class="pm-btn pm-btn-cobalt" onclick="hideModalForm(); loadHome();">SHOP THE SHELF →</button>
            `;
            body.appendChild(empty);
        } else {
            const receipts = this.getSavedReceipts();
            const grid = document.createElement('div');
            grid.className = 'pm-orders-grid';

            const sorted = [...orders].sort((a, b) => (b.orderId || 0) - (a.orderId || 0));
            sorted.forEach(order => {
                const card = document.createElement('div');
                card.className = 'pm-order-card';

                const shippingNum = Number(order.shippingAmount || 0);
                const dateText = order.date || 'Recent';
                const addr = [order.address, order.city, order.state, order.zip].filter(Boolean).join(', ');
                const savedReceipt = receipts[String(order.orderId)];

                let items = [];
                let orderTotal = null;

                if (Array.isArray(order.lineItems) && order.lineItems.length > 0) {
                    items = order.lineItems.map(li => ({
                        name: li.product ? li.product.name : 'Item',
                        imageUrl: li.product && li.product.imageUrl ? li.product.imageUrl : 'no-image.svg',
                        quantity: Number(li.quantity || 1),
                        unitPrice: Number(li.salesPrice || 0),
                        lineTotal: Number(li.salesPrice || 0) * Number(li.quantity || 1)
                    }));
                    orderTotal = order.total != null
                        ? Number(order.total)
                        : items.reduce((sum, i) => sum + i.lineTotal, 0) + shippingNum;
                } else if (savedReceipt && Array.isArray(savedReceipt.items) && savedReceipt.items.length > 0) {
                    items = savedReceipt.items;
                    orderTotal = Number(savedReceipt.total || 0);
                }

                const itemsHtml = items.length > 0
                    ? `<div class="pm-receipt-list">${PMUtils.buildReceiptRowsHtml(items)}</div>`
                    : '';

                const totalHtml = orderTotal != null
                    ? `
                        <div class="pm-summary-total" style="font-size:18px; padding-top:10px;">
                            <span>ORDER TOTAL</span>
                            <span class="pm-price-sticker" style="font-size:17px;">${PMUtils.formatMoney(orderTotal)}</span>
                        </div>
                    `
                    : '';

                card.innerHTML = `
                    <div class="pm-order-top">
                        <span class="pm-order-id">ORDER #${order.orderId}</span>
                        <span class="pm-badge pm-badge-green">CONFIRMED</span>
                    </div>
                    <div class="pm-summary-line">
                        <span style="color: var(--pm-muted);">Order Date</span>
                        <strong>${PMUtils.escapeHtml(dateText)}</strong>
                    </div>
                    <div class="pm-summary-line">
                        <span style="color: var(--pm-muted);">Ship To</span>
                        <strong style="text-align:right;">${PMUtils.escapeHtml(addr || 'On file')}</strong>
                    </div>
                    <div class="pm-summary-line">
                        <span style="color: var(--pm-muted);">Shipping</span>
                        ${PMUtils.shippingBadgeHtml(shippingNum)}
                    </div>
                    ${itemsHtml}
                    ${totalHtml}
                `;
                grid.appendChild(card);
            });

            body.appendChild(grid);
        }

        const footer = document.createElement('div');
        footer.className = 'pm-modal-footer';
        footer.style.justifyContent = 'space-between';
        footer.innerHTML = `
            <button type="button" class="pm-btn pm-btn-white pm-btn-sm" onclick="editProfile()">EDIT PROFILE</button>
            <button type="button" class="pm-btn pm-btn-cobalt pm-btn-sm" onclick="hideModalForm()">CLOSE</button>
        `;

        box.appendChild(body);
        box.appendChild(footer);
        backdrop.appendChild(box);
        host.appendChild(backdrop);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    orderService = new OrderService();
});
