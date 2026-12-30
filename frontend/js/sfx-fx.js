// Centralized SFX registry + reusable particle/scratch FX
const SFX_CONFIG = {
    coin: { src: './audio/coin.mp3', volume: 0.45 },
    navi: { src: './audio/listen-navi.mp3', volume: 0.5 },
    falcon: { src: './audio/falcon-yes.mp3', volume: 0.5 },
    marioHome: { src: './audio/super-mario-bros.mp3', volume: 0.2 },
    mgsAlert: { src: './audio/mgs-alert.mp3', volume: 0.5 },
    poof: { src: './audio/shadow-clone-poof.mp3', volume: 0.2 },
    chest: { src: './audio/chest-open.mp3', volume: 0.5 },
    sfPerfect: { src: './audio/sf-perfect.mp3', volume: 0.5 },
    mkLaugh: { src: './audio/mk-evil-laugh.mp3', volume: 0.3 },
    duckToy: { src: './audio/duck-toy-sound.mp3', volume: 0.4 }
};

const sfxTemplates = {};
const sfxBuffers = {};
const sfxStartOffsets = {};
let sfxAudioCtx = null;

function getSfxAudioContext() {
    if (!sfxAudioCtx) {
        const Ctx = window.AudioContext || window.webkitAudioContext;
        if (Ctx) sfxAudioCtx = new Ctx();
    }
    return sfxAudioCtx;
}

function findAudioStartOffset(buffer, threshold = 0.006) {
    const channelData = buffer.getChannelData(0);
    for (let i = 0; i < channelData.length; i++) {
        if (Math.abs(channelData[i]) >= threshold) {
            return Math.max(0, (i / buffer.sampleRate) - 0.004);
        }
    }
    return 0;
}

Object.entries(SFX_CONFIG).forEach(([key, cfg]) => {
    const audio = new Audio(cfg.src);
    audio.preload = 'auto';
    sfxTemplates[key] = audio;

    if (window.location.protocol !== 'file:' && typeof fetch === 'function') {
        fetch(cfg.src)
            .then(res => (res.ok ? res.arrayBuffer() : null))
            .then(arr => {
                const ctx = getSfxAudioContext();
                return (arr && ctx) ? ctx.decodeAudioData(arr) : null;
            })
            .then(buffer => {
                if (!buffer) return;
                sfxBuffers[key] = buffer;
                sfxStartOffsets[key] = findAudioStartOffset(buffer);
            })
            .catch(() => {});
    }
});

document.addEventListener('pointerdown', () => {
    const ctx = getSfxAudioContext();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}, { once: true });

function playSfx(key) {
    const cfg = SFX_CONFIG[key];
    if (!cfg) return;

    const ctx = getSfxAudioContext();
    const buffer = sfxBuffers[key];
    if (ctx && buffer) {
        try {
            if (ctx.state === 'suspended') ctx.resume().catch(() => {});
            const source = ctx.createBufferSource();
            const gain = ctx.createGain();
            source.buffer = buffer;
            gain.gain.value = cfg.volume;
            source.connect(gain);
            gain.connect(ctx.destination);
            source.start(0, sfxStartOffsets[key] || 0);
            return;
        } catch (e) {
            // Fall through to HTML5 Audio fallback
        }
    }

    const template = sfxTemplates[key];
    if (!template) return;
    try {
        const instance = template.cloneNode();
        instance.volume = cfg.volume;
        instance.play().catch(() => {});
    } catch (e) {
        // Ignore audio errors if blocked or file missing
    }
}

// Named aliases kept for clean readability across services
const playCoinSfx = () => playSfx('coin');
const playNaviSfx = () => playSfx('navi');
const playFalconYesSfx = () => playSfx('falcon');
const playMarioHomeSfx = () => playSfx('marioHome');
const playMgsAlertSfx = () => playSfx('mgsAlert');
const playShadowClonePoofSfx = () => playSfx('poof');
const playChestOpenSfx = () => playSfx('chest');
const playSfPerfectSfx = () => playSfx('sfPerfect');
const playMkEvilLaughSfx = () => playSfx('mkLaugh');
const playDuckToySfx = () => playSfx('duckToy');

