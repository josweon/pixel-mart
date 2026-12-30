// Shared PIXELMART frontend utilities (single source of truth)
const PMUtils = {
    NO_IMAGE: './images/products/no-image.svg',
    FREE_SHIPPING_THRESHOLD: 50,
    FLAT_SHIPPING_FEE: 5.00,

    escapeHtml(str) {
        return String(str || '').replace(/[&<>]/g, c => ({
            '&': '&amp;',
            '<': '&lt;',
            '>': '&gt;'
        }[c]));
    },

    escapeAttr(str) {
        return String(str || '').replace(/[&"<>]/g, c => ({
            '&': '&amp;',
            '"': '&quot;',
            '<': '&lt;',
            '>': '&gt;'
        }[c]));
    },

    formatMoney(amount) {
        return `$${Number(amount || 0).toFixed(2)}`;
    },

    formatPrice(price) {
        const num = Number(price || 0);
        return num === 0 ? 'FREE' : this.formatMoney(num);
    },

    calcOrderTotals(subtotal) {
        const sub = Number(subtotal || 0);
        const shipping = sub < this.FREE_SHIPPING_THRESHOLD ? this.FLAT_SHIPPING_FEE : 0;
        const total = sub + shipping;
        const freeShipRemaining = Math.max(0, this.FREE_SHIPPING_THRESHOLD - sub);
        return { subtotal: sub, shipping, total, freeShipRemaining };
    },

    shippingBadgeHtml(amount) {
        const num = Number(amount || 0);
        return num === 0
            ? '<span class="pm-badge pm-badge-green">FREE</span>'
            : `<strong>${this.formatMoney(num)}</strong>`;
    },

    productImgSrc(imageUrl) {
        return `./images/products/${imageUrl || 'no-image.svg'}`;
    },

    buildReceiptRowsHtml(items) {
        return (items || []).map(item => `
            <div class="pm-receipt-item">
                <img class="pm-receipt-thumb" src="${this.productImgSrc(this.escapeAttr(item.imageUrl))}" alt="${this.escapeAttr(item.name)}" onerror="this.onerror=null; this.src='${this.NO_IMAGE}'">
                <div class="pm-receipt-info">
                    <span class="pm-receipt-name">${this.escapeHtml(item.name)}</span>
                    <span class="pm-receipt-sub">Qty ${item.quantity} × ${this.formatMoney(item.unitPrice)}</span>
                </div>
                <strong class="pm-receipt-price">${this.formatMoney(item.lineTotal)}</strong>
            </div>
        `).join('');
    },

    toast(text, isError = false) {
        if (typeof templateBuilder === 'undefined' || !templateBuilder.append) return;
        const template = isError ? 'error' : 'message';
        const payload = isError ? { error: text } : { message: text };
        templateBuilder.append(template, payload, 'errors');
    },

    scrollToTop(smooth = true) {
        window.scrollTo({ top: 0, behavior: smooth ? 'smooth' : 'auto' });
    }
};
