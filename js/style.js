function openCenteredWindow(url) {
    const width = 480;
    const height = 720;
    const screenWidth = window.screen.width;
    const screenHeight = window.screen.height;
    const left = (screenWidth - width) / 2;
    const top = (screenHeight - height) / 2;
    window.open(
        url,
        '_blank',
        `width=${width},height=${height},top=${top},left=${left},resizable=yes,scrollbars=yes`
    );
}

function initPopup() {
    document.querySelectorAll(".open-popup").forEach(btn => {
        btn.addEventListener("click", e => {
            e.preventDefault();
            const url = btn.getAttribute("data-url") || btn.getAttribute("href");
            if (url) openCenteredWindow(url);
        });
    });
}

// Pasang Viewer.js pada setiap gambar berkelas .viewerjs agar bisa diperbesar.
function initViewerImages() {
    if (typeof Viewer === 'undefined') return;

    document.querySelectorAll(".viewerjs").forEach(image => {
        new Viewer(image, {
            navbar: false,
            toolbar: false,
            title: false,
            tooltip: false
        });
    });
}

// Inisialisasi Bootstrap tooltip, termasuk elemen dari komponen yang dimuat dinamis (components/*.html)
function initTooltips(scope) {
    if (!window.bootstrap || !window.bootstrap.Tooltip) return;

    const root = scope || document;
    const elements = [];

    if (root.matches && root.matches('[data-bs-toggle="tooltip"]')) {
        elements.push(root);
    }
    if (root.querySelectorAll) {
        elements.push(...root.querySelectorAll('[data-bs-toggle="tooltip"]'));
    }

    elements.forEach(el => {
        if (!window.bootstrap.Tooltip.getInstance(el)) {
            new window.bootstrap.Tooltip(el);
        }
    });
}

function observeDynamicTooltips() {
    initTooltips(document);

    if (!window.MutationObserver) return;

    const target = document.body || document.documentElement;
    const observer = new MutationObserver(mutations => {
        mutations.forEach(mutation => {
            mutation.addedNodes.forEach(node => {
                if (node.nodeType === 1) initTooltips(node);
            });
        });
    });

    observer.observe(target, { childList: true, subtree: true });
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', observeDynamicTooltips);
} else {
    observeDynamicTooltips();
}
