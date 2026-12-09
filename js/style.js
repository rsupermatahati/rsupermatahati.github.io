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
