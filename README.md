
# 🚫 FreshersHunt Ad Blocker — Console Scripts

Collection of all ad blocking and cleanup scripts
used during the FreshersHunt scraping sessions.
Run these in browser console on freshershunt.in

---

## 📋 Scripts Available

---

### Script 1 — Basic Ad Remover
**Purpose:** Remove all visible ad elements from page
**Run on:** Any FreshersHunt page

```javascript
(function removeAds() {
    const adSelectors = [
        '.adsbygoogle',
        '[class*="ad-"]',
        '[class*="-ad"]',
        '[id*="ad-"]',
        '[id*="-ad"]',
        '.pub_300x250',
        '.adsbox',
        '[class*="banner"]',
        '[class*="sponsor"]',
        'ins.adsbygoogle',
        '[data-ad-client]',
        '[data-ad-slot]',
        'iframe[src*="googlesyndication"]',
        'iframe[src*="doubleclick"]',
        'iframe[src*="adservice"]',
        '.code-block',
    ];

    let removed = 0;
    adSelectors.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            el.remove();
            removed++;
        });
    });

    console.log(`%c🚫 Removed ${removed} ad elements`, 
        'color:#e74c3c;font-size:14px;font-weight:bold');
})();
```

---

### Script 2 — Block Future Ads (MutationObserver)
**Purpose:** Continuously blocks ads as they load
**Run on:** Any FreshersHunt page
**Note:** Runs until you close/refresh the tab

```javascript
(function blockFutureAds() {
    const BAD_CLASSES = [
        'adsbygoogle','pub_300x250','adsbox',
        'code-block','ad-banner'
    ];
    const BAD_ATTRS = [
        'data-ad-client','data-ad-slot','data-ad-format'
    ];
    const BAD_SRCS = [
        'googlesyndication','doubleclick','adservice',
        'adnxs','moatads'
    ];

    function shouldRemove(el) {
        if (!el || !el.classList) return false;
        if (BAD_CLASSES.some(c => el.classList.contains(c))) return true;
        if (BAD_ATTRS.some(a => el.hasAttribute(a))) return true;
        if (el.tagName === 'IFRAME' || el.tagName === 'SCRIPT') {
            const src = el.src || el.getAttribute('src') || '';
            if (BAD_SRCS.some(s => src.includes(s))) return true;
        }
        return false;
    }

    // Remove existing
    document.querySelectorAll('*').forEach(el => {
        if (shouldRemove(el)) el.remove();
    });

    // Watch for new ones
    const observer = new MutationObserver(mutations => {
        mutations.forEach(m => {
            m.addedNodes.forEach(node => {
                if (node.nodeType === 1 && shouldRemove(node)) {
                    node.remove();
                }
            });
        });
    });

    observer.observe(document.body, {
        childList: true,
        subtree: true
    });

    console.log('%c🚫 Ad blocker active — watching for new ads',
        'color:#2ecc71;font-size:14px;font-weight:bold');
    
    // To stop: observer.disconnect()
    window.adObserver = observer;
})();
```

---

### Script 3 — Clean Page for Scraping
**Purpose:** Remove ALL noise from page
**Removes:** Ads, popups, Telegram buttons,
             WhatsApp buttons, footers, sidebars
**Run on:** Any FreshersHunt page before scraping

```javascript
(function cleanPage() {
    const removeSelectors = [
        // Ads
        '.adsbygoogle', 'ins', '[data-ad-client]',
        '[data-ad-slot]', '.pub_300x250', '.adsbox',
        '.ad-banner', '[class*="adsense"]',
        'iframe[src*="googlesyndication"]',
        'iframe[src*="doubleclick"]',

        // Telegram / WhatsApp buttons
        '.telegramim_button', '.whatsapp_button',
        '.telegramim_shadow', '.whatsapp_shadow',
        '[class*="telegram"]', '[class*="whatsapp"]',

        // Newsletter / Subscribe
        '.jetpack-subscribe-floating-button',
        '.wp-block-jetpack-subscriptions',
        '.fh-ft-cta',

        // Social share
        '.sharethis-inline-share-buttons',
        '[class*="sharethis"]',

        // Rating widgets
        '.rmp-widgets-container',
        '[class*="rmp-"]',

        // Footer
        '.site-footer', '.footer-bar',
        '.fh-ft-main', '.fh-ft-bottom',

        // Sidebar
        '.widget-area', '.sidebar',

        // Related posts
        '.jp-relatedposts',
        '[class*="related"]',

        // Cookie notices
        '[class*="cookie"]',
        '[id*="cookie"]',

        // Code blocks with ads
        '.code-block-12', '.code-block-13',
        '.code-block-14', '.code-block-15',
    ];

    let count = 0;
    removeSelectors.forEach(sel => {
        document.querySelectorAll(sel).forEach(el => {
            el.remove();
            count++;
        });
    });

    // Hide sticky header clutter
    document.querySelectorAll('.auto-hide-sticky').forEach(el => {
        el.style.position = 'relative';
    });

    console.log(`%c✅ Cleaned ${count} elements from page`,
        'color:#2ecc71;font-size:14px;font-weight:bold');
})();
```

---

### Script 4 — Block AdSense Script Loading
**Purpose:** Prevents AdSense from loading at all
**Run on:** Before page loads (bookmark trick)
**Note:** Add as a bookmarklet for best effect

