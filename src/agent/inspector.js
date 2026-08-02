// Inspector Module - Page inspection logic extracted from AIAgentManager

/**
 * Clear all operant markers from the active webview
 * @param {Electron.WebviewTag} webview - The active webview element
 */
export async function clearMarkers(webview) {
    if (webview) {
        try {
            await webview.executeJavaScript(`document.querySelectorAll('.operant-marker').forEach(el => el.remove())`);
        } catch (e) { }
    }
}

/**
 * Inspect the current page in the webview, identifying interactive elements
 * @param {Electron.WebviewTag} webview - The active webview element
 * @param {boolean} visualEnabled - Whether to show visual markers on elements
 * @returns {Object} Page info including URL, title, summary, interactive elements, and tabs
 */
export async function inspectPage(webview, visualEnabled) {
    if (!webview) return { url: '', title: '', error: 'No active webview' };

    if (webview.isLoading()) {
        await new Promise(resolve => {
            const stop = () => { webview.removeEventListener('did-stop-loading', stop); resolve(); };
            webview.addEventListener('did-stop-loading', stop);
            setTimeout(resolve, 2000);
        });
    }

    const script = `
            (() => {
                try {
                    // Reset existing IDs and markers
                    document.querySelectorAll('[data-operant-id]').forEach(el => el.removeAttribute('data-operant-id'));
                    document.querySelectorAll('.operant-marker').forEach(el => el.remove());

                    const isVisible = (el) => {
                        const rect = el.getBoundingClientRect();
                        return rect.width > 0 && rect.height > 0 && 
                               rect.top >= 0 && rect.top <= window.innerHeight &&
                               rect.left >= 0 && rect.left <= window.innerWidth &&
                               window.getComputedStyle(el).visibility !== 'hidden' &&
                               window.getComputedStyle(el).display !== 'none';
                    };

                    const interactiveSelectors = [
                        'a', 'button', 'input', 'select', 'textarea', 
                        '[role="button"]', '[role="link"]', '[role="checkbox"]', 
                        '[role="tab"]', '[role="textbox"]', '[onclick]', '[contenteditable="true"]'
                    ];

                    const elements = Array.from(document.querySelectorAll(interactiveSelectors.join(',')))
                        .filter(isVisible)
                        .slice(0, 80);

                    const interactiveItems = elements.map((el, index) => {
                        const id = index + 1;
                        el.setAttribute('data-operant-id', id);
                        const rect = el.getBoundingClientRect();

                        if (${visualEnabled}) {
                            const marker = document.createElement('div');
                            marker.className = 'operant-marker';
                            Object.assign(marker.style, {
                                position: 'fixed',
                                left: rect.left + 'px',
                                top: rect.top + 'px',
                                width: rect.width + 'px',
                                height: rect.height + 'px',
                                border: '1px solid #38bdf8',
                                backgroundColor: 'rgba(56, 189, 248, 0.1)',
                                pointerEvents: 'none',
                                zIndex: '2147483647',
                                borderRadius: '2px',
                                boxSizing: 'border-box'
                            });

                            const label = document.createElement('div');
                            label.innerText = id;
                            Object.assign(label.style, {
                                position: 'absolute',
                                top: '-10px',
                                left: '-10px',
                                background: '#38bdf8',
                                color: 'black',
                                fontSize: '10px',
                                padding: '1px 5px',
                                borderRadius: '4px',
                                fontWeight: 'bold',
                                boxShadow: '0 2px 4px rgba(0,0,0,0.5)'
                            });
                            marker.appendChild(label);
                            document.body.appendChild(marker);
                        }

                        return {
                            id: id,
                            tag: el.tagName.toLowerCase(),
                            role: el.getAttribute('role') || el.type || el.tagName.toLowerCase(),
                            text: (el.innerText || el.value || el.placeholder || el.getAttribute('aria-label') || '').trim().substring(0, 80),
                            selector: '[data-operant-id="' + id + '"]'
                        };
                    });

                    const getSummary = () => {
                        return Array.from(document.querySelectorAll('h1, h2, p'))
                            .filter(isVisible)
                            .slice(0, 10)
                            .map(el => el.innerText.trim().substring(0, 100))
                            .join('|');
                    };

                    return JSON.stringify({
                        url: window.location.href,
                        title: document.title,
                        summary: getSummary(),
                        interactiveElements: interactiveItems,
                        viewport: { width: window.innerWidth, height: window.innerHeight },
                        tabs: window.getTabs ? window.getTabs() : []
                    });
                } catch (e) { return JSON.stringify({ error: e.message }); }
            })()
        `;

    try {
        const resultString = await webview.executeJavaScript(script);
        return JSON.parse(resultString);
    } catch (error) {
        return { url: webview.getURL(), title: 'Error', error: error.message };
    }
}
