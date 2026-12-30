let adminService;

class AdminService {
    activeTab = 'products';
    categories = [];
    products = [];
    editingCategoryId = null;
    editingProductId = null;

    openAdmin(tab) {
        if (!userService || !userService.isAdmin()) {
            PMUtils.toast('Admin access required.', true);
            return;
        }
        if (tab) this.activeTab = tab;
        PMUtils.scrollToTop(true);
        this.loadDataAndRender(true);
    }

    loadDataAndRender(scrollTop = false) {
        Promise.all([
            axios.get(`${config.baseUrl}/categories`),
            axios.get(`${config.baseUrl}/products`)
        ])
            .then(([catRes, prodRes]) => {
                this.categories = Array.isArray(catRes.data) ? catRes.data : [];
                this.products = Array.isArray(prodRes.data) ? prodRes.data : [];
                this.render();
                if (scrollTop) PMUtils.scrollToTop(true);
            })
            .catch(() => PMUtils.toast('Failed to load admin catalog data.', true));
    }

    render() {
        const main = document.getElementById('main');
        main.innerHTML = '';

        const header = document.createElement('div');
        header.className = 'pm-page-header';
        header.innerHTML = `
            <div>
                <h1>ADMIN CONSOLE</h1>
                <p style="margin:6px 0 0 0; color: var(--pm-muted);">Manage store categories, catalog listings, and inventory stock.</p>
            </div>
            <div style="display:flex; gap:10px; flex-wrap:wrap;">
                <button type="button" class="pm-btn ${this.activeTab === 'products' ? 'pm-btn-cobalt' : 'pm-btn-white'}" onclick="adminService.switchTab('products')">
                    PRODUCTS (${this.products.length})
                </button>
                <button type="button" class="pm-btn ${this.activeTab === 'categories' ? 'pm-btn-cobalt' : 'pm-btn-white'}" onclick="adminService.switchTab('categories')">
                    CATEGORIES (${this.categories.length})
                </button>
                <button type="button" class="pm-btn pm-btn-white" onclick="loadHome()">← BACK TO STORE</button>
            </div>
        `;
        main.appendChild(header);

        if (this.activeTab === 'categories') {
            this.renderCategoriesTab(main);
        } else {
            this.renderProductsTab(main);
        }
    }

    switchTab(tab) {
        this.activeTab = tab;
        this.editingCategoryId = null;
        this.editingProductId = null;
        this.render();
    }

