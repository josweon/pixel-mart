function loadCategories(categories) {
    const select = document.getElementById('category-select');
    const pills = document.getElementById('category-pills');

    if (select) {
        select.innerHTML = '<option value="0">All Categories</option>';
    }
    if (pills) {
        pills.innerHTML = '<button type="button" class="pm-pill" data-cat="0" onclick="selectCategoryPill(0)">All</button>';
    }

    categories.forEach(c => {
        if (select) {
            const option = document.createElement('option');
            option.value = c.categoryId;
            option.innerText = c.name;
            select.appendChild(option);
        }

        if (pills) {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'pm-pill';
            btn.dataset.cat = c.categoryId;
            btn.innerText = c.name;
            btn.addEventListener('click', () => selectCategoryPill(c.categoryId));
            pills.appendChild(btn);
        }
    });

    const activeCat = productService && productService.filter.cat ? productService.filter.cat : 0;
    syncCategoryControls(activeCat);
}

function syncCategoryControls(catId) {
    const select = document.getElementById('category-select');
    if (select) {
        select.value = String(catId || 0);
    }

    const pills = document.querySelectorAll('#category-pills .pm-pill');
    pills.forEach(pill => {
        pill.classList.toggle('active', String(pill.dataset.cat) === String(catId || 0));
    });

    updateActiveNav(catId || 0);
}

function updateActiveNav() {
    const navLinks = document.querySelectorAll('.pm-nav-link');
    navLinks.forEach(link => {
        link.classList.remove('active');
    });
}
