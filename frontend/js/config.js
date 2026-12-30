const isLocalHost =
    window.location.hostname === 'localhost' ||
    window.location.hostname === '127.0.0.1' ||
    window.location.protocol === 'file:';

const config = {
    // Uses local Spring Boot when running locally; uses Render HTTPS API on GitHub Pages
    baseUrl: isLocalHost
        ? 'http://localhost:8080'
        : 'https://pixel-mart-api-i2u7.onrender.com'
};