    renderCategoriesTab(container) {
        const editing = this.editingCategoryId
            ? this.categories.find(c => c.categoryId === this.editingCategoryId)
            : null;

        const layout = document.createElement('div');
        layout.className = 'pm-admin-layout';

        const formPanel = document.createElement('div');
        formPanel.className = 'pm-summary-card';
        formPanel.innerHTML = `
            <h3>${editing ? `EDIT CATEGORY #${editing.categoryId}` : 'NEW CATEGORY'}</h3>
            <div class="pm-field">
                <label for="adm-cat-name">NAME</label>
                <input type="text" id="adm-cat-name" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.name : '')}" placeholder="e.g. Retro Handhelds">
            </div>
            <div class="pm-field">
                <label for="adm-cat-desc">DESCRIPTION</label>
                <input type="text" id="adm-cat-desc" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.description : '')}" placeholder="Short category description">
            </div>
            <div style="display:flex; gap:10px;">
                <button type="button" class="pm-btn pm-btn-cobalt" style="flex:1;" onclick="adminService.saveCategory()">
                    ${editing ? 'UPDATE CATEGORY' : '+ CREATE CATEGORY'}
                </button>
                ${editing ? '<button type="button" class="pm-btn pm-btn-white" onclick="adminService.cancelCategoryEdit()">CANCEL</button>' : ''}
            </div>
        `;

        const list = document.createElement('div');
        list.className = 'pm-cart-list';

        this.categories.forEach(cat => {
            const row = document.createElement('div');
            row.className = 'pm-cart-row';
            row.innerHTML = `
                <div class="pm-cart-details">
                    <h4>#${cat.categoryId} · ${PMUtils.escapeHtml(cat.name)}</h4>
                    <p>${PMUtils.escapeHtml(cat.description || '')}</p>
                </div>
                <div class="pm-admin-row-actions">
                    <button type="button" class="pm-btn pm-btn-yellow pm-btn-sm" onclick="adminService.startEditCategory(${cat.categoryId})">EDIT</button>
                    <button type="button" class="pm-btn pm-btn-danger pm-btn-sm" onclick="adminService.deleteCategory(${cat.categoryId})">DELETE</button>
                </div>
            `;
            list.appendChild(row);
        });

        layout.appendChild(formPanel);
        layout.appendChild(list);
        container.appendChild(layout);
    }

    startEditCategory(id) { this.editingCategoryId = id; this.render(); }
    cancelCategoryEdit() { this.editingCategoryId = null; this.render(); }

    saveCategory() {
        const name = document.getElementById('adm-cat-name').value.trim();
        const description = document.getElementById('adm-cat-desc').value.trim();
        if (!name) {
            PMUtils.toast('Category name is required.', true);
            return;
        }

        const payload = { name, description };
        const req = this.editingCategoryId
            ? axios.put(`${config.baseUrl}/categories/${this.editingCategoryId}`, payload, { headers: userService.getHeaders() })
            : axios.post(`${config.baseUrl}/categories`, payload, { headers: userService.getHeaders() });

        req.then(() => {
            PMUtils.toast(this.editingCategoryId ? 'Category updated!' : 'Category created!');
            this.editingCategoryId = null;
            this.loadDataAndRender();
        }).catch(() => PMUtils.toast('Saving category failed.', true));
    }

    deleteCategory(id) {
        if (!confirm(`Delete category #${id}?`)) return;
        axios.delete(`${config.baseUrl}/categories/${id}`, { headers: userService.getHeaders() })
            .then(() => {
                PMUtils.toast(`Category #${id} deleted.`);
                this.loadDataAndRender();
            })
            .catch(() => PMUtils.toast('Delete failed (category may still have products).', true));
    }

    renderProductsTab(container) {
        const editing = this.editingProductId
            ? this.products.find(p => p.productId === this.editingProductId)
            : null;

        const catOptions = this.categories.map(c =>
            `<option value="${c.categoryId}" ${editing && editing.categoryId === c.categoryId ? 'selected' : ''}>${PMUtils.escapeHtml(c.name)}</option>`
        ).join('');

        const layout = document.createElement('div');
        layout.className = 'pm-admin-layout';

        const formPanel = document.createElement('div');
        formPanel.className = 'pm-summary-card';
        formPanel.innerHTML = `
            <h3>${editing ? `EDIT PRODUCT #${editing.productId}` : 'NEW PRODUCT'}</h3>
            <div class="pm-field">
                <label for="adm-prod-name">NAME</label>
                <input type="text" id="adm-prod-name" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.name : '')}" placeholder="e.g. Chrono Trigger">
            </div>
            <div style="display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px;">
                <div class="pm-field">
                    <label for="adm-prod-price">PRICE ($)</label>
                    <input type="number" step="0.01" min="0" id="adm-prod-price" class="pm-input" value="${editing ? editing.price : '49.99'}">
                </div>
                <div class="pm-field">
                    <label for="adm-prod-stock">STOCK</label>
                    <input type="number" min="0" id="adm-prod-stock" class="pm-input" value="${editing ? editing.stock : '25'}">
                </div>
            </div>
            <div style="display:grid; grid-template-columns:minmax(0, 1fr) minmax(0, 1fr); gap:10px;">
                <div class="pm-field">
                    <label for="adm-prod-cat">CATEGORY</label>
                    <select id="adm-prod-cat" class="pm-select">${catOptions}</select>
                </div>
                <div class="pm-field">
                    <label for="adm-prod-sub">GENRE / TYPE</label>
                    <input type="text" id="adm-prod-sub" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.subCategory : 'RPG')}" placeholder="RPG / Action">
                </div>
            </div>
            <div class="pm-field">
                <label for="adm-prod-img">IMAGE FILENAME</label>
                <input type="text" id="adm-prod-img" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.imageUrl : 'no-image.svg')}" placeholder="zelda-botw.jpg">
            </div>
            <div class="pm-field">
                <label for="adm-prod-desc">DESCRIPTION</label>
                <input type="text" id="adm-prod-desc" class="pm-input" value="${PMUtils.escapeAttr(editing ? editing.description : '')}" placeholder="Short product description">
            </div>
            <label style="display:flex; align-items:center; gap:8px; font-weight:600; font-size:14px; cursor:pointer;">
                <input type="checkbox" id="adm-prod-featured" ${editing && editing.featured ? 'checked' : ''}>
                Featured on storefront
            </label>
            <div style="display:flex; gap:10px;">
                <button type="button" class="pm-btn pm-btn-cobalt" style="flex:1;" onclick="adminService.saveProduct()">
                    ${editing ? 'UPDATE PRODUCT' : '+ CREATE PRODUCT'}
                </button>
                ${editing ? '<button type="button" class="pm-btn pm-btn-white" onclick="adminService.cancelProductEdit()">CANCEL</button>' : ''}
            </div>
        `;

        const list = document.createElement('div');
        list.className = 'pm-cart-list';

        this.products.forEach(p => {
            const row = document.createElement('div');
            row.className = 'pm-cart-row';
            row.innerHTML = `
                <img class="pm-cart-thumb" style="width:64px; height:64px;" src="${PMUtils.productImgSrc(PMUtils.escapeAttr(p.imageUrl))}" alt="${PMUtils.escapeAttr(p.name)}" onerror="this.onerror=null; this.src='${PMUtils.NO_IMAGE}'">
                <div class="pm-cart-details">
                    <h4>#${p.productId} · ${PMUtils.escapeHtml(p.name)}</h4>
                    <p>${PMUtils.escapeHtml(p.subCategory || 'General')} · <strong>${PMUtils.formatMoney(p.price)}</strong> · Stock: <strong>${p.stock}</strong> ${p.featured ? '· ★ Featured' : ''}</p>
                </div>
                <div class="pm-admin-row-actions">
                    <button type="button" class="pm-btn pm-btn-yellow pm-btn-sm" onclick="adminService.startEditProduct(${p.productId})">EDIT</button>
                    <button type="button" class="pm-btn pm-btn-danger pm-btn-sm" onclick="adminService.deleteProduct(${p.productId})">DELETE</button>
                </div>
            `;
            list.appendChild(row);
        });

        layout.appendChild(formPanel);
        layout.appendChild(list);
        container.appendChild(layout);
    }

    startEditProduct(id) {
        this.editingProductId = id;
        this.render();
        PMUtils.scrollToTop(true);
    }

    cancelProductEdit() { this.editingProductId = null; this.render(); }

    saveProduct() {
        const name = document.getElementById('adm-prod-name').value.trim();
        const price = Number(document.getElementById('adm-prod-price').value || 0);
        const stock = parseInt(document.getElementById('adm-prod-stock').value || '0', 10);
        const categoryId = parseInt(document.getElementById('adm-prod-cat').value || '1', 10);
        const subCategory = document.getElementById('adm-prod-sub').value.trim();
        const imageUrl = document.getElementById('adm-prod-img').value.trim() || 'no-image.svg';
        const description = document.getElementById('adm-prod-desc').value.trim();
        const featured = document.getElementById('adm-prod-featured').checked;

        if (!name) {
            PMUtils.toast('Product name is required.', true);
            return;
        }

        const payload = { name, price, stock, categoryId, subCategory, imageUrl, description, featured };
        const req = this.editingProductId
            ? axios.put(`${config.baseUrl}/products/${this.editingProductId}`, payload, { headers: userService.getHeaders() })
            : axios.post(`${config.baseUrl}/products`, payload, { headers: userService.getHeaders() });

        req.then(() => {
            if (productService) {
                productService.spotlightProduct = null;
                productService.lastProducts = [];
            }
            PMUtils.toast(this.editingProductId ? `Updated ${name} (stock: ${stock})!` : `Created ${name}!`);
            this.editingProductId = null;
            this.loadDataAndRender();
        }).catch(() => PMUtils.toast('Saving product failed.', true));
    }

    deleteProduct(id) {
        if (!confirm(`Delete product #${id}?`)) return;
        axios.delete(`${config.baseUrl}/products/${id}`, { headers: userService.getHeaders() })
            .then(() => {
                if (productService) productService.lastProducts = [];
                PMUtils.toast(`Product #${id} deleted.`);
                this.loadDataAndRender();
            })
            .catch(() => PMUtils.toast('Delete failed (product may be referenced by an order/cart).', true));
    }
}

document.addEventListener('DOMContentLoaded', () => {
    adminService = new AdminService();
});
