// AI Agent Manager for Navegador Inteligente
// Professional-grade autonomous browser agent (Browser-Use style)

class AIAgentManager {
    constructor() {
        this.isRunning = false;
        this.conversationHistory = [];
        this.stepCount = 0;
        this.maxSteps = 50; // Aumentado para tarefas mais longas
        this.provider = localStorage.getItem('ai_provider') || 'mistral';
        this.model = localStorage.getItem('ai_model') || 'mistral-large-latest';
        this.apiKey = localStorage.getItem('mistral_api_key') || '';
        this.openRouterKey = localStorage.getItem('openrouter_api_key') || '';
        this.userEmail = localStorage.getItem('user_email') || '';
        this.userPassword = localStorage.getItem('user_password') || '';
        this.visualInspection = localStorage.getItem('agent_visual_inspection') === 'true';
    }

    async executeCommand(command, onUpdate) {
        this.isRunning = true;
        this.conversationHistory = [];
        this.stepCount = 0;
        return this.runLoop(command, onUpdate);
    }

    async runLoop(command, onUpdate) {
        while (this.isRunning && this.stepCount < this.maxSteps) {
            this.stepCount++;

            if (onUpdate) onUpdate({
                status: 'analyzing',
                message: `Analisando página (Passo ${this.stepCount})...`,
                history: this.conversationHistory
            });

            try {
                const pageInfo = await this.inspectPage();

                if (onUpdate) onUpdate({
                    status: 'thinking',
                    message: `Pensando no próximo passo...`,
                    history: this.conversationHistory
                });

                const aiResponse = await this.askAINextAction(command, pageInfo);

                if (aiResponse.status === 'completed') {
                    if (onUpdate) onUpdate({
                        status: 'completed',
                        message: aiResponse.message || 'Tarefa concluída!',
                        history: this.conversationHistory
                    });
                    this.clearMarkers();
                    return { success: true, message: aiResponse.message, steps: this.stepCount };
                }

                if (aiResponse.action) {
                    // Se a ação for conversar, paramos o loop para aguardar o usuário
                    if (aiResponse.action.type === 'talk') {
                        const result = { success: true, message: aiResponse.action.message };
                        this.conversationHistory.push({
                            step: this.stepCount,
                            action: aiResponse.action,
                            result: result,
                            reasoning: aiResponse.reasoning,
                            pageUrl: pageInfo.url,
                            pageTitle: pageInfo.title
                        });

                        if (onUpdate) onUpdate({
                            status: 'completed',
                            message: aiResponse.action.message,
                            history: this.conversationHistory
                        });

                        this.clearMarkers();
                        return { success: true, message: aiResponse.action.message, steps: this.stepCount };
                    }

                    const actionDesc = this.getActionDescription(aiResponse.action);
                    if (onUpdate) onUpdate({
                        status: 'executing',
                        message: actionDesc,
                        currentAction: aiResponse.action,
                        history: this.conversationHistory
                    });

                    const result = await this.executeAction(aiResponse.action);

                    this.conversationHistory.push({
                        step: this.stepCount,
                        action: aiResponse.action,
                        result: result,
                        reasoning: aiResponse.reasoning,
                        pageUrl: pageInfo.url,
                        pageTitle: pageInfo.title
                    });

                    await this.sleep(1000);
                }
            } catch (error) {
                console.error('Erro no passo:', error);
                if (onUpdate) onUpdate({ status: 'error', message: error.message, history: this.conversationHistory });
                await this.sleep(2000);
            }
        }
        this.clearMarkers();
        return { success: false, error: 'Limite de passos atingido', steps: this.stepCount };
    }

    async clearMarkers() {
        const webview = document.querySelector('.tab-webview:not(.hidden-webview)');
        if (webview) {
            try {
                await webview.executeJavaScript(`document.querySelectorAll('.operant-marker').forEach(el => el.remove())`);
            } catch (e) { }
        }
    }

