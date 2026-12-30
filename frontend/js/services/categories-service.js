let categoryService;

class CategoryService {
    cachedCategories = null;

    getAllCategories(callback) {
        // Populate dropdown immediately from cache to avoid flicker
        if (this.cachedCategories && typeof callback === 'function') {
            callback(this.cachedCategories);
        }

        const url = `${config.baseUrl}/categories`;
        return axios.get(url)
            .then(response => {
                this.cachedCategories = Array.isArray(response.data) ? response.data : [];
                if (typeof callback === 'function') {
                    callback(this.cachedCategories);
                }
            })
            .catch(() => {
                PMUtils.toast('Loading categories failed.', true);
            });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    categoryService = new CategoryService();
});
