function translateInit() {
    // 1. Register global callback for Google Translate
    window.googleTranslateElementInit = function () {
        new google.translate.TranslateElement({
            pageLanguage: 'id',
            includedLanguages: 'en,ms,ar,ja,ko,zh-CN,zh-TW,fr,de',
            layout: google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false
        }, 'google_translate_element');
    };

    // 2. Helper to fix styling for elements and Google iframes
    function fixSkipTranslate(el) {
        if (!el) return;
        
        // Fix for the container DIV injected by Google
        if (el.tagName === "DIV" && el.classList?.contains("skiptranslate")) {
            el.style.setProperty("position", "relative", "important");
            el.style.setProperty("top", "auto", "important");
            el.style.setProperty("width", "100%", "important");
            el.style.setProperty("z-index", "auto", "important");
            el.style.setProperty("box-shadow", "none", "important");
        }
        
        // Fix for the Google Translate widget IFRAME (might not have .skiptranslate)
        if (el.tagName === "IFRAME" && (el.classList?.contains("skiptranslate") || el.src?.includes("translate_a"))) {
            el.style.setProperty("position", "absolute", "important");
            el.style.setProperty("width", "100%", "important");
            el.style.setProperty("z-index", "9999", "important");
            el.style.setProperty("box-shadow", "none", "important");
            hideLogoInIframe(el);
        }
    }

    // 2a. Logo "Google Terjemahan" ada di dalam dokumen iframe top bar, bukan di dokumen halaman.
    // Inject style ke contentDocument iframe (same-origin) supaya logo/link tersembunyi.
    function hideLogoInIframe(frame) {
        if (!frame || frame.tagName !== "IFRAME") return;
        const apply = () => {
            try {
                const doc = frame.contentDocument;
                if (!doc || !doc.documentElement) return;
                if (doc.getElementById("gt-hide-logo-style")) return;
                const style = doc.createElement("style");
                style.id = "gt-hide-logo-style";
                style.textContent = [
                    'a[href*="translate.google.com"]',
                    'img[src*="googlelogo"]',
                    'img[alt="Google Terjemahan"]'
                ].join(", ") + " { display: none !important; }";
                (doc.head || doc.documentElement).appendChild(style);
            } catch (e) {
                // iframe cross-origin: tidak bisa diakses dari sini
            }
        };

        apply();
        if (frame.dataset.gtLogoGuard === "1") return;
        frame.dataset.gtLogoGuard = "1";
        frame.addEventListener("load", apply);
        try {
            const doc = frame.contentDocument;
            if (doc) {
                if (doc.readyState === "loading") {
                    doc.addEventListener("DOMContentLoaded", apply, { once: true });
                }
                if (doc.documentElement) {
                    new MutationObserver(apply).observe(doc.documentElement, { childList: true, subtree: true });
                }
            }
        } catch (e) {}
    }

    // 2b. Add tooltip/label to the icon-only translate button
    function decorateWidget() {
        const link = document.querySelector('#google_translate_element .goog-te-gadget-simple a')
            || document.querySelector('#google_translate_element a');
        if (link && !link.dataset.labeled) {
            link.dataset.labeled = '1';
            link.title = 'Pilih bahasa';
            link.setAttribute('aria-label', 'Pilih bahasa');
        }
    }

    // 2c. Hilangkan box-shadow top bar Google Translate tanpa bergantung nama class
    function stripBannerShadow() {
        if (!document.body) return;
        const vw = document.documentElement.clientWidth || window.innerWidth;
        const candidates = [];
        for (const el of document.body.children) {
            if (el.tagName === 'DIV') candidates.push(el);
            for (const child of el.children ?? []) {
                if (child.tagName === 'DIV') candidates.push(child);
            }
        }
        for (const el of candidates) {
            const cs = getComputedStyle(el);
            // Top bar Google: fixed, menempel kiri-atas, selebar viewport, z-index sangat tinggi
            if (cs.position !== 'fixed') continue;
            if (Math.abs(parseFloat(cs.top) || 0) > 1) continue;
            if (Math.abs(parseFloat(cs.left) || 0) > 1) continue;
            if (Math.abs(el.getBoundingClientRect().width - vw) > 2) continue;
            if ((parseInt(cs.zIndex, 10) || 0) < 1000000) continue;
            el.style.setProperty('box-shadow', 'none', 'important');
            el.querySelectorAll('*').forEach(n => {
                if (n.style) n.style.setProperty('box-shadow', 'none', 'important');
            });
        }
    }

    // 3. Run MutationObserver to handle dynamically loaded elements
    const observer = new MutationObserver(mutations => {
        for (const mutation of mutations) {
            for (const node of mutation.addedNodes) {
                if (node.nodeType !== 1) continue;

                // Check the node itself
                fixSkipTranslate(node);

                // Check descendants
                node.querySelectorAll?.('.skiptranslate, iframe').forEach(fixSkipTranslate);
            }
        }

        decorateWidget();
        stripBannerShadow();
    });

    // Start observing early
    observer.observe(document.body || document.documentElement, { 
        childList: true, 
        subtree: true 
    });

    // Apply to existing elements
    document.querySelectorAll('.skiptranslate, iframe').forEach(fixSkipTranslate);
    decorateWidget();
    stripBannerShadow();

    // 4. Load external Google Translate script if missing
    if (!document.getElementById('google-translate-script')) {
        const gtScript = document.createElement('script');
        gtScript.id = 'google-translate-script';
        gtScript.async = true; // Ensure asynchronous loading
        gtScript.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
        (document.body || document.head).appendChild(gtScript);
    }
}