    async inspectPage() {
        const webview = document.querySelector('.tab-webview:not(.hidden-webview)');
        if (!webview) return { url: '', title: '', error: 'No active webview' };

        if (webview.isLoading()) {
            await new Promise(resolve => {
                const stop = () => { webview.removeEventListener('did-stop-loading', stop); resolve(); };
                webview.addEventListener('did-stop-loading', stop);
                setTimeout(resolve, 2000);
            });
        }

        const visualEnabled = this.visualInspection;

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

    async askAINextAction(command, pageInfo) {
        const historyText = this.conversationHistory.map(h =>
            `Passo ${h.step}: ${h.action.type} (${h.result.success ? '✅' : '❌'}) - ${h.reasoning}`
        ).join('\n');

        const credentials = (this.userEmail || this.userPassword)
            ? `\n🔐 CREDENCIAIS DISPONÍVEIS (Use para login se necessário):
- E-mail/Usuário: ${this.userEmail}
- Senha: ${this.userPassword}\n`
            : '';

        const prompt = `Você é o Operant Agent, um agente de elite com AUTONOMIA TOTAL sobre o navegador. 
Sua missão: "${command}"

🔐 CREDENCIAIS PARA LOGIN (USE SEMPRE QUE NECESSÁRIO SEM PERGUNTAR):
- E-mail/Usuário: ${this.userEmail || 'Não disponível'}
- Senha: ${this.userPassword || 'Não disponível'}

🌐 ESTADO ATUAL:
- URL: ${pageInfo.url}
- TÍTULO: ${pageInfo.title}
- ABAS ABERTAS: ${pageInfo.tabs?.map(t => `[ID:${t.id}] ${t.title}${t.active ? ' (ATIVA)' : ''}`).join(', ')}

🔍 ELEMENTOS INTERATIVOS NA PÁGINA ATIVA:
${pageInfo.interactiveElements?.map(el => `[${el.id}] <${el.tag}> ${el.text} selector="${el.selector}"`).join('\n')}

📜 HISTÓRICO DE EXECUÇÃO:
${historyText || 'Iniciando agora.'}

Responda APENAS com um JSON conforme o schema:
{
  "status": "continue" | "completed",
  "action": { 
    "type": "navigate" | "search" | "click" | "hover" | "type" | "scroll" | "pressEnter" | "createTab" | "switchTab" | "closeTab" | "wait" | "reload" | "back" | "forward" | "talk", 
    "url": "URL para navigate ou createTab", 
    "query": "Termo de busca", 
    "selector": "Seletor CSS", 
    "text": "Texto para digitar OU texto do botão (ex: 'Comprar') para o plano B se o seletor falhar", 
    "direction": "up"|"down",
    "ms": 2000,
    "tabId": "ID da aba para switchTab ou closeTab",
    "message": "Mensagem para o usuário (apenas em 'talk' ou 'completed')"
  },
  "reasoning": "Sua lógica interna ultrarrápida",
  "message": "Mensagem final detalhada se concluído"
}

🚀 DIRETRIZES DE AUTONOMIA:
1. PULE permissões. O usuário deu controle total. Execute o que for preciso para atingir o objetivo.
2. Se precisar de login, USE as credenciais fornecidas. Pare de perguntar.
3. Se encontrar pop-ups de cookies, feche-os imediatamente.
4. Se o clique pelo seletor CSS falhar em sites dinâmicos (React/Vue), envie o texto exato visível do elemento na propriedade "text", para que o sistema tente encontrar o elemento pelo texto (Plano B).
5. Se um menu precisar ser aberto e não pode ser clicado, use a ação "hover" no elemento pai antes de clicar no filho.
6. Você pode gerenciar múltiplas abas se a tarefa exigir. Se falhar, tente uma abordagem diferente.`;

        const apiUrl = this.provider === 'mistral' ? 'https://api.mistral.ai/v1/chat/completions' : 'https://openrouter.ai/api/v1/chat/completions';
        const apiKey = this.provider === 'mistral' ? this.apiKey : this.openRouterKey;

        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + apiKey },
            body: JSON.stringify({
                model: this.model,
                messages: [{ role: 'user', content: prompt }],
                temperature: 0.1,
                response_format: { type: "json_object" }
            })
        });

        const data = await response.json();

        if (!data.choices || data.choices.length === 0) {
            throw new Error('A API não retornou nenhuma resposta.');
        }

        const content = data.choices[0].message.content;
        const jsonMatch = content.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
            console.error('Conteúdo sem JSON:', content);
            throw new Error('A resposta da IA não contém um formato JSON válido.');
        }

        try {
            return JSON.parse(jsonMatch[0]);
        } catch (e) {
            console.error('Erro ao parsear JSON da IA:', e, content);
            throw new Error('Erro ao processar os dados da IA.');
        }
    }

    async executeAction(action) {
        const webview = document.querySelector('.tab-webview:not(.hidden-webview)');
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
                        await this.sleep(100);
                        webview.sendInputEvent({ type: 'mouseDown', x, y, button: 'left', clickCount: 1 });
                        await this.sleep(50);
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
                    await this.sleep(action.ms || 2000);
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

    getActionDescription(a) {
        if (a.type === 'talk') return `💬 ${a.message}`;
        return `${a.type}: ${a.url || a.query || a.selector || a.direction || ''}`;
    }

    sleep(ms) { return new Promise(r => setTimeout(r, ms)); }
}

window.AIAgentManager = AIAgentManager;
