import { state } from './shared.js';
import { updateNavButtons } from './navigation.js';

export function getTabs() {
    return state.tabs.map(t => ({ id: t.id, title: t.title, url: t.url, active: t.active }));
}

function createWebview(tab) {
    const webviewContainer = document.getElementById('webview-container');
    const reloadBtn = document.getElementById('reload-btn');
    const urlInput = document.getElementById('url-input');

    const wv = document.createElement('webview');
    wv.src = tab.url;
    wv.className = 'tab-webview';
    wv.dataset.tabId = tab.id;
    // Essential for persisting site sessions (like Google login inside pages)
    wv.setAttribute('partition', 'persist:main');

    // Attach listeners
    wv.addEventListener('did-start-loading', () => {
        if (tab.active) reloadBtn.innerHTML = '<i class="fas fa-xmark"></i>';
    });

    wv.addEventListener('did-stop-loading', () => {
        tab.url = wv.getURL();
        if (tab.active) {
            reloadBtn.innerHTML = '<i class="fas fa-redo"></i>';
            urlInput.value = tab.url;
            updateNavButtons();
        }
    });

    wv.addEventListener('page-title-updated', (event) => {
        tab.title = event.title;
        renderTabs();
    });

    wv.addEventListener('page-favicon-updated', (event) => {
        if (event.favicons && event.favicons.length > 0) {
            tab.favicon = event.favicons[0];
            renderTabs();
        }
    });

    // Handle new-window (new tab)
    wv.addEventListener('new-window', (e) => {
        createNewTab(e.url);
    });

    webviewContainer.appendChild(wv);
    tab.webview = wv;
}

function createTabElement(tab) {
    const tabEl = document.createElement('div');
    tabEl.className = 'tab ' + (tab.active ? 'active' : '');
    tabEl.dataset.id = tab.id;

    const iconHtml = tab.favicon
        ? '<img src="' + tab.favicon + '" class="tab-favicon" width="16" height="16">'
        : '<i class="fas fa-globe tab-favicon-default"></i>';

    tabEl.innerHTML = `
        <div class="tab-icon-wrapper">${iconHtml}</div>
        <span class="tab-title">${tab.title}</span>
        <i class="fas fa-xmark close-tab"></i>
    `;

    tabEl.addEventListener('click', (e) => {
        if (e.target.classList.contains('close-tab')) {
            closeTab(tab.id);
        } else {
            switchTab(tab.id);
        }
    });

    return tabEl;
}

function renderTabs() {
    const tabsList = document.getElementById('tabs-list');
    tabsList.innerHTML = '';
    state.tabs.forEach(tab => {
        tabsList.appendChild(createTabElement(tab));
    });
}

export function switchTab(id) {
    const urlInput = document.getElementById('url-input');

    state.tabs.forEach(t => {
        t.active = (t.id === id);
        if (t.webview) {
            if (t.active) {
                t.webview.classList.remove('hidden-webview');
                state.activeWebview = t.webview;
                urlInput.value = t.url;
                updateNavButtons();
            } else {
                t.webview.classList.add('hidden-webview');
            }
        }
    });
    renderTabs();
}

export function closeTab(id) {
    if (state.tabs.length === 1) return;
    const index = state.tabs.findIndex(t => t.id === id);
    const tabToDelete = state.tabs[index];

    // Cleanup webview
    if (tabToDelete.webview) {
        tabToDelete.webview.remove();
    }

    const wasActive = tabToDelete.active;
    state.tabs.splice(index, 1);

    if (wasActive) {
        let nextIndex = Math.max(0, index - 1);
        switchTab(state.tabs[nextIndex].id);
    } else {
        renderTabs();
    }
}

export function createNewTab(url = 'https://www.google.com') {
    const newId = Date.now();
    state.tabs.forEach(t => t.active = false);
    const newTab = { id: newId, url: url, title: 'Nova Guia', active: true, favicon: null };
    state.tabs.push(newTab);
    createWebview(newTab);
    switchTab(newId);
}

export function initTabs() {
    const newTabBtn = document.getElementById('new-tab-btn');

    newTabBtn.addEventListener('click', () => createNewTab());

    // Expose globals for preload.js and agent actions.js
    window.createNewTab = createNewTab;
    window.switchTab = switchTab;
    window.closeTab = closeTab;
    window.getTabs = getTabs;
}