// Shared particle spawner (sparks, smoke puffs, leaves, treasure bursts)
function spawnParticles({
    count,
    className,
    colors,
    origin,
    minDist = 24,
    distSpread = 32,
    yBias = 0,
    sizeFn = null,
    duration = 560,
    extraVars = null
}) {
    for (let i = 0; i < count; i++) {
        const el = document.createElement('span');
        el.className = className;

        const pt = typeof origin === 'function' ? origin(i) : origin;
        const angle = (Math.PI * 2 * i) / count + (Math.random() * 0.4 - 0.2);
        const dist = minDist + Math.random() * distSpread;
        const dx = Math.round(Math.cos(angle) * dist);
        const dy = Math.round(Math.sin(angle) * dist + yBias);

        el.style.left = `${pt.x}px`;
        el.style.top = `${pt.y}px`;
        el.style.backgroundColor = colors[i % colors.length];
        el.style.setProperty('--dx', `${dx}px`);
        el.style.setProperty('--dy', `${dy}px`);

        if (sizeFn) {
            const size = sizeFn(i);
            el.style.width = `${size}px`;
            el.style.height = `${size}px`;
        }
        if (extraVars) {
            Object.entries(extraVars(i)).forEach(([k, v]) => el.style.setProperty(k, v));
        }

        document.body.appendChild(el);
        setTimeout(() => {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, duration);
    }
}

function spawnCoinSparks(targetEl) {
    if (!targetEl || !targetEl.getBoundingClientRect) return;

    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    spawnParticles({
        count: 10,
        className: 'pm-pixel-spark',
        colors: ['#FFD600', '#FFD600', '#FFFFFF', '#1A4BFF', '#E53935'],
        origin: { x: cx, y: cy },
        minDist: 28,
        distSpread: 28,
        yBias: -10,
        sizeFn: () => (Math.random() > 0.4 ? 7 : 5),
        duration: 520
    });

    // Floating golden +1 pixel popup at top-right of the button
    const pop = document.createElement('span');
    pop.className = 'pm-coin-pop';
    pop.innerText = '+1';
    pop.style.left = `${rect.right - 2}px`;
    pop.style.top = `${rect.top - 10}px`;
    document.body.appendChild(pop);
    setTimeout(() => {
        if (pop.parentNode) pop.parentNode.removeChild(pop);
    }, 680);

    // Tactile button flash (skip header cart button)
    if (!targetEl.querySelector('#cart-items')) {
        const originalText = targetEl.dataset.originalText || targetEl.innerText;
        targetEl.dataset.originalText = originalText;
        targetEl.classList.add('pm-btn-sparked');
        targetEl.innerText = 'ADDED ✓';
        setTimeout(() => {
            targetEl.classList.remove('pm-btn-sparked');
            if (userService && userService.isLoggedIn()) {
                targetEl.innerText = originalText;
            }
        }, 650);
    }

    // Bounce header cart button
    const cartCount = document.getElementById('cart-items');
    const cartBtn = cartCount ? cartCount.closest('button') : null;
    if (cartBtn) {
        cartBtn.classList.remove('pm-cart-bump');
        void cartBtn.offsetWidth;
        cartBtn.classList.add('pm-cart-bump');
    }
}

function triggerAddToCartFx(buttonEl) {
    playCoinSfx();
    spawnCoinSparks(buttonEl);
}

function spawnLoginToastSparks() {
    setTimeout(() => {
        const toasts = document.querySelectorAll('#errors .pm-toast-success');
        const toast = toasts.length > 0 ? toasts[toasts.length - 1] : null;
        if (!toast) return;

        const rect = toast.getBoundingClientRect();
        spawnParticles({
            count: 14,
            className: 'pm-pixel-spark',
            colors: ['#22c55e', '#FFD600', '#FFFFFF', '#16a34a'],
            origin: () => ({
                x: rect.left + Math.random() * rect.width,
                y: Math.random() > 0.5 ? rect.top : rect.bottom
            }),
            minDist: 24,
            distSpread: 34,
            sizeFn: () => (Math.random() > 0.4 ? 7 : 5),
            duration: 520
        });
    }, 120);
}

function triggerResetPoofFx(targetEl) {
    playShadowClonePoofSfx();
    if (!targetEl || !targetEl.getBoundingClientRect) return;

    const rect = targetEl.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    spawnParticles({
        count: 8,
        className: 'pm-smoke-puff',
        colors: ['#FFFFFF', '#F4F6FA', '#E2E8F0', '#FFFFFF'],
        origin: () => ({ x: cx + (Math.random() * 24 - 12), y: cy + (Math.random() * 10 - 5) }),
        minDist: 16,
        distSpread: 26,
        yBias: -6,
        sizeFn: () => 18 + Math.round(Math.random() * 14),
        duration: 620
    });

    spawnParticles({
        count: 8,
        className: 'pm-pixel-leaf',
        colors: ['#22c55e', '#16a34a', '#4ade80', '#15803d'],
        origin: { x: cx, y: cy },
        minDist: 36,
        distSpread: 40,
        yBias: -12,
        duration: 760,
        extraVars: () => ({
            '--rot': `${Math.round((Math.random() > 0.5 ? 1 : -1) * (160 + Math.random() * 180))}deg`
        })
    });
}

function spawnCheckoutTreasureSparks() {
    spawnParticles({
        count: 20,
        className: 'pm-pixel-spark',
        colors: ['#FFD600', '#FFF3B0', '#FFFFFF', '#1A4BFF', '#22c55e'],
        origin: { x: window.innerWidth / 2, y: window.innerHeight / 2 },
        minDist: 120,
        distSpread: 110,
        sizeFn: () => (Math.random() > 0.35 ? 9 : 6),
        duration: 620
    });
}

// Full-screen CRT flicker transition when returning home via PIXELMART logo
function triggerHomeFlicker(onMidpoint) {
    const existing = document.querySelector('.pm-screen-flicker');
    if (existing) existing.remove();

    const overlay = document.createElement('div');
    overlay.className = 'pm-screen-flicker';
    document.body.appendChild(overlay);

    setTimeout(() => {
        if (typeof onMidpoint === 'function') onMidpoint();
    }, 115);

    setTimeout(() => {
        if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
    }, 360);
}

// Matrix falling-code transition when toggling Admin Evil Dark Mode
function applyAdminThemeState(isAdmin) {
    document.body.classList.toggle('pm-admin-theme', Boolean(isAdmin));
    const promo = document.querySelector('.pm-promo-strip span');
    if (promo) {
        promo.innerText = isAdmin
            ? '★ ADMIN OVERRIDE ACTIVE · MATRIX ROOT ACCESS · FULL CATALOG CONTROL ★'
            : '★ NEW ARRIVALS IN STOCK · CONSOLE, PC & PRO GEAR · INSTANT CHECKOUT ★';
    }
    const hero = document.querySelector('.pm-hero-cobalt');
    if (hero && typeof hero._repaintScratchFoil === 'function') {
        hero._repaintScratchFoil();
    }
    if (typeof bgmPlayer !== 'undefined' && bgmPlayer && typeof bgmPlayer.setAdminMode === 'function') {
        bgmPlayer.setAdminMode(Boolean(isAdmin));
    }
}

function triggerMatrixTransition(enableAdminTheme) {
    const existing = document.querySelector('.pm-matrix-overlay');
    if (existing) existing.remove();

    const canvas = document.createElement('canvas');
    canvas.className = 'pm-matrix-overlay';
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    document.body.appendChild(canvas);

    const ctx = canvas.getContext('2d');
    const fontSize = 18;
    const cols = Math.ceil(canvas.width / fontSize);
    const drops = Array.from({ length: cols }, () => -Math.floor(Math.random() * 18));
    const chars = '01アイウエオカキクケコサシスセソPIXELMART$#%*';

    let animId = null;
    const startTime = performance.now();
    let swapped = false;

    function draw(now) {
        const elapsed = now - startTime;

        ctx.fillStyle = enableAdminTheme ? 'rgba(6, 8, 10, 0.22)' : 'rgba(10, 18, 14, 0.24)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        ctx.font = `700 ${fontSize}px monospace`;
        for (let i = 0; i < cols; i++) {
            const ch = chars[Math.floor(Math.random() * chars.length)];
            const x = i * fontSize;
            const y = drops[i] * fontSize;

            // Head of stream glows bright white/green; evil mode mixes crimson glitches
            if (Math.random() > 0.86 && enableAdminTheme) {
                ctx.fillStyle = '#ff2a4b';
            } else if (Math.random() > 0.82) {
                ctx.fillStyle = '#d9ffe2';
            } else {
                ctx.fillStyle = '#00ff41';
            }
            ctx.fillText(ch, x, y);

            drops[i] += 1.45;
            if (y > canvas.height && Math.random() > 0.92) {
                drops[i] = 0;
            }
        }

        // Flip the underlying theme right at peak rain coverage
        if (!swapped && elapsed >= 420) {
            swapped = true;
            applyAdminThemeState(enableAdminTheme);
        }

        if (elapsed < 980) {
            animId = requestAnimationFrame(draw);
        } else {
            canvas.classList.add('is-fading');
            setTimeout(() => {
                if (animId) cancelAnimationFrame(animId);
                if (canvas.parentNode) canvas.parentNode.removeChild(canvas);
            }, 460);
        }
    }

    animId = requestAnimationFrame(draw);
}

// Retro 90s Scratch-Off Backdrop on the cobalt hero banner
(function initHeroScratchOff() {
    function setupHeroScratch(hero) {
        if (!hero || hero.dataset.scratchReady === 'true') return;
        hero.dataset.scratchReady = 'true';

        const reveal = document.createElement('div');
        reveal.className = 'pm-hero-scratch-reveal';
        reveal.innerHTML = '<div class="pm-scratch-stars-layer"></div>';

        const starsLayer = reveal.querySelector('.pm-scratch-stars-layer');
        for (let i = 0; i < 42; i++) {
            const s = document.createElement('span');
            s.className = 'pm-scratch-mini-star';
            const size = i % 3 === 0 ? 10 : 7;
            const color = i % 4 === 0 ? '#FFF3B0' : '#FFD600';
            s.style.left = `${(i * 19 + (i % 5) * 7) % 94 + 3}%`;
            s.style.top = `${(i * 29 + (i % 3) * 11) % 88 + 6}%`;
            s.style.animationDelay = `${(i % 7) * 0.28}s`;
            s.innerHTML = `<svg viewBox="0 0 9 9" width="${size}" height="${size}" fill="none" aria-hidden="true"><rect x="4" y="0" width="1" height="9" fill="${color}" /><rect x="0" y="4" width="9" height="1" fill="${color}" /><rect x="3" y="3" width="3" height="3" fill="${color}" /></svg>`;
            starsLayer.appendChild(s);
        }

        const canvas = document.createElement('canvas');
        canvas.className = 'pm-hero-scratch-canvas';

        const resetBtn = document.createElement('button');
        resetBtn.type = 'button';
        resetBtn.className = 'pm-scratch-reset-btn hidden';
        resetBtn.innerText = '↻ RESET FOIL';

        hero.insertBefore(canvas, hero.firstChild);
        hero.insertBefore(reveal, hero.firstChild);
        hero.appendChild(resetBtn);

        const ctx = canvas.getContext('2d');
        let lastPt = null;
        let hasScratched = false;

        let lastW = 0;
        let lastH = 0;

        function paintCobaltFoil() {
            const rect = hero.getBoundingClientRect();
            const w = Math.max(1, Math.round(rect.width));
            const h = Math.max(1, Math.round(rect.height));
            lastW = w;
            lastH = h;
            canvas.width = w;
            canvas.height = h;

            const isEvil = document.body.classList.contains('pm-admin-theme');
            ctx.globalCompositeOperation = 'source-over';
            ctx.fillStyle = isEvil ? '#9f1239' : '#1A4BFF';
            ctx.fillRect(0, 0, w, h);

            ctx.fillStyle = isEvil ? 'rgba(0, 255, 65, 0.16)' : 'rgba(255, 255, 255, 0.14)';
            for (let y = 8; y < h; y += 16) {
                for (let x = 8; x < w; x += 16) {
                    ctx.fillRect(x, y, 2, 2);
                }
            }

            hasScratched = false;
            lastPt = null;
            resetBtn.classList.add('hidden');
        }

        function scratchAt(clientX, clientY) {
            const rect = canvas.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;

            ctx.globalCompositeOperation = 'destination-out';
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            ctx.lineWidth = 22;

            if (lastPt) {
                ctx.beginPath();
                ctx.moveTo(lastPt.x, lastPt.y);
                ctx.lineTo(x, y);
                ctx.stroke();
            } else {
                ctx.beginPath();
                ctx.arc(x, y, 11, 0, Math.PI * 2);
                ctx.fill();
            }

            lastPt = { x, y };
            if (!hasScratched) {
                hasScratched = true;
                resetBtn.classList.remove('hidden');
            }
        }

        hero.addEventListener('mousemove', (e) => {
            if (e.target && e.target.closest && e.target.closest('button')) {
                lastPt = null;
                return;
            }
            scratchAt(e.clientX, e.clientY);
        });

        hero.addEventListener('mouseleave', () => { lastPt = null; });
        hero.addEventListener('touchmove', (e) => {
            if (e.target && e.target.closest && e.target.closest('button')) {
                lastPt = null;
                return;
            }
            if (e.touches && e.touches[0]) scratchAt(e.touches[0].clientX, e.touches[0].clientY);
        }, { passive: true });
        hero.addEventListener('touchend', () => { lastPt = null; });

        resetBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            paintCobaltFoil();
        });

        paintCobaltFoil();
        hero._repaintScratchFoil = paintCobaltFoil;
        window.addEventListener('resize', () => {
            if (!document.body.contains(hero)) return;
            const rect = hero.getBoundingClientRect();
            const w = Math.max(1, Math.round(rect.width));
            const h = Math.max(1, Math.round(rect.height));
            if (w !== lastW || h !== lastH) {
                paintCobaltFoil();
            }
        });
    }

    function scan() {
        const hero = document.querySelector('.pm-hero-cobalt');
        if (hero) setupHeroScratch(hero);
    }

    document.addEventListener('DOMContentLoaded', () => {
        scan();
        const main = document.getElementById('main');
        if (main && typeof MutationObserver !== 'undefined') {
            new MutationObserver(scan).observe(main, { childList: true, subtree: true });
        }
    });
})();