```javascript
javascript:(function(){
    // Override adsbygoogle push
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.push = function() {
        console.log('%c🚫 Ad blocked', 'color:red');
    };

    // Block googletag
    window.googletag = window.googletag || {};
    window.googletag.cmd = window.googletag.cmd || [];
    window.googletag.defineSlot = () => ({
        addService: () => ({}) 
    });
    window.googletag.display = () => {};
    window.googletag.pubads = () => ({
        enableSingleRequest: () => {},
        collapseEmptyDivs: () => {},
        enableLazyLoad: () => {},
        addEventListener: () => {},
    });

    console.log('%c🚫 AdSense scripts blocked',
        'color:#e74c3c;font-size:14px;font-weight:bold');
})();
```

---

### Script 5 — Full Page Cleanup + Dark Mode
**Purpose:** Clean page AND make it dark/readable
**Run on:** Any FreshersHunt job detail page

```javascript
(function darkClean() {
    // Remove ads
    ['.adsbygoogle','ins','[data-ad-slot]','.code-block',
     '.telegramim_button','.whatsapp_button',
     '.rmp-widgets-container','.sharethis-inline-share-buttons',
     '.jp-relatedposts','.site-footer','.widget-area',
     '.footer-bar','.fh-ft-cta','.fh-ft-main',
     '.jetpack-subscribe-floating-button'
    ].forEach(sel => {
        document.querySelectorAll(sel).forEach(e => e.remove());
    });

    // Dark mode styles
    const style = document.createElement('style');
    style.innerHTML = `
        body, .inside-article, .entry-content {
            background: #0d0f1a !important;
            color: #ddd !important;
        }
        h1, h2, h3, h4 {
            color: #2ecc71 !important;
        }
        a { color: #5dade2 !important; }
        table {
            background: #13162a !important;
            border-color: #2c3e50 !important;
        }
        td, th {
            color: #ddd !important;
            border-color: #2c3e50 !important;
            padding: 10px !important;
        }
        tr:nth-child(even) td {
            background: #1a1d2e !important;
        }
        .site-header, .main-navigation {
            background: #13162a !important;
        }
        .inside-navigation {
            background: #13162a !important;
        }
        p, li { color: #ccc !important; line-height: 1.8 !important; }
        strong { color: #fff !important; }
        .entry-title { color: #2ecc71 !important; }
    `;
    document.head.appendChild(style);

    console.log('%c✅ Dark clean mode applied',
        'color:#2ecc71;font-size:14px;font-weight:bold');
})();
```

---

### Script 6 — Auto Apply Link Extractor
**Purpose:** Find and highlight the apply button
**Run on:** Any FreshersHunt job detail page

```javascript
(function findApplyLink() {
    const applyLink = Array.from(document.querySelectorAll('a'))
        .find(a =>
            a.innerText.trim().toLowerCase().includes('apply now') &&
            !a.href.includes('freshershunt.in')
        );

    if (applyLink) {
        // Highlight it
        applyLink.style.cssText = `
            background: #2ecc71 !important;
            color: #000 !important;
            padding: 14px 28px !important;
            border-radius: 8px !important;
            font-size: 16px !important;
            font-weight: bold !important;
            display: inline-block !important;
            box-shadow: 0 4px 20px rgba(46,204,113,0.5) !important;
            animation: pulse 1.5s infinite !important;
        `;

        // Add pulse animation
        const style = document.createElement('style');
        style.innerHTML = `
            @keyframes pulse {
                0%   { box-shadow: 0 0 0 0 rgba(46,204,113,0.6); }
                70%  { box-shadow: 0 0 0 14px rgba(46,204,113,0); }
                100% { box-shadow: 0 0 0 0 rgba(46,204,113,0); }
            }
        `;
        document.head.appendChild(style);

        // Scroll to it
        applyLink.scrollIntoView({ behavior: 'smooth', block: 'center' });

        console.log(`%c✅ Apply Link Found:`, 'color:#2ecc71;font-weight:bold');
        console.log(applyLink.href);

        // Auto copy
        navigator.clipboard.writeText(applyLink.href).then(() => {
            console.log('%c📋 Copied to clipboard!', 'color:#f39c12;font-weight:bold');
        });
    } else {
        console.log('%c❌ No direct apply link found on this page',
            'color:#e74c3c;font-weight:bold');
    }
})();
```

---

## 🚀 Quick Usage

### In Browser Console
```
1. Open freshershunt.in
2. Press F12
3. Click Console tab
4. Paste any script above
5. Press Enter
```

### As Bookmarklet
```
1. Copy any script
2. Right click bookmark bar → Add page
3. In URL field paste: javascript:(function(){...})();
4. Click the bookmark on any FreshersHunt page
```

---

## 📌 Recommended Order

```
When visiting a job page:
1. Run Script 3 (Clean page)
2. Run Script 2 (Block future ads)
3. Run Script 6 (Find apply link)

When scraping:
1. Run Script 3 (Clean before scan)
2. Run the main scraper script
```

---

## ⚠️ Notes

```
- Scripts are for personal use only
- Run in console — no install needed
- Work on Chrome, Edge, Firefox
- Effects reset on page refresh
- Script 2 runs continuously until refresh
```

---

## 🔗 Related

```
Main Extension : freshershunt_scraper/
Target Site    : https://freshershunt.in
```
```