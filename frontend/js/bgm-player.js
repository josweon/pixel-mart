let bgmPlayer;

class BgmPlayer {
    defaultVideoId = 'YOxqgLUPFHg';
    adminVideoId = 'xZxQXVoYgo0';
    videoId = 'YOxqgLUPFHg';
    player = null;
    apiRequested = false;
    isReady = false;
    isPlaying = false;
    pendingPlay = false;
    userMuted = false;
    volume = 6;

    constructor() {
        if (document.body.classList.contains('pm-admin-theme') ||
            (typeof userService !== 'undefined' && userService && typeof userService.isAdmin === 'function' && userService.isAdmin())) {
            this.videoId = this.adminVideoId;
        }
        this.bindFirstInteractionFallback();
        this.initEyeTracking();
        this.startMusicNoteLoop();
        // Wait until page load completes so the tab spinner finishes cleanly, then start BGM
        if (document.readyState === 'complete') {
            setTimeout(() => this.autoStart(), 250);
        } else {
            window.addEventListener('load', () => {
                setTimeout(() => this.autoStart(), 250);
            }, { once: true });
        }
    }

    setAdminMode(isAdmin) {
        const nextId = isAdmin ? this.adminVideoId : this.defaultVideoId;
        if (this.videoId === nextId) return;
        this.videoId = nextId;

        if (!this.isReady || !this.player) return;

        try {
            if (this.isPlaying || !this.userMuted) {
                this.player.loadVideoById({ videoId: this.videoId });
                this.player.setVolume(this.volume);
            } else {
                this.player.cueVideoById({ videoId: this.videoId });
            }
        } catch (e) {
            console.warn('BGM track switch failed:', e);
        }
    }

    autoStart() {
        if (this.userMuted || this.isPlaying) return;
        this.pendingPlay = true;
        this.loadYouTubeApi();
    }

    bindFirstInteractionFallback() {
        const unlock = (event) => {
            if (this.userMuted || this.isPlaying) return;
            // Don't double-trigger if user clicked the BGM toggle itself
            if (event && event.target && event.target.closest && event.target.closest('#bgm-toggle-btn')) {
                return;
            }
            this.play();
        };

        document.addEventListener('pointerdown', unlock, { once: true });
        document.addEventListener('keydown', unlock, { once: true });
    }

    loadYouTubeApi() {
        if (this.apiRequested) return;
        this.apiRequested = true;

        if (window.YT && window.YT.Player) {
            this.initPlayer();
            return;
        }

        const prevCallback = window.onYouTubeIframeAPIReady;
        window.onYouTubeIframeAPIReady = () => {
            if (typeof prevCallback === 'function') prevCallback();
            this.initPlayer();
        };

        const script = document.createElement('script');
        script.src = 'https://www.youtube.com/iframe_api';
        script.async = true;
        script.onerror = () => {
            this.pendingPlay = false;
            this.apiRequested = false;
            this.syncButton('BGM: OFF');
        };
        document.head.appendChild(script);
    }

    initPlayer() {
        const host = document.getElementById('pm-yt-bgm-host');
        if (!host || this.player) return;

        this.player = new YT.Player('pm-yt-bgm-host', {
            height: '1',
            width: '1',
            videoId: this.videoId,
            playerVars: {
                autoplay: 1,
                controls: 0,
                loop: 1,
                playlist: this.videoId,
                modestbranding: 1,
                rel: 0
            },
            events: {
                onReady: (event) => {
                    this.isReady = true;
                    event.target.setVolume(this.volume);
                    if (this.pendingPlay && !this.userMuted) {
                        this.pendingPlay = false;
                        try {
                            event.target.playVideo();
                        } catch (e) {
                            // Browser blocked autoplay; first-interaction listener will start it
                        }
                    }
                    this.syncButton();
                },
                onStateChange: (event) => {
                    if (event.data === YT.PlayerState.PLAYING) {
                        const wasPlaying = this.isPlaying;
                        this.isPlaying = true;
                        if (!wasPlaying) this.spawnMusicNotes();
                    } else if (event.data === YT.PlayerState.ENDED) {
                        if (!this.userMuted) {
                            try {
                                event.target.seekTo(0);
                                event.target.playVideo();
                                return;
                            } catch (e) {
                                // fall through
                            }
                        }
                        this.isPlaying = false;
                    } else if (event.data === YT.PlayerState.PAUSED) {
                        this.isPlaying = false;
                    }
                    this.syncButton();
                },
                onError: () => {
                    this.isPlaying = false;
                    this.pendingPlay = false;
                    this.syncButton();
                }
            }
        });
    }

