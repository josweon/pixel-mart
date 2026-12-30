function showLoginForm(initialTab = 'login') {
    if (typeof playDuckToySfx === 'function') playDuckToySfx();
    templateBuilder.build('login-form', {}, 'login', () => {
        switchAuthTab(initialTab);
    });
}

function switchAuthTab(tab) {
    const loginPane = document.getElementById('auth-login-pane');
    const regPane = document.getElementById('auth-register-pane');
    const loginTab = document.getElementById('tab-login');
    const regTab = document.getElementById('tab-register');

    if (!loginPane || !regPane) return;

    const isLogin = tab !== 'register';
    loginPane.classList.toggle('hidden', !isLogin);
    regPane.classList.toggle('hidden', isLogin);
    if (loginTab) loginTab.classList.toggle('active', isLogin);
    if (regTab) regTab.classList.toggle('active', !isLogin);
}

function hideModalForm() {
    templateBuilder.clear('login');
}

function login() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    if (!username || !password) return;
    userService.login(username, password);
}

function registerUser() {
    const username = document.getElementById('reg-username').value.trim();
    const password = document.getElementById('reg-password').value;
    const confirm = document.getElementById('reg-confirm').value;
    if (!username || !password) return;
    userService.register(username, password, confirm);
}

function showImageDetailForm(productName, imageUrl) {
    templateBuilder.build('image-detail', {
        name: productName,
        imageUrl: imageUrl
    }, 'login');
}

function showProductDetailModal(product) {
    templateBuilder.build('image-detail', {
        productId: product.productId || 0,
        name: product.name || 'Product',
        description: product.description || '',
        subCategory: product.subCategory || 'Game',
        stockText: `${product.stock != null ? product.stock : 0} IN STOCK`,
        displayPrice: product.displayPrice || productService.formatPrice(product.price),
        imageUrl: `./images/products/${product.imageUrl || 'no-image.jpg'}`
    }, 'login');
}

function quickAddFromModal(productId) {
    const cartCount = document.getElementById('cart-items');
    const cartBtn = cartCount ? cartCount.closest('button') : null;
    hideModalForm();
    cartService.addToCart(productId, cartBtn);
}

function inspectSpotlight() {
    if (productService && productService.spotlightProduct) {
        showProductDetailModal(productService.spotlightProduct);
    }
}

function addSpotlightToCart() {
    if (productService && productService.spotlightProduct) {
        const btn = document.getElementById('spotlight-add-btn');
        cartService.addToCart(productService.spotlightProduct.productId, btn);
    }
}

function loadHome(callback) {
    templateBuilder.build('home', {}, 'main', () => {
        if (productService) productService.renderCachedIfAvailable();
        categoryService.getAllCategories(loadCategories);
        productService.search();
        if (typeof callback === 'function') callback();
    });
}

function goHomeFromLogo() {
    if (typeof playMarioHomeSfx === 'function') {
        playMarioHomeSfx();
    }

    const doReturnHome = () => {
        const onHome = Boolean(document.getElementById('catalog-shelf'));
        if (onHome) {
            window.scrollTo({ top: 0, behavior: 'auto' });
        } else {
            loadHome(() => {
                window.scrollTo({ top: 0, behavior: 'auto' });
            });
        }
    };

    if (typeof triggerHomeFlicker === 'function') {
        triggerHomeFlicker(doReturnHome);
    } else {
        doReturnHome();
    }
}

function navigateCategory(catId) {
    const shelf = document.getElementById('catalog-shelf');
    if (catId == 0) {
        productService.resetFilters();
        if (!shelf) {
            loadHome(() => {
                syncCategoryControls(0);
                scrollToShelf();
            });
            return;
        }
        clearFilterInputs();
        syncCategoryControls(0);
        productService.search();
        scrollToShelf();
        return;
    }

    if (!shelf) {
        productService.addCategoryFilter(catId);
        loadHome(() => {
            syncCategoryControls(catId);
            scrollToShelf();
        });
        return;
    }

    selectCategoryPill(catId);
    scrollToShelf();
}

function selectCategoryPill(catId) {
    productService.addCategoryFilter(catId);
    syncCategoryControls(catId);
    productService.search();
}

function scrollToShelf() {
    const shelf = document.getElementById('catalog-shelf');
    if (shelf) {
        const header = document.getElementById('header-user');
        const offset = (header ? header.offsetHeight : 76) + 20;
        const targetY = shelf.getBoundingClientRect().top + window.scrollY - offset;
        window.scrollTo({ top: Math.max(0, targetY), behavior: 'smooth' });
    }
}

function toggleFeaturedOnly() {
    productService.featuredOnly = !productService.featuredOnly;
    const label = document.getElementById('featured-toggle-label');
    if (label) {
        label.innerText = productService.featuredOnly ? 'SHOWING FEATURED ★' : 'FEATURED ONLY';
    }
    productService.search();
    scrollToShelf();
}

function clearFilterInputs() {
    const subSelect = document.getElementById('subcategory-select');
    if (subSelect) subSelect.value = '';

    const minInput = document.getElementById('min-price');
    const maxInput = document.getElementById('max-price');
    if (minInput) minInput.value = '';
    if (maxInput) maxInput.value = '';
    clearPriceChipHighlights();

    const featLabel = document.getElementById('featured-toggle-label');
    if (featLabel) featLabel.innerText = 'FEATURED ONLY';
}

