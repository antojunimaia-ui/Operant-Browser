import { state } from './shared.js';

export function updateNavButtons() {
    const backBtn = document.getElementById('back-btn');
    const forwardBtn = document.getElementById('forward-btn');

    if (!state.activeWebview) return;
    try {
        const canBack = typeof state.activeWebview.canGoBack === 'function' ? state.activeWebview.canGoBack() : false;
        const canForward = typeof state.activeWebview.canGoForward === 'function' ? state.activeWebview.canGoForward() : false;
        backBtn.style.opacity = canBack ? '1' : '0.4';
        forwardBtn.style.opacity = canForward ? '1' : '0.4';
    } catch (e) {
        backBtn.style.opacity = '0.4';
        forwardBtn.style.opacity = '0.4';
    }
}

function formatURL(url) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }
    if (url.includes('.') && !url.includes(' ')) {
        return 'https://' + url;
    }
    return 'https://www.google.com/search?q=' + encodeURIComponent(url);
}

export function initNavigation() {
    const urlInput = document.getElementById('url-input');
    const backBtn = document.getElementById('back-btn');
    const forwardBtn = document.getElementById('forward-btn');
    const reloadBtn = document.getElementById('reload-btn');

    urlInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            const url = formatURL(urlInput.value);
            if (state.activeWebview) state.activeWebview.src = url;
            urlInput.blur();
        }
    });

    backBtn.addEventListener('click', () => {
        if (state.activeWebview && state.activeWebview.canGoBack()) {
            state.activeWebview.goBack();
        }
    });

    forwardBtn.addEventListener('click', () => {
        if (state.activeWebview && state.activeWebview.canGoForward()) {
            state.activeWebview.goForward();
        }
    });

    reloadBtn.addEventListener('click', () => {
        if (!state.activeWebview) return;
        if (state.activeWebview.isLoading()) {
            state.activeWebview.stop();
        } else {
            state.activeWebview.reload();
        }
    });
}