    play() {
        this.userMuted = false;
        if (!this.isReady || !this.player) {
            this.pendingPlay = true;
            this.syncButton('LOADING...');
            this.loadYouTubeApi();
            return;
        }
        try {
            this.player.playVideo();
            this.isPlaying = true;
            this.syncButton();
        } catch (e) {
            console.warn('BGM play failed:', e);
        }
    }

    pause() {
        this.userMuted = true;
        this.pendingPlay = false;
        if (this.isReady && this.player) {
            try {
                this.player.pauseVideo();
            } catch (e) {
                console.warn('BGM pause failed:', e);
            }
        }
        this.isPlaying = false;
        this.syncButton();
    }

    toggle() {
        if (this.isPlaying || this.pendingPlay) {
            this.pause();
        } else {
            this.play();
        }
    }

    setVolume(val) {
        this.volume = Math.max(0, Math.min(100, Number(val || 0)));
        if (this.isReady && this.player && typeof this.player.setVolume === 'function') {
            try {
                this.player.setVolume(this.volume);
            } catch (e) {
                // ignore
            }
        }
        if (this.volume === 0 && this.isPlaying) {
            this.pause();
        } else if (this.volume > 0 && !this.isPlaying && !this.userMuted) {
            this.play();
        }
    }

    startMusicNoteLoop() {
        setInterval(() => {
            if (this.isPlaying) {
                this.spawnMusicNotes();
            }
        }, 10000);
    }

    spawnMusicNotes() {
        const btn = document.getElementById('bgm-toggle-btn');
        if (!btn) return;

        const rect = btn.getBoundingClientRect();
        const isEvil = document.body.classList.contains('pm-admin-theme');
        const colors = isEvil ? ['#00ff41', '#e11d48', '#ffffff'] : ['#1A4BFF', '#FFD600', '#11131A'];

        for (let i = 0; i < 3; i++) {
            setTimeout(() => {
                if (!this.isPlaying) return;
                const note = document.createElement('span');
                note.className = 'pm-music-note';
                const startX = rect.left + 12 + Math.random() * (rect.width - 20);
                const startY = rect.top - 2;
                const driftX = Math.round(Math.random() * 26 - 13);
                const color = colors[i % colors.length];

                note.style.left = `${startX}px`;
                note.style.top = `${startY}px`;
                note.style.setProperty('--nx', `${driftX}px`);
                note.innerHTML = `
                    <svg viewBox="0 0 12 14" width="14" height="16" fill="none" aria-hidden="true">
                        <rect x="5" y="1" width="2" height="9" fill="#11131A" />
                        <rect x="7" y="1" width="4" height="2" fill="#11131A" />
                        <rect x="7" y="3" width="3" height="2" fill="${color}" />
                        <rect x="2" y="9" width="5" height="4" fill="${color}" stroke="#11131A" stroke-width="1.2" />
                    </svg>
                `;

                document.body.appendChild(note);
                setTimeout(() => {
                    if (note.parentNode) note.parentNode.removeChild(note);
                }, 1400);
            }, i * 240);
        }
    }

    initEyeTracking() {
        document.addEventListener('mousemove', (e) => {
            const btn = document.getElementById('bgm-toggle-btn');
            const pupil = document.getElementById('pm-eye-pupil');
            if (!btn || !pupil) return;

            const rect = btn.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
            const dist = Math.min(2.6, Math.hypot(e.clientX - cx, e.clientY - cy) / 45);
            const tx = (Math.cos(angle) * dist).toFixed(2);
            const ty = (Math.sin(angle) * dist).toFixed(2);
            pupil.style.transform = `translate(${tx}px, ${ty}px)`;
        });
    }

    syncButton(customLabel) {
        const widget = document.getElementById('pm-bgm-eye-widget');
        if (!widget) return;

        const btn = document.getElementById('bgm-toggle-btn');
        if (btn) btn.setAttribute('aria-pressed', String(this.isPlaying));

        const label = widget.querySelector('.pm-bgm-label');
        if (this.isPlaying) {
            widget.classList.add('is-playing');
            if (label) label.innerText = customLabel || 'BGM: ON';
        } else {
            widget.classList.remove('is-playing');
            if (label) label.innerText = customLabel || 'BGM: OFF';
        }
    }
}

function toggleBgm() {
    const btn = document.getElementById('bgm-toggle-btn');
    if (btn) btn.blur();
    if (bgmPlayer) {
        bgmPlayer.toggle();
    }
}

function setBgmVolume(val) {
    if (bgmPlayer) {
        bgmPlayer.setVolume(val);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    bgmPlayer = new BgmPlayer();
});
