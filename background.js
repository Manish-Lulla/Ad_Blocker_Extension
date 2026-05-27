chrome.runtime.onInstalled.addListener(() => {
    chrome.storage.sync.set({
        // Single global toggle - stays as set until changed
        globalEnabled: true,
        // Feature toggles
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
    });
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    if (msg.type === 'GET_STATUS') {
        chrome.storage.sync.get(['globalEnabled'], (data) => {
            sendResponse({ globalEnabled: data.globalEnabled ?? true });
        });
        return true;
    }

    if (msg.type === 'SET_GLOBAL') {
        chrome.storage.sync.set({ globalEnabled: msg.enabled }, () => {
            sendResponse({ ok: true });
        });
        return true;
    }
});