let userService;

class UserService {
    currentUser = {};

    constructor() {
        this.loadUser();
    }

    getHeader() {
        return this.currentUser.token ? { Authorization: `Bearer ${this.currentUser.token}` } : {};
    }

    saveUser(user) {
        this.currentUser = {
            token: user.token,
            userId: user.user.id,
            username: user.user.username,
            role: user.user.authorities && user.user.authorities[0] ? user.user.authorities[0].name : 'ROLE_USER'
        };
        localStorage.setItem('user', JSON.stringify(this.currentUser));
    }

    loadUser() {
        const user = localStorage.getItem('user');
        if (user) {
            try {
                const parsed = JSON.parse(user);
                this.currentUser = parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
            } catch (error) {
                localStorage.removeItem('user');
                this.currentUser = {};
            }
        }

        if (this.currentUser.token) {
            axios.defaults.headers.common.Authorization = `Bearer ${this.currentUser.token}`;
        } else {
            delete axios.defaults.headers.common.Authorization;
        }
    }

    getHeaders() {
        return {
            'Content-Type': 'application/json',
            ...this.getHeader()
        };
    }

    getUserName() {
        return this.isLoggedIn() ? this.currentUser.username : '';
    }

    isLoggedIn() {
        return Boolean(this.currentUser.token);
    }

    isAdmin() {
        return this.isLoggedIn() && this.currentUser.role === 'ROLE_ADMIN';
    }

    getCurrentUser() {
        return this.currentUser;
    }

    setHeaderLogin() {
        const user = {
            username: this.getUserName(),
            loggedin: this.isLoggedIn(),
            loggedout: !this.isLoggedIn(),
            isAdmin: this.isAdmin()
        };

        templateBuilder.build('header', user, 'header-user', () => {
            if (typeof bgmPlayer !== 'undefined' && bgmPlayer) bgmPlayer.syncButton();
            if (typeof cartService !== 'undefined' && cartService) cartService.updateCartDisplay();
            if (typeof updateActiveNav === 'function') updateActiveNav();
        });
    }

    register(username, password, confirm) {
        if (password !== confirm) {
            if (typeof playNaviSfx === 'function') playNaviSfx();
            PMUtils.toast('Passwords do not match.', true);
            return;
        }

        axios.post(`${config.baseUrl}/register`, {
            username,
            password,
            confirmPassword: confirm,
            role: 'USER'
        })
            .then(() => {
                this.login(username, password, true);
            })
            .catch(error => {
                if (typeof playNaviSfx === 'function') playNaviSfx();
                const msg = (error.response && error.response.data && error.response.data.message)
                    ? error.response.data.message
                    : 'User registration failed (username may already exist).';
                PMUtils.toast(msg, true);
            });
    }

    login(username, password, isNewUser = false) {
        axios.post(`${config.baseUrl}/login`, { username, password })
            .then(response => {
                this.saveUser(response.data);
                axios.defaults.headers.common.Authorization = `Bearer ${this.currentUser.token}`;
                this.setHeaderLogin();
                hideModalForm();

                if (productService) productService.enableButtons();
                if (cartService) cartService.loadCart();
                if (this.isAdmin() && typeof triggerMatrixTransition === 'function') {
                    triggerMatrixTransition(true);
                } else if (typeof applyAdminThemeState === 'function') {
                    applyAdminThemeState(false);
                }
                if (isNewUser && typeof playSfPerfectSfx === 'function') {
                    playSfPerfectSfx();
                } else if (this.isAdmin() && typeof playMkEvilLaughSfx === 'function') {
                    playMkEvilLaughSfx();
                } else if (!isNewUser && typeof playFalconYesSfx === 'function') {
                    playFalconYesSfx();
                }

                const msg = isNewUser
                    ? `Welcome ${this.currentUser.username}! Account created & ready to play!`
                    : `Player ${this.currentUser.username} ready!`;
                PMUtils.toast(msg);
                if (typeof spawnLoginToastSparks === 'function') spawnLoginToastSparks();
            })
            .catch(() => {
                if (typeof playNaviSfx === 'function') playNaviSfx();
                PMUtils.toast('Invalid username or password.', true);
            });
    }

    clearSession() {
        localStorage.removeItem('user');
        delete axios.defaults.headers.common.Authorization;
        this.currentUser = {};

        if (cartService) {
            cartService.cart = { items: [], total: 0 };
        }

        this.setHeaderLogin();
        if (productService) productService.enableButtons();
    }

    logout() {
        const wasAdmin = this.isAdmin();
        this.clearSession();
        if (wasAdmin && typeof triggerMatrixTransition === 'function') {
            triggerMatrixTransition(false);
        } else if (typeof applyAdminThemeState === 'function') {
            applyAdminThemeState(false);
        }
        loadHome(() => PMUtils.scrollToTop(true));
        PMUtils.toast('Signed out.');
    }
}

document.addEventListener('DOMContentLoaded', () => {
    userService = new UserService();
    userService.setHeaderLogin();
    if (typeof applyAdminThemeState === 'function') {
        applyAdminThemeState(userService.isAdmin());
    }
});
