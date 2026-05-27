(function () {
    'use strict';

    let isRunning = false;
    let mutationTimeout = null;
    let globalEnabled = false;
    let ytInterval = null;
    let backupInterval = null;

    function throttle(fn, delay) {
        let last = 0;
        return function (...args) {
            const now = Date.now();
            if (now - last >= delay) {
                last = now;
                fn(...args);
            }
        };
    }

    // ─────────────────────────────────────────
    // CLEANUP
    // ─────────────────────────────────────────
    function cleanupAll() {
        try {
            [
                'cu-scroll-fix',
                'cu-blur-fix',
                'cu-dark-mode',
                'cu-smooth-scroll',
                'cu-bait'
            ].forEach(id => document.getElementById(id)?.remove());

            try { observer.disconnect(); } catch (e) {}
            if (ytInterval) { clearInterval(ytInterval); ytInterval = null; }
            if (backupInterval) { clearInterval(backupInterval); backupInterval = null; }

            console.log('%c⏸ Content Unlocker Pro is OFF', 'color: orange; font-weight:bold;');
        } catch (e) {}
    }

    // ─────────────────────────────────────────
    // ANTI DETECTION
    // ─────────────────────────────────────────
    function antiDetection() {
        try {
            if (!window.adsbygoogle) {
                Object.defineProperty(window, 'adsbygoogle', {
                    get: () => ({ loaded: true, push: () => {} }),
                    configurable: true
                });
            }
            const fakeFlags = {
                canRunAds: true,
                canShowAds: true,
                adBlockEnabled: false,
                adblockDetected: false,
                __adblock: false
            };
            Object.entries(fakeFlags).forEach(([key, val]) => {
                try {
                    if (window[key] === undefined) {
                        Object.defineProperty(window, key, {
                            get: () => val,
                            configurable: true
                        });
                    }
                } catch (e) {}
            });
            const fakeLib = {
                onDetected: () => {},
                onNotDetected: (cb) => { try { cb?.(); } catch (e) {} },
                check: () => false,
                on: () => {},
                setOption: () => {}
            };
            ['blockAdBlock', 'fuckAdBlock', 'BlockAdBlock', 'FuckAdBlock'].forEach(name => {
                try {
                    if (!window[name]) {
                        Object.defineProperty(window, name, {
                            get: () => fakeLib,
                            configurable: true
                        });
                    }
                } catch (e) {}
            });
        } catch (e) {}
    }

    // ─────────────────────────────────────────
    // AD DETECTOR
    // ─────────────────────────────────────────
    const AdDetector = {
        staticSelectors: [
            '.adsbygoogle', 'ins.adsbygoogle',
            '[id^="google_ad"]', '[id^="div-gpt-ad"]',
            '[data-google-query-id]', '.ad-banner',
            '.ad-container', '.ad-wrapper', '.ad-slot',
            '.ad-unit', '.advertisement', '.banner-ad',
            '[id^="taboola"]', '[class^="taboola"]',
            '[id^="outbrain"]', '[class^="outbrain"]',
            '[class*="sponsored-content"]',
            '[data-ad-unit]', '[data-ad]'
        ],
        youtubeSelectors: [
            '.ytp-ad-module', '.video-ads',
            '.ytp-ad-overlay-container', '.ytp-ad-text-overlay',
            '#masthead-ad', '.ytd-display-ad-renderer',
            'ytd-promoted-sparkles-web-renderer',
            'ytd-ad-slot-renderer', '#player-ads',
            '.ytd-banner-promo-renderer'
        ],
        siteSelectors: {
            'facebook.com': ['[data-pagelet*="Ad"]'],
            'twitter.com': ['[data-testid="placementTracking"]'],
            'x.com': ['[data-testid="placementTracking"]'],
            'reddit.com': ['.promotedlink', '[data-adtype]'],
        },
        bannerSizes: [
            [728, 90], [300, 250], [336, 280],
            [160, 600], [320, 50], [970, 90],
            [300, 600], [970, 250]
        ],
        scoreElement(el) {
            let score = 0;
            try {
                const id = (el.id || '').toLowerCase();
                const cls = (el.className?.toString() || '').toLowerCase();
                ['advert', 'adsense', 'banner', 'sponsor', 'promoted', 'dfp', 'prebid'].forEach(w => {
                    if (id.includes(w) || cls.includes(w)) score += 10;
                });
                if (el.getAttribute('data-ad')) score += 20;
                if (el.getAttribute('data-google-query-id')) score += 30;
                if (el.offsetParent !== null) {
                    const w = el.offsetWidth;
                    const h = el.offsetHeight;
                    this.bannerSizes.forEach(([bw, bh]) => {
                        if (Math.abs(w - bw) < 5 && Math.abs(h - bh) < 5) score += 30;
                    });
                }
                if (el.tagName === 'IFRAME') {
                    const src = (el.src || '').toLowerCase();
                    ['doubleclick', 'googlesyndication', 'adnxs', 'pubmatic', 'openx'].forEach(d => {
                        if (src.includes(d)) score += 40;
                    });
                }
            } catch (e) {}
            return score;
        },
        getHost() {
            return window.location.hostname.replace('www.', '');
        },
        removeStatic() {
            this.staticSelectors.forEach(sel => {
                try { document.querySelectorAll(sel).forEach(el => el.remove()); } catch (e) {}
            });
        },
        removeYouTube() {
            if (!this.getHost().includes('youtube.com')) return;
            this.youtubeSelectors.forEach(sel => {
                try { document.querySelectorAll(sel).forEach(el => el.remove()); } catch (e) {}
            });
            const skipBtn = document.querySelector(
                '.ytp-skip-ad-button, .ytp-ad-skip-button, .ytp-ad-skip-button-modern'
            );
            if (skipBtn) skipBtn.click();
            const adVideo = document.querySelector('.ad-showing video');
            if (adVideo && !isNaN(adVideo.duration)) {
                adVideo.muted = true;
                adVideo.playbackRate = 16;
                adVideo.currentTime = adVideo.duration;
            }
        },
        removeSiteSpecific() {
            const host = this.getHost();
            Object.entries(this.siteSelectors).forEach(([domain, selectors]) => {
                if (host.includes(domain)) {
                    selectors.forEach(sel => {
                        try { document.querySelectorAll(sel).forEach(el => el.remove()); } catch (e) {}
                    });
                }
            });
        },
        removeScored() {
            try {
                document.querySelectorAll('iframe, ins, [data-ad], [data-ad-unit]').forEach(el => {
                    if (this.scoreElement(el) >= 30) el.remove();
                });
            } catch (e) {}
        },
        run() {
            this.removeStatic();
            this.removeYouTube();
            this.removeSiteSpecific();
            this.removeScored();
        }
    };

    // ─────────────────────────────────────────
    // SETTINGS
    // ─────────────────────────────────────────
    let settings = {
        globalEnabled: true,
        adBlocker: true,
        youtubeAdSkip: true,
        bypassAdblockDetection: true,
        unlockContent: true,
        fixScrolling: true,
        removeBlur: true,
        darkMode: false,
        removeTimers: true,
        removeVideoWalls: true,
        removeCookieBanners: true,
        removePopups: true,
        removeFixedElements: false,
        muteAutoplay: true,
        removeTrackers: true,
        smoothScroll: true
    };

    // ─────────────────────────────────────────
    // STARTUP - check global toggle first
    // ─────────────────────────────────────────
    chrome.storage.sync.get(settings, (saved) => {
        settings = { ...settings, ...saved };
        globalEnabled = settings.globalEnabled;

        if (!globalEnabled) {
            // Extension is globally OFF - do nothing
            console.log('%c⏸ Content Unlocker Pro is globally OFF', 'color: orange; font-weight:bold;');
            return;
        }

        // Extension is ON - start everything
        startAll();
    });

    // Listen for messages from popup
    chrome.runtime.onMessage.addListener((msg) => {
        if (msg.type === 'UPDATE_SETTINGS') {
            settings = { ...settings, ...msg.settings };
            if (globalEnabled) runAll();
        }

        if (msg.type === 'GLOBAL_TOGGLE') {
            globalEnabled = msg.enabled;
            if (!globalEnabled) {
                cleanupAll();
            } else {
                startAll();
            }
        }
    });

    // ─────────────────────────────────────────
    // START ALL
    // ─────────────────────────────────────────
    function startAll() {
        startObserver();
        runAll();

        if (window.location.hostname.includes('youtube.com')) {
            if (ytInterval) clearInterval(ytInterval);
            ytInterval = setInterval(() => {
                if (globalEnabled) AdDetector.removeYouTube();
            }, 800);
        }

        if (backupInterval) clearInterval(backupInterval);
        backupInterval = setInterval(() => {
            if (globalEnabled) runAll();
        }, 5000);

        console.log('%c✅ Content Unlocker Pro is ON', 'color: #00f5a0; font-weight:bold;');
    }

    // ─────────────────────────────────────────
    // FEATURES
    // ─────────────────────────────────────────
    function blockAds() {
        if (!settings.adBlocker) return;
        AdDetector.run();
    }

    function unlockContent() {
        if (!settings.unlockContent) return;
        try {
            [
                '[class*="lock"]', '[class*="gate"]',
                '[class*="paywall"]', '[id*="paywall"]',
                '[class*="premium-content"]'
            ].forEach(sel => {
                document.querySelectorAll(sel).forEach(el => {
                    el.style.setProperty('display', 'block', 'important');
                    el.style.setProperty('visibility', 'visible', 'important');
                    el.style.setProperty('opacity', '1', 'important');
                    el.style.setProperty('max-height', 'none', 'important');
                    el.style.setProperty('overflow', 'visible', 'important');
                });
            });
            ['unlockContent', 'onVideoComplete', 'showContent', 'grantAccess'].forEach(fn => {
                try { if (typeof window[fn] === 'function') window[fn](); } catch (e) {}
            });
            document.querySelectorAll('video').forEach(v => {
                try {
                    if (!isNaN(v.duration) && v.duration > 0) {
                        v.currentTime = v.duration - 0.1;
                    }
                } catch (e) {}
            });
        } catch (e) {}
    }

    function fixScrolling() {
        if (!settings.fixScrolling) return;
        try {
            let el = document.getElementById('cu-scroll-fix');
            if (!el) {
                el = document.createElement('style');
                el.id = 'cu-scroll-fix';
                document.head?.appendChild(el);
            }
            el.textContent = `
                html, body {
                    overflow: auto !important;
                    position: static !important;
                    height: auto !important;
                }
            `;
            document.body?.classList.remove(
                'modal-open', 'overflow-hidden',
                'locked', 'no-scroll', 'noscroll'
            );
        } catch (e) {}
    }

    function removeBlur() {
        if (!settings.removeBlur) return;
        try {
            let el = document.getElementById('cu-blur-fix');
            if (!el) {
                el = document.createElement('style');
                el.id = 'cu-blur-fix';
                document.head?.appendChild(el);
            }
            el.textContent = `
                [class*="blur"], [style*="blur"] {
                    filter: none !important;
                    backdrop-filter: none !important;
                }
            `;
        } catch (e) {}
    }

    function applyDarkMode() {
        try {
            let el = document.getElementById('cu-dark-mode');
            if (settings.darkMode) {
                if (!el) {
                    el = document.createElement('style');
                    el.id = 'cu-dark-mode';
                    document.head?.appendChild(el);
                }
                el.textContent = `
                    html { filter: invert(90%) hue-rotate(180deg) !important; }
                    img, video, canvas, iframe {
                        filter: invert(100%) hue-rotate(180deg) !important;
                    }
                `;
            } else {
                el?.remove();
            }
        } catch (e) {}
    }

    let timerPatched = false;
    function removeTimers() {
        if (!settings.removeTimers || timerPatched) return;
        timerPatched = true;
        try {
            const orig = window.setTimeout;
            window.setTimeout = (fn, delay, ...args) => {
                return orig(fn, Math.min(delay || 0, 1000), ...args);
            };
        } catch (e) {}
    }

    function removeVideoWalls() {
        if (!settings.removeVideoWalls) return;
        try {
            [
                '[class*="video-wall"]', '[class*="video-gate"]',
                '[class*="video-lock"]', '[id*="video-wall"]'
            ].forEach(sel => {
                document.querySelectorAll(sel).forEach(el => el.remove());
            });
        } catch (e) {}
    }

    function removeCookieBanners() {
        if (!settings.removeCookieBanners) return;
        try {
            [
                '[id*="cookie-banner"]', '[class*="cookie-banner"]',
                '[id*="cookie-consent"]', '[class*="cookie-consent"]',
                '[id*="gdpr"]', '[class*="gdpr"]',
                '.cc-window', '#cookie-law-info-bar',
                '[aria-label*="cookie"]', '[aria-label*="Cookie"]'
            ].forEach(sel => {
                document.querySelectorAll(sel).forEach(el => el.remove());
            });
        } catch (e) {}
    }

    function removePopups() {
        if (!settings.removePopups) return;
        try {
            [
                '[class*="popup"]', '[id*="popup"]',
                '[class*="newsletter-modal"]',
                '[class*="signup-modal"]'
            ].forEach(sel => {
                document.querySelectorAll(sel).forEach(el => {
                    if (el.children.length < 15) el.remove();
                });
            });
        } catch (e) {}
    }

    function removeFixedElements() {
        if (!settings.removeFixedElements) return;
        try {
            document.querySelectorAll(
                'div[style*="position: fixed"], div[style*="position:fixed"]'
            ).forEach(el => {
                const zIndex = parseInt(el.style.zIndex || 0);
                if (zIndex > 999 && el.children.length < 5) el.remove();
            });
        } catch (e) {}
    }

    function muteAutoplay() {
        if (!settings.muteAutoplay) return;
        try {
            document.querySelectorAll('video[autoplay]').forEach(v => {
                v.muted = true;
                v.pause();
            });
        } catch (e) {}
    }

    function removeTrackers() {
        if (!settings.removeTrackers) return;
        try {
            const trackers = [
                'google-analytics', 'googletagmanager',
                'hotjar', 'mixpanel', 'segment',
                'amplitude', 'clarity.ms', 'fullstory'
            ];
            document.querySelectorAll('script[src]').forEach(s => {
                if (trackers.some(t => s.src.includes(t))) s.remove();
            });
        } catch (e) {}
    }

    function smoothScroll() {
        try {
            let el = document.getElementById('cu-smooth-scroll');
            if (settings.smoothScroll) {
                if (!el) {
                    el = document.createElement('style');
                    el.id = 'cu-smooth-scroll';
                    document.head?.appendChild(el);
                }
                el.textContent = `html { scroll-behavior: smooth !important; }`;
            } else {
                el?.remove();
            }
        } catch (e) {}
    }

    function bypassAdblockDetection() {
        if (!settings.bypassAdblockDetection) return;
        try {
            if (!document.getElementById('cu-bait')) {
                const bait = document.createElement('div');
                bait.id = 'cu-bait';
                bait.className = 'ad-banner pub_300x250 adsbox';
                bait.style.cssText = 'width:1px;height:1px;position:absolute;left:-9999px;top:-9999px;opacity:0;pointer-events:none;';
                document.body?.appendChild(bait);
            }
        } catch (e) {}
    }

    // ─────────────────────────────────────────
    // MAIN RUNNER
    // ─────────────────────────────────────────
    function runAll() {
        if (!globalEnabled) return;
        if (isRunning) return;
        isRunning = true;
        try {
            blockAds();
            unlockContent();
            fixScrolling();
            removeBlur();
            applyDarkMode();
            removeTimers();
            removeVideoWalls();
            removeCookieBanners();
            removePopups();
            removeFixedElements();
            muteAutoplay();
            removeTrackers();
            smoothScroll();
            bypassAdblockDetection();
            antiDetection();
        } catch (e) {}
        isRunning = false;
    }

    // ─────────────────────────────────────────
    // OBSERVER
    // ─────────────────────────────────────────
    const throttledRun = throttle(runAll, 1000);

    const observer = new MutationObserver((mutations) => {
        if (!globalEnabled) return;
        const hasNewNodes = mutations.some(m => m.addedNodes.length > 0);
        if (hasNewNodes) {
            clearTimeout(mutationTimeout);
            mutationTimeout = setTimeout(throttledRun, 300);
        }
    });

    function startObserver() {
        try {
            observer.disconnect();
            if (document.body) {
                observer.observe(document.body, {
                    childList: true,
                    subtree: true
                });
            }
        } catch (e) {}
    }

})();