function resetAllFilters() {
    const resetBtn = document.getElementById('reset-filters-btn');
    if (resetBtn && !resetBtn.classList.contains('pm-btn-invisible') && typeof triggerResetPoofFx === 'function') {
        triggerResetPoofFx(resetBtn);
    }

    productService.resetFilters();
    clearFilterInputs();
    syncCategoryControls(0);
    productService.search();
}

function editProfile() {
    profileService.loadProfile();
}

function saveProfile() {
    const profile = {
        firstName: document.getElementById('firstName').value,
        lastName: document.getElementById('lastName').value,
        phone: document.getElementById('phone').value,
        email: document.getElementById('email').value,
        address: document.getElementById('address').value,
        city: document.getElementById('city').value,
        state: document.getElementById('state').value,
        zip: document.getElementById('zip').value
    };

    profileService.updateProfile(profile);
}

function showCart() {
    cartService.loadCart(() => {
        cartService.openCartDrawer();
    });
}

function closeCartDrawer() {
    if (cartService) {
        cartService.closeCartDrawer();
    }
}

function goToCheckoutPage() {
    if (cartService) {
        cartService.closeCartDrawer();
        cartService.loadCart(() => {
            cartService.loadCartPage();
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    }
}

function clearCart() {
    cartService.clearCart();
}

function showOrders() {
    orderService.loadOrders();
}

function showAdmin() {
    adminService.openAdmin();
}

function toggleAccountMenu(event) {
    if (event) event.stopPropagation();
    closeMobileMenu();
    const dropdown = document.getElementById('pm-account-dropdown');
    const trigger = document.querySelector('.pm-account-trigger');
    if (!dropdown) return;
    const isHidden = dropdown.classList.toggle('hidden');
    if (trigger) trigger.setAttribute('aria-expanded', String(!isHidden));
}

function closeAccountMenu() {
    const dropdown = document.getElementById('pm-account-dropdown');
    const trigger = document.querySelector('.pm-account-trigger');
    if (dropdown) dropdown.classList.add('hidden');
    if (trigger) trigger.setAttribute('aria-expanded', 'false');
}

function toggleMobileMenu(event) {
    if (event) event.stopPropagation();
    closeAccountMenu();
    const nav = document.getElementById('pm-mobile-nav');
    const btn = document.getElementById('pm-mobile-menu-btn');
    if (!nav) return;
    const isHidden = nav.classList.toggle('hidden');
    if (btn) {
        btn.setAttribute('aria-expanded', String(!isHidden));
        btn.classList.toggle('is-open', !isHidden);
    }
}

function closeMobileMenu() {
    const nav = document.getElementById('pm-mobile-nav');
    const btn = document.getElementById('pm-mobile-menu-btn');
    if (nav) nav.classList.add('hidden');
    if (btn) {
        btn.setAttribute('aria-expanded', 'false');
        btn.classList.remove('is-open');
    }
}

document.addEventListener('click', (event) => {
    const menu = document.getElementById('pm-account-menu');
    if (menu && !menu.contains(event.target)) {
        closeAccountMenu();
    }
    const header = document.getElementById('header-user');
    if (header && !header.contains(event.target)) {
        closeMobileMenu();
    }
});

document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    closeAccountMenu();
    closeMobileMenu();
    if (typeof closeCartDrawer === 'function') {
        closeCartDrawer();
    }
    const loginHost = document.getElementById('login');
    if (loginHost && loginHost.innerHTML.trim() !== '') {
        hideModalForm();
    }
});

window.addEventListener('resize', () => {
    if (window.innerWidth > 960) {
        closeMobileMenu();
    }
});

function setCategory(control) {
    productService.addCategoryFilter(control.value);
    syncCategoryControls(control.value);
    productService.search();
}

function setSubcategory(control) {
    productService.addSubcategoryFilter(control.value);
    productService.search();
}

let priceFilterTimer = null;

function clearPriceChipHighlights() {
    document.querySelectorAll('.pm-price-chip').forEach(c => c.classList.remove('active'));
}

function togglePriceChip(btn, minVal, maxVal) {
    const wasActive = btn.classList.contains('active');
    clearPriceChipHighlights();

    const minInput = document.getElementById('min-price');
    const maxInput = document.getElementById('max-price');

    if (wasActive) {
        if (minInput) minInput.value = '';
        if (maxInput) maxInput.value = '';
        productService.addMinPriceFilter('');
        productService.addMaxPriceFilter('');
    } else {
        btn.classList.add('active');
        if (minInput) minInput.value = minVal;
        if (maxInput) maxInput.value = maxVal;
        productService.addMinPriceFilter(minVal);
        productService.addMaxPriceFilter(maxVal);
    }

    productService.search();
}

function setMinPrice(control) {
    clearPriceChipHighlights();
    const val = control.value.trim();
    productService.addMinPriceFilter(val);
    clearTimeout(priceFilterTimer);
    priceFilterTimer = setTimeout(() => productService.search(), 180);
}

function setMaxPrice(control) {
    clearPriceChipHighlights();
    const val = control.value.trim();
    productService.addMaxPriceFilter(val);
    clearTimeout(priceFilterTimer);
    priceFilterTimer = setTimeout(() => productService.search(), 180);
}

if ('scrollRestoration' in history) {
    history.scrollRestoration = 'manual';
}

document.addEventListener('DOMContentLoaded', () => {
    window.scrollTo(0, 0);
    loadHome(() => {
        window.scrollTo(0, 0);
    });
});
