// Actions Module - Action execution logic extracted from AIAgentManager

/**
 * Sleep for a given number of milliseconds
 * @param {number} ms - Milliseconds to sleep
 * @returns {Promise<void>}
 */
export function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

/**
 * Get a human-readable description of an action
 * @param {Object} action - The action object with type and parameters
 * @returns {string} Description of the action
 */
export function getActionDescription(a) {
    if (a.type === 'talk') return `💬 ${a.message}`;
    return `${a.type}: ${a.url || a.query || a.selector || a.direction || ''}`;
}

/**
 * Execute a browser action in the webview
 * @param {Electron.WebviewTag} webview - The active webview element
 * @param {Object} action - The action to execute
 * @param {Function} sleepFn - Sleep function to use for delays
 * @returns {Object} Result with success status and message
 */
export async function executeAction(webview, action, sleepFn) {
    if (!webview) return { success: false, message: 'Webview não encontrada' };

    try {
        const type = action.type.toLowerCase();
        switch (type) {
            case 'navigate':
                webview.src = action.url.startsWith('http') ? action.url : 'https://' + action.url;
                return { success: true, message: 'Navegando' };
            case 'search':
                await webview.executeJavaScript(`(() => {
                    const i = document.querySelector('input[name="q"], input#search, input[type="search"], input.gLFyf');
                    if (i) { 
                        i.focus();
                        i.value = ${JSON.stringify(action.query)}; 
                        i.dispatchEvent(new Event('input', { bubbles: true }));
                        i.dispatchEvent(new Event('change', { bubbles: true }));
                        const ev = (t) => new KeyboardEvent(t, {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true, cancelable:true});
                        i.dispatchEvent(ev('keydown'));
                        i.dispatchEvent(ev('keypress'));
                        i.dispatchEvent(ev('keyup'));
                        if (i.form) i.form.submit();
                        return "OK"; 
                    }
                    return "Não encontrado";
                })()`);
                return { success: true, message: 'Buscando' };
            case 'click':
                const cRectStr = await webview.executeJavaScript(`(() => {
                    let el = document.querySelector(${JSON.stringify(action.selector)});
                    
                    // Plano B: Busca heurística por texto se o seletor falhar (muito comum em React/Vue)
                    if (!el && ${JSON.stringify(action.text || '')}) {
                        const expectedText = ${JSON.stringify((action.text || '').trim().toLowerCase())};
                        const possibleElements = Array.from(document.querySelectorAll('a, button, [role="button"], [role="link"], li, span'));
                        
                        el = possibleElements.find(e => e.innerText && e.innerText.trim().toLowerCase() === expectedText);
                        if (!el) {
                            el = possibleElements.find(e => e.innerText && e.innerText.toLowerCase().includes(expectedText));
                        }
                    }

                    if (el) { 
                        // Força a rolagem imediata para calcular a coordenada correta exata do viewport
                        el.scrollIntoView({block:'center', behavior: 'instant'}); 
                        const rect = el.getBoundingClientRect();
                        const usedFallback = el !== document.querySelector(${JSON.stringify(action.selector)});
                        
                        return JSON.stringify({ 
                            found: true, 
                            x: rect.left + (rect.width / 2), 
                            y: rect.top + (rect.height / 2),
                            fallback: usedFallback
                        });
                    }
                    return JSON.stringify({ found: false });
                })()`);

                const cData = JSON.parse(cRectStr);
                if (cData.found) {
                    const x = Math.round(cData.x);
                    const y = Math.round(cData.y);

                    // Interação Física Nativa (Electron sendInputEvent) - Simula o hardware do usuário real
                    webview.sendInputEvent({ type: 'mouseMove', x, y });
                    await sleepFn(100);
                    webview.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
                    await sleepFn(50);
                    webview.sendInputEvent({ type: 'mouseUp', x, y, button: 'left', clickCount: 1 });

                    return { success: true, message: "OK (Clique Físico Nativo)" + (cData.fallback ? " (Fallback por texto aplicado)" : "") };
                }
                return { success: false, message: "Não encontrado pelo seletor nem pelo texto" };

            case 'hover':
                const hRectStr = await webview.executeJavaScript(`(() => {
                    let el = document.querySelector(${JSON.stringify(action.selector)});
                    
                    // Heurística de fallback em texto para hover
                    if (!el && ${JSON.stringify(action.text || '')}) {
                        const expectedText = ${JSON.stringify((action.text || '').trim().toLowerCase())};
                        const possibleElements = Array.from(document.querySelectorAll('a, button, [role="menuitem"], li, div, span'));
                        el = possibleElements.find(e => e.innerText && e.innerText.trim().toLowerCase() === expectedText);
                    }

                    if (el) {
                        el.scrollIntoView({block:'center', behavior: 'instant'});
                        const rect = el.getBoundingClientRect();
                        return JSON.stringify({ 
                            found: true, 
                            x: rect.left + (rect.width / 2), 
                            y: rect.top + (rect.height / 2)
                        });
                    }
                    return JSON.stringify({ found: false });
                })()`);

                const hData = JSON.parse(hRectStr);
                if (hData.found) {
                    const x = Math.round(hData.x);
                    const y = Math.round(hData.y);

                    // Move cursor nativo até o elemento (Hover físico)
                    webview.sendInputEvent({ type: 'mouseMove', x, y });
                    return { success: true, message: "OK (Hover Físico Nativo)" };
                }
                return { success: false, message: "Elemento não encontrado para realizar o Hover" };
            case 'type':
                const tRes = await webview.executeJavaScript(`(() => {
                    let el = document.querySelector(${JSON.stringify(action.selector)});
                    
                    // Fallback heurístico para achar inputs por nome/placeholder caso seletor falhe
                    if (!el && ${JSON.stringify(action.text || '')}) {
                        const expectedText = ${JSON.stringify((action.text || '').trim().toLowerCase())};
                        const possibleElements = Array.from(document.querySelectorAll('input, textarea, [contenteditable="true"]'));
                        el = possibleElements.find(e => (e.placeholder && e.placeholder.toLowerCase().includes(expectedText)) || 
                                                       (e.getAttribute('aria-label') && e.getAttribute('aria-label').toLowerCase().includes(expectedText)));
                    }

                    if (el) { 
                        el.focus(); 
                        
                        // Bypass do setter nativo (importante para React/Vue/Google que "sequestram" o .value)
                        const nativeInputSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value')?.set;
                        const nativeTextAreaSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
                        
                        if (el.tagName === 'INPUT' && nativeInputSetter) {
                            nativeInputSetter.call(el, ${JSON.stringify(action.text)});
                        } else if (el.tagName === 'TEXTAREA' && nativeTextAreaSetter) {
                            nativeTextAreaSetter.call(el, ${JSON.stringify(action.text)});
                        } else {
                            el.value = ${JSON.stringify(action.text)};
                        }
                        
                        // Dispara input e change para v-model / onChange notarem a mundança
                        el.dispatchEvent(new Event('input', {bubbles:true})); 
                        el.dispatchEvent(new Event('change', {bubbles:true})); 
                        
                        return "OK" + (el !== document.querySelector(${JSON.stringify(action.selector)}) ? " (Fallback aplicado)" : ""); 
                    }
                    return "Não encontrado";
                })()`);
                return { success: tRes.startsWith("OK"), message: tRes };
            case 'scroll':
                await webview.executeJavaScript(`window.scrollBy({ top: ${action.direction === 'down' ? 600 : -600}, left: 0, behavior: 'smooth' })`);
                return { success: true };
            case 'pressenter':
                await webview.executeJavaScript(`(() => {
                    const el = document.activeElement || document.body;
                    
                    // Prioriza submeter o form real do input ativo, muito mais assertivo que evento sintético
                    if (el && el.form) {
                        if (typeof el.form.requestSubmit === 'function') {
                            el.form.requestSubmit();
                        } else {
                            el.form.submit();
                        }
                    } else {
                        const ev = (t) => new KeyboardEvent(t, {key:'Enter', code:'Enter', keyCode:13, which:13, bubbles:true, cancelable:true});
                        el.dispatchEvent(ev('keydown'));
                        el.dispatchEvent(ev('keypress'));
                        el.dispatchEvent(ev('keyup'));
                    }
                })()`);
                return { success: true };
            case 'createtab':
                window.createNewTab(action.url || 'https://www.google.com');
                return { success: true, message: 'Nova aba criada' };
            case 'switchtab':
                window.switchTab(parseInt(action.tabId));
                return { success: true, message: `Mudou para aba ${action.tabId}` };
            case 'closetab':
                window.closeTab(parseInt(action.tabId));
                return { success: true, message: `Fechou aba ${action.tabId}` };
            case 'wait':
                await sleepFn(action.ms || 2000);
                return { success: true, message: `Aguardou ${action.ms || 2000}ms` };
            case 'reload':
                webview.reload();
                return { success: true };
            case 'back':
                if (webview.canGoBack()) webview.goBack();
                return { success: true };
            case 'forward':
                if (webview.canGoForward()) webview.goForward();
                return { success: true };
            case 'talk':
                return { success: true, message: action.message };
            default: return { success: false, message: 'Ação desconhecida: ' + type };
        }
    } catch (e) { return { success: false, message: e.message }; }
}
