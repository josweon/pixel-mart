let profileService;

class ProfileService {

    loadProfile() {
        if (!userService.isLoggedIn()) {
            showLoginForm('login');
            return;
        }

        axios.get(`${config.baseUrl}/profile`, { headers: userService.getHeaders() })
            .then(response => {
                const raw = response.data || {};
                const safeProfile = {
                    firstName: raw.firstName || '',
                    lastName: raw.lastName || '',
                    phone: raw.phone || '',
                    email: raw.email || '',
                    address: raw.address || '',
                    city: raw.city || '',
                    state: raw.state || '',
                    zip: raw.zip || ''
                };
                templateBuilder.build('profile', safeProfile, 'login');
            })
            .catch(() => {
                PMUtils.toast('Load profile failed.', true);
            });
    }

    updateProfile(profile) {
        axios.put(`${config.baseUrl}/profile`, profile, { headers: userService.getHeaders() })
            .then(() => {
                hideModalForm();
                if (cartService && document.getElementById('cart-shipping-check')) {
                    cartService.loadCartShippingPreview();
                }
                PMUtils.toast('Profile updated!');
            })
            .catch(() => {
                PMUtils.toast('Save profile failed.', true);
            });
    }
}

document.addEventListener('DOMContentLoaded', () => {
    profileService = new ProfileService();
});
