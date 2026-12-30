let productService;

class ProductService {

    photos = [];
    productsById = {};
    lastProducts = [];
    spotlightProduct = null;
    featuredOnly = false;

    filter = {
        cat: undefined,
        minPrice: undefined,
        maxPrice: undefined,
        subCategory: undefined,
        queryString: () => {
            const params = [];
            if (this.filter.cat) params.push(`cat=${encodeURIComponent(this.filter.cat)}`);
            if (this.filter.minPrice !== undefined) params.push(`minPrice=${encodeURIComponent(this.filter.minPrice)}`);
            if (this.filter.maxPrice !== undefined) params.push(`maxPrice=${encodeURIComponent(this.filter.maxPrice)}`);
            if (this.filter.subCategory) params.push(`subCategory=${encodeURIComponent(this.filter.subCategory)}`);
            return params.length > 0 ? `?${params.join('&')}` : '';
        }
    };

    constructor() {
        this.photosPromise = axios.get('./images/products/photos.json')
            .then(response => {
                this.photos = Array.isArray(response.data) ? response.data : [];
            })
            .catch(() => {
                this.photos = [];
            });
    }

    hasPhoto(photo) {
        if (!photo) return false;
        if (this.photos.length === 0) return true;
        return this.photos.includes(photo);
    }

    addCategoryFilter(cat) {
        if (cat == 0 || cat === '') this.clearCategoryFilter();
        else this.filter.cat = cat;
    }

    addMinPriceFilter(price) {
        if (price === '' || price == null) this.clearMinPriceFilter();
        else this.filter.minPrice = price;
    }

    addMaxPriceFilter(price) {
        if (price === '' || price == null) this.clearMaxPriceFilter();
        else this.filter.maxPrice = price;
    }

    addSubcategoryFilter(subCategory) {
        if (subCategory === '') this.clearSubcategoryFilter();
        else this.filter.subCategory = subCategory;
    }

    clearCategoryFilter() { this.filter.cat = undefined; }
    clearMinPriceFilter() { this.filter.minPrice = undefined; }
    clearMaxPriceFilter() { this.filter.maxPrice = undefined; }
    clearSubcategoryFilter() { this.filter.subCategory = undefined; }

    resetFilters() {
        this.clearCategoryFilter();
        this.clearMinPriceFilter();
        this.clearMaxPriceFilter();
        this.clearSubcategoryFilter();
        this.featuredOnly = false;
    }

    formatPrice(price) {
        return PMUtils.formatPrice(price);
    }

    hasActiveFilters() {
        return Boolean(
            this.filter.cat ||
            this.filter.subCategory ||
            this.filter.minPrice !== undefined ||
            this.filter.maxPrice !== undefined ||
            this.featuredOnly
        );
    }

    syncResetButton() {
        const btn = document.getElementById('reset-filters-btn');
        if (btn) {
            btn.classList.toggle('pm-btn-invisible', !this.hasActiveFilters());
        }
    }

    renderCachedIfAvailable() {
        if (this.spotlightProduct) {
            this.renderSpotlight();
        }
        if (this.lastProducts.length > 0 && !this.hasActiveFilters()) {
            this.renderProductsGrid(this.lastProducts);
        }
    }

    renderProductsGrid(products) {
        const visible = this.featuredOnly ? products.filter(p => p.featured) : products;

        const countBadge = document.getElementById('product-count-badge');
        if (countBadge) {
            countBadge.innerText = `${visible.length} ${visible.length === 1 ? 'ITEM' : 'ITEMS'}`;
        }

        if (visible.length === 0) {
            const contentEl = document.getElementById('content');
            if (contentEl) {
                contentEl.innerHTML = `
                    <div class="pm-empty-state">
                        <h3>NO CARTRIDGES FOUND</h3>
                        <p>Try widening your price range or clearing your category and genre filters.</p>
                        <button type="button" class="pm-btn pm-btn-yellow" onclick="resetAllFilters()">RESET FILTERS</button>
                    </div>
                `;
            }
            return;
        }

        templateBuilder.build('product', { products: visible }, 'content', () => {
            this.enableButtons();
            this.bindProductImages();
            this.bindAddToCartButtons();
        });
    }

    search() {
        this.syncResetButton();
        const url = `${config.baseUrl}/products${this.filter.queryString()}`;

        this.photosPromise
            .then(() => axios.get(url))
            .then(response => {
                const products = Array.isArray(response.data) ? response.data : [];

                products.forEach(product => {
                    if (!this.hasPhoto(product.imageUrl)) {
                        product.imageUrl = 'no-image.svg';
                    }
                    product.subCategory = product.subCategory || 'General';
                    product.description = product.description || '';
                    product.stock = product.stock != null ? product.stock : 0;
                    product.featured = Boolean(product.featured);
                    product.displayPrice = PMUtils.formatPrice(product.price);
                    this.productsById[product.productId] = product;
                });

                if (!this.hasActiveFilters()) {
                    this.lastProducts = products;
                }

                if (products.length > 0) {
                    if (this.spotlightProduct) {
                        const updated = products.find(p => p.productId === this.spotlightProduct.productId);
                        if (updated) this.spotlightProduct = updated;
                    } else {
                        this.spotlightProduct = products.find(p => p.featured) || products[0];
                    }
                }
                this.renderSpotlight();
                this.renderProductsGrid(products);
            })
            .catch(() => {
                PMUtils.toast('Searching products failed. Make sure the Spring Boot API is running on localhost:8080.', true);
            });
    }

    renderSpotlight() {
        const product = this.spotlightProduct;
        if (!product) return;

        const titleEl = document.getElementById('spotlight-title');
        const descEl = document.getElementById('spotlight-desc');
        const priceEl = document.getElementById('spotlight-price');
        const imgEl = document.getElementById('spotlight-img');

        if (titleEl) titleEl.innerText = product.name.toUpperCase();
        if (descEl) descEl.innerText = `${product.description} · ${product.stock} in stock`;
        if (priceEl) priceEl.innerText = product.displayPrice;
        if (imgEl) {
            imgEl.src = PMUtils.productImgSrc(product.imageUrl);
            imgEl.alt = product.name;
        }
    }

    enableButtons() {
        const buttons = document.querySelectorAll('.add-to-cart-button');
        const loggedIn = userService && userService.isLoggedIn();
        buttons.forEach(button => {
            button.innerText = loggedIn ? '+ ADD' : 'LOGIN';
        });
    }

    bindProductImages() {
        document.querySelectorAll('.product-image, .product-title-trigger').forEach(el => {
            el.addEventListener('click', () => {
                const product = this.productsById[el.dataset.productId];
                if (product) showProductDetailModal(product);
            });
        });
    }

    bindAddToCartButtons() {
        document.querySelectorAll('.add-to-cart-button').forEach(button => {
            button.addEventListener('click', () => {
                cartService.addToCart(button.dataset.productId, button);
            });
        });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    productService = new ProductService();
});
