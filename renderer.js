const webviewContainer = document.getElementById('webview-container');
const urlInput = document.getElementById('url-input');
const backBtn = document.getElementById('back-btn');
const forwardBtn = document.getElementById('forward-btn');
const reloadBtn = document.getElementById('reload-btn');

let activeWebview = null;

const tabsList = document.getElementById('tabs-list');
const newTabBtn = document.getElementById('new-tab-btn');
const tabsMenuBtn = document.getElementById('tabs-menu-btn');

// Login Elements
const loginScreen = document.getElementById('login-screen');
const operantEmailInput = document.getElementById('operant-email');
const operantPasswordInput = document.getElementById('operant-password');
const operantLoginBtn = document.getElementById('operant-login-btn');
const skipLoginBtn = document.getElementById('skip-login-btn');
const loadingScreen = document.getElementById('loading-screen');
const appContainer = document.getElementById('app-container');

// Auth UI Toggle Elements
const authBtnText = document.getElementById('auth-btn-text');
const authToggleText = document.getElementById('auth-toggle-text');
const authToggleLink = document.getElementById('auth-toggle-link');

let isSignUpMode = false;

if (authToggleLink) {
    authToggleLink.addEventListener('click', (e) => {
        e.preventDefault();
        isSignUpMode = !isSignUpMode;

        if (isSignUpMode) {
            authBtnText.textContent = 'Criar Operant Account';
            authToggleText.textContent = 'Já tem uma conta?';
            authToggleLink.textContent = 'Fazer login';
        } else {
            authBtnText.textContent = 'Entrar na Operant Account';
            authToggleText.textContent = 'Ainda não tem uma conta?';
            authToggleLink.textContent = 'Criar conta';
        }
    });
}

// Auth Flow Logic
const loggedInView = document.getElementById('logged-in-view');
const loggedOutView = document.getElementById('logged-out-view');
const displayUserEmail = document.getElementById('display-user-email');
const logoutBtn = document.getElementById('logout-btn');
const settingsOperantEmailInput = document.getElementById('settings-operant-email');
const settingsOperantPasswordInput = document.getElementById('settings-operant-password');
const settingsOperantLoginBtn = document.getElementById('settings-operant-login-btn');

function updateAuthStateUI() {
    const userEmail = localStorage.getItem('operant_user_email');
    if (userEmail) {
        if (loggedInView) loggedInView.classList.remove('hidden');
        if (loggedOutView) loggedOutView.classList.add('hidden');
        if (displayUserEmail) displayUserEmail.textContent = userEmail;
    } else {
        if (loggedInView) loggedInView.classList.add('hidden');
        if (loggedOutView) loggedOutView.classList.remove('hidden');
    }
}

function hideLoginShowApp() {
    const email = operantEmailInput.value.trim();
    const password = operantPasswordInput.value.trim();
    const isInfinite = (email === 'loading-infinite' && password === 'loading-infinite');

    loginScreen.style.opacity = '0';
    loginScreen.style.transition = 'opacity 0.5s ease-out';
    
    setTimeout(() => {
        loginScreen.classList.add('hidden');
        
        // Mostrar Loading Screen
        loadingScreen.classList.remove('hidden');
        loadingScreen.style.opacity = '1';
        
        // Se for debug infinito, não agendamos o encerramento do loading
        if (isInfinite) {
            console.log('♾️ Debug: Loading infinito ativado.');
            return;
        }

        // Simular inicialização/carregamento normal
        setTimeout(() => {
            loadingScreen.style.opacity = '0';
            
            setTimeout(() => {
                loadingScreen.classList.add('hidden');
                appContainer.classList.remove('hidden');
                updateAuthStateUI();
            }, 500);
        }, 2500); // Tempo do Loading
        
    }, 500);
}

const operantSessionEmail = localStorage.getItem('operant_user_email');
if (operantSessionEmail) {
    // Mesmo se já logado, podemos mostrar um loading rápido para charme
    loginScreen.classList.add('hidden');
    loadingScreen.classList.remove('hidden');
    setTimeout(() => {
        loadingScreen.classList.add('hidden');
        appContainer.classList.remove('hidden');
        updateAuthStateUI();
    }, 1500);
}

// Função auxiliar para atualizar credenciais da IA
function syncAiCredentials(email, password) {
    if (!email) return;

    // Salvar nas chaves que o Agente IA lê
    localStorage.setItem('user_email', email);
    if (password) localStorage.setItem('user_password', password);

    if (agentManager) {
        agentManager.userEmail = email;
        agentManager.userPassword = password || '';
    }
}

// Visual Inspection Toggle
const visualInspectionToggle = document.getElementById('toggle-visual-inspection');
if (visualInspectionToggle) {
    visualInspectionToggle.checked = localStorage.getItem('agent_visual_inspection') === 'true';
    visualInspectionToggle.addEventListener('change', () => {
        localStorage.setItem('agent_visual_inspection', visualInspectionToggle.checked);
        if (agentManager) {
            agentManager.visualInspection = visualInspectionToggle.checked;
        }
    });
}

operantLoginBtn.addEventListener('click', () => {
    const email = operantEmailInput.value.trim();
    const password = operantPasswordInput.value.trim();

    if (!email || !password) {
        alert('Por favor, preencha todos os campos.');
        return;
    }

    let accounts = JSON.parse(localStorage.getItem('operant_accounts') || '{}');

    if (isSignUpMode) {
        if (accounts[email]) {
            alert('Este e-mail já está cadastrado.');
            return;
        }
        accounts[email] = password;
        localStorage.setItem('operant_accounts', JSON.stringify(accounts));
        alert('Conta Operant criada com sucesso!');
        localStorage.setItem('operant_user_email', email);

        // Sincronizar com IA
        syncAiCredentials(email, password);

        hideLoginShowApp();
    } else {
        // Debug Magic: loading-infinite
        if (email === 'loading-infinite' && password === 'loading-infinite') {
            hideLoginShowApp();
            return;
        }

        if (accounts[email] && accounts[email] === password) {
            localStorage.setItem('operant_user_email', email);

            // Sincronizar com IA
            syncAiCredentials(email, password);

            hideLoginShowApp();
        } else {
            alert('E-mail ou senha incorretos.');
        }
    }
});

logoutBtn.addEventListener('click', () => {
    localStorage.removeItem('operant_user_email');

    // Limpar também credenciais da IA
    localStorage.removeItem('user_email');
    localStorage.removeItem('user_password');
    if (agentManager) {
        agentManager.userEmail = '';
        agentManager.userPassword = '';
    }

    updateAuthStateUI();
    // Reiniciar para tela de login
    location.reload();
});

skipLoginBtn.addEventListener('click', () => {
    hideLoginShowApp();
});

if (settingsOperantLoginBtn) {
    settingsOperantLoginBtn.addEventListener('click', () => {
        const email = settingsOperantEmailInput.value.trim();
        const password = settingsOperantPasswordInput.value.trim();

        let accounts = JSON.parse(localStorage.getItem('operant_accounts') || '{}');

        // Permitir login se a conta existir OU se for uma nova "vinculação" implícita
        // Mas para simplificar, vamos assumir que segue a mesma regra: deve existir ou cria na hora se não existir (comportamento facilitado)

        let success = false;

        if (accounts[email]) {
            if (accounts[email] === password) {
                success = true;
            } else {
                alert('Senha incorreta.');
            }
        } else {
            // Conta nova/desconhecida na tela de settings -> Criar/Vincular
            if (confirm('Esta conta ainda não existe. Deseja criar uma nova Conta Operant com estes dados?')) {
                accounts[email] = password;
                localStorage.setItem('operant_accounts', JSON.stringify(accounts));
                success = true;
            }
        }

        if (success) {
            localStorage.setItem('operant_user_email', email);
            syncAiCredentials(email, password);
            updateAuthStateUI();

            // Limpa campos
            settingsOperantEmailInput.value = '';
            settingsOperantPasswordInput.value = '';
        }
    });
}

// Agent Elements
const agentToggleBtn = document.getElementById('agent-toggle-btn');
const agentSidebar = document.getElementById('agent-sidebar');
const aiProviderSelect = document.getElementById('ai-provider');
const aiModelSelect = document.getElementById('ai-model');
const mistralApiKeyInput = document.getElementById('mistral-api-key');
const toggleMistralApiKeyBtn = document.getElementById('toggle-mistral-api-key');

if (toggleMistralApiKeyBtn && mistralApiKeyInput) {
    toggleMistralApiKeyBtn.addEventListener('click', () => {
        const type = mistralApiKeyInput.getAttribute('type') === 'password' ? 'text' : 'password';
        mistralApiKeyInput.setAttribute('type', type);

        // Toggle icon
        const icon = toggleMistralApiKeyBtn.querySelector('i');
        if (type === 'password') {
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        } else {
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        }
    });
}

const saveApiKeyBtn = document.getElementById('save-api-key');
const agentMessages = document.getElementById('agent-messages');
const agentInput = document.getElementById('agent-input');
const agentSendBtn = document.getElementById('agent-send-btn');
const agentResizer = document.getElementById('agent-resizer');
const resizeOverlay = document.getElementById('resize-overlay');
const agentSuggestions = document.getElementById('agent-suggestions');

// Browser Settings Elements
const browserSettingsBtn = document.getElementById('browser-settings-btn');
const settingsPage = document.getElementById('settings-page');
const userEmailInput = document.getElementById('user-email');
const userPasswordInput = document.getElementById('user-password');
const saveBrowserConfigBtn = document.getElementById('save-browser-config-page');
const closeSettingsPageBtn = document.getElementById('close-settings-page');
const settingsNavItems = document.querySelectorAll('.settings-nav-item');
const settingsTabs = document.querySelectorAll('.settings-tab-content');

// Parar execução do agente
function stopAgent() {
    if (agentManager) {
        agentManager.isRunning = false;
        if (webviewContainer) webviewContainer.classList.remove('ai-active-glow');
        addMessage('system', '🛑 Execução interrompida pelo usuário.');
        agentSendBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        agentSendBtn.classList.remove('stop-mode');
    }
}

let isResizing = false;
let sidebarWidth = 350;

// Sidebar Resizing Logic
agentResizer.addEventListener('mousedown', (e) => {
    isResizing = true;
    resizeOverlay.classList.remove('hidden');
    document.body.style.userSelect = 'none';
});

window.addEventListener('mousemove', (e) => {
    if (!isResizing) return;

    // Sidebar is on the right, so width is window width minus mouse X
    const newWidth = window.innerWidth - e.clientX;

    // Apply constraints
    if (newWidth >= 250 && newWidth <= 800) {
        sidebarWidth = newWidth;
        agentSidebar.style.width = `${sidebarWidth}px`;
    }
});

window.addEventListener('mouseup', () => {
    if (isResizing) {
        isResizing = false;
        resizeOverlay.classList.add('hidden');
        document.body.style.userSelect = 'auto';
        localStorage.setItem('agent_sidebar_width', sidebarWidth);
    }
});

// Load saved width
const savedWidth = localStorage.getItem('agent_sidebar_width');
if (savedWidth) {
    sidebarWidth = parseInt(savedWidth);
    agentSidebar.style.width = `${sidebarWidth}px`;
}

let mistralApiKey = localStorage.getItem('mistral_api_key') || '';
let openRouterKey = localStorage.getItem('openrouter_api_key') || '';
let aiProvider = localStorage.getItem('ai_provider') || 'mistral';
let aiModel = localStorage.getItem('ai_model') || 'mistral-large-latest';
let agentManager = null;

let tabs = [];

function createWebview(tab) {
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

// Helper to format URL
function formatURL(url) {
    if (url.startsWith('http://') || url.startsWith('https://')) {
        return url;
    }
    if (url.includes('.') && !url.includes(' ')) {
        return 'https://' + url;
    }
    return 'https://www.google.com/search?q=' + encodeURIComponent(url);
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
    tabsList.innerHTML = '';
    tabs.forEach(tab => {
        tabsList.appendChild(createTabElement(tab));
    });
}

function switchTab(id) {
    tabs.forEach(t => {
        t.active = (t.id === id);
        if (t.webview) {
            if (t.active) {
                t.webview.classList.remove('hidden-webview');
                activeWebview = t.webview;
                urlInput.value = t.url;
                updateNavButtons();
            } else {
                t.webview.classList.add('hidden-webview');
            }
        }
    });
    renderTabs();
}

function closeTab(id) {
    if (tabs.length === 1) return;
    const index = tabs.findIndex(t => t.id === id);
    const tabToDelete = tabs[index];

    // Cleanup webview
    if (tabToDelete.webview) {
        tabToDelete.webview.remove();
    }

    const wasActive = tabToDelete.active;
    tabs.splice(index, 1);

    if (wasActive) {
        let nextIndex = Math.max(0, index - 1);
        switchTab(tabs[nextIndex].id);
    } else {
        renderTabs();
    }
}

function createNewTab(url = 'https://www.google.com') {
    const newId = Date.now();
    tabs.forEach(t => t.active = false);
    const newTab = { id: newId, url: url, title: 'Nova Guia', active: true, favicon: null };
    tabs.push(newTab);
    createWebview(newTab);
    switchTab(newId);
}

newTabBtn.addEventListener('click', () => createNewTab());
window.createNewTab = createNewTab;
window.switchTab = switchTab;
window.closeTab = closeTab;
window.getTabs = () => tabs.map(t => ({ id: t.id, title: t.title, url: t.url, active: t.active }));

// Navigation Logic
urlInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
        const url = formatURL(urlInput.value);
        if (activeWebview) activeWebview.src = url;
        urlInput.blur();
    }
});

backBtn.addEventListener('click', () => {
    if (activeWebview && activeWebview.canGoBack()) {
        activeWebview.goBack();
    }
});

forwardBtn.addEventListener('click', () => {
    if (activeWebview && activeWebview.canGoForward()) {
        activeWebview.goForward();
    }
});

reloadBtn.addEventListener('click', () => {
    if (!activeWebview) return;
    if (activeWebview.isLoading()) {
        activeWebview.stop();
    } else {
        activeWebview.reload();
    }
});

function updateNavButtons() {
    if (!activeWebview) return;
    try {
        const canBack = typeof activeWebview.canGoBack === 'function' ? activeWebview.canGoBack() : false;
        const canForward = typeof activeWebview.canGoForward === 'function' ? activeWebview.canGoForward() : false;
        backBtn.style.opacity = canBack ? '1' : '0.4';
        forwardBtn.style.opacity = canForward ? '1' : '0.4';
    } catch (e) {
        backBtn.style.opacity = '0.4';
        forwardBtn.style.opacity = '0.4';
    }
}

// --- Professional AI Agent Integration ---

function toggleAgent() {
    const isHidden = agentSidebar.classList.contains('hidden');
    if (isHidden) {
        agentSidebar.classList.remove('hidden');
    } else {
        agentSidebar.classList.add('hidden');
    }
}

agentToggleBtn.addEventListener('click', toggleAgent);

// Browser Settings Logic
function toggleBrowserSettings() {
    const isHidden = settingsPage.classList.contains('hidden');
    if (isHidden) {
        settingsPage.classList.remove('hidden');
        if (activeWebview) activeWebview.classList.add('hidden');
    } else {
        settingsPage.classList.add('hidden');
        if (activeWebview) activeWebview.classList.remove('hidden');
    }
}

browserSettingsBtn.addEventListener('click', toggleBrowserSettings);
if (closeSettingsPageBtn) closeSettingsPageBtn.addEventListener('click', toggleBrowserSettings);

// Settings Tabs Logic
settingsNavItems.forEach(item => {
    item.addEventListener('click', () => {
        const tabName = item.dataset.tab;

        // Ignore clicks on removed items
        if (!document.getElementById(`${tabName}-tab`)) return;

        // Update active nav item
        settingsNavItems.forEach(nav => nav.classList.remove('active'));
        item.classList.add('active');

        // Show correct tab content
        settingsTabs.forEach(tab => {
            if (tab.id === `${tabName}-tab`) {
                tab.classList.remove('hidden');
                if (tabName === 'agent-settings') {
                    updateConfigUI();
                }
            } else {
                tab.classList.add('hidden');
            }
        });
    });
});


const apiKeyLabel = document.getElementById('api-key-label');
const mistralModels = document.getElementById('mistral-models');
const openrouterModels = document.getElementById('openrouter-models');

// Cache para evitar requisições desnecessárias
let openRouterModelsCache = null;

async function fetchOpenRouterModels() {
    const openrouterGroup = document.getElementById('openrouter-models');
    // Salvar seleção atual
    const currentSelection = aiModelSelect.value;

    // Indicador de carregamento no option group
    openrouterGroup.innerHTML = '<option disabled>Carregando modelos...</option>';

    try {
        if (!openRouterModelsCache) {
            const response = await fetch('https://openrouter.ai/api/v1/models');
            if (response.ok) {
                const data = await response.json();

                // Ordenar: Gratuitos primeiro (check price '0' or 'free' in ID/name), depois alfabético
                const models = data.data.sort((a, b) => {
                    const isAFree = a.id.includes(':free') || (a.pricing && parseFloat(a.pricing.prompt) === 0);
                    const isBFree = b.id.includes(':free') || (b.pricing && parseFloat(b.pricing.prompt) === 0);

                    if (isAFree && !isBFree) return -1;
                    if (!isAFree && isBFree) return 1;
                    return a.name.localeCompare(b.name);
                });
                openRouterModelsCache = models;
            }
        }

        if (openRouterModelsCache) {
            openrouterGroup.innerHTML = '';
            openRouterModelsCache.forEach(model => {
                const option = document.createElement('option');
                option.value = model.id;

                let label = model.name;
                // Marcar gratuitos visualmente
                const isFree = model.id.includes(':free') || (model.pricing && parseFloat(model.pricing.prompt) === 0);
                if (isFree) label += ' (Free)';

                option.textContent = label;
                openrouterGroup.appendChild(option);
            });

            // Tentar restaurar seleção ou selecionar o primeiro
            if (currentSelection && currentSelection.includes('/')) {
                // Verificar se o modelo ainda existe na lista
                const exists = Array.from(openrouterGroup.options).some(opt => opt.value === currentSelection);
                if (exists) {
                    aiModelSelect.value = currentSelection;
                } else {
                    // Selecionar um padrão bom se o anterior sumiu
                    aiModelSelect.value = 'google/gemini-2.0-flash-exp:free';
                }
            } else {
                if (!aiModelSelect.value || !aiModelSelect.value.includes('/')) {
                    aiModelSelect.value = 'google/gemini-2.0-flash-exp:free';
                }
            }
        }

    } catch (e) {
        console.error('Erro ao buscar modelos OpenRouter:', e);
        openrouterGroup.innerHTML = '<option disabled>Erro ao carregar modelos API</option>';
        // Fallback para lista estática básica se falhar
        const fallbackModels = [
            { id: 'google/gemini-2.0-flash-exp:free', name: 'Gemini 2.0 Flash (Free)' },
            { id: 'meta-llama/llama-3.2-11b-vision-instruct:free', name: 'Llama 3.2 Vision (Free)' },
            { id: 'deepseek/deepseek-r1:free', name: 'DeepSeek R1 (Free)' }
        ];
        // Adicionar apenas se estiver vazio ou com erro
        if (openrouterGroup.children.length === 0 || openrouterGroup.children[0].disabled) {
            openrouterGroup.innerHTML = '';
            fallbackModels.forEach(m => {
                const opt = document.createElement('option');
                opt.value = m.id;
                opt.textContent = m.name;
                openrouterGroup.appendChild(opt);
            });
        }
    }
}

function updateConfigUI() {
    const mistralGroup = document.getElementById('mistral-models');
    const openrouterGroup = document.getElementById('openrouter-models');
    const apiKeyLabel = document.getElementById('api-key-label');

    if (aiProviderSelect.value === 'mistral') {
        apiKeyLabel.textContent = 'API Key da Mistral:';
        mistralApiKeyInput.value = mistralApiKey;
        mistralGroup.disabled = false;
        mistralGroup.style.display = '';
        openrouterGroup.disabled = true;
        openrouterGroup.style.display = 'none';

        // Selecionar o primeiro modelo da Mistral se o atual não for dela
        if (!aiModelSelect.value.startsWith('mistral') && !aiModelSelect.value.startsWith('pixtral')) {
            aiModelSelect.value = 'mistral-large-latest';
        }
    } else {
        apiKeyLabel.textContent = 'API Key do OpenRouter:';
        mistralApiKeyInput.value = openRouterKey;
        mistralGroup.disabled = true;
        mistralGroup.style.display = 'none';
        openrouterGroup.disabled = false;
        openrouterGroup.style.display = '';

        // Buscar modelos dinamicamente
        fetchOpenRouterModels();
    }
}

aiProviderSelect.addEventListener('change', updateConfigUI);

// Carregar configurações salvas
if (aiProvider) {
    aiProviderSelect.value = aiProvider;
    updateConfigUI();
}
if (aiModel) {
    aiModelSelect.value = aiModel;
}

saveApiKeyBtn.addEventListener('click', () => {
    const key = mistralApiKeyInput.value.trim();
    const provider = aiProviderSelect.value;
    const model = aiModelSelect.value;

    if (key) {
        if (provider === 'mistral') {
            mistralApiKey = key;
            localStorage.setItem('mistral_api_key', key);
        } else {
            openRouterKey = key;
            localStorage.setItem('openrouter_api_key', key);
        }

        aiProvider = provider;
        aiModel = model;

        localStorage.setItem('ai_provider', provider);
        localStorage.setItem('ai_model', model);

        addMessage('system', `✅ Configurações salvas! Provedor: ${provider}, Modelo: ${model}`);

        // Reinicializar o gerenciador com novas configurações
        if (agentManager) {
            agentManager.apiKey = mistralApiKey;
            agentManager.openRouterKey = openRouterKey;
            agentManager.provider = provider;
            agentManager.model = model;
        } else {
            agentManager = new window.AIAgentManager();
        }
    } else {
        addMessage('system', '⚠️ Por favor, insira uma API Key válida.');
    }
});

function addMessage(role, content, isHtml = false) {
    if (agentSuggestions && !agentSuggestions.classList.contains('hidden')) {
        agentSuggestions.style.display = 'none';
        agentSuggestions.classList.add('hidden');
    }

    const msgDiv = document.createElement('div');
    msgDiv.className = 'message ' + role;
    if (isHtml) {
        msgDiv.innerHTML = content;
    } else {
        msgDiv.textContent = content;
    }
    agentMessages.appendChild(msgDiv);
    agentMessages.scrollTop = agentMessages.scrollHeight;
    return msgDiv;
}

function createOperationsPanel(history, currentAction = null) {
    if ((!history || history.length === 0) && !currentAction) return '';

    const ACTION_ICONS = {
        navigate: 'fa-globe',
        search: 'fa-magnifying-glass',
        click: 'fa-arrow-pointer',
        type: 'fa-keyboard',
        scroll: 'fa-arrows-up-down',
        wait: 'fa-clock',
        pressEnter: 'fa-right-to-bracket',
        createTab: 'fa-plus',
        switchTab: 'fa-clone',
        closeTab: 'fa-xmark',
        reload: 'fa-redo',
        back: 'fa-arrow-left',
        forward: 'fa-arrow-right'
    };

    const ACTION_LABELS = {
        navigate: 'Navegou para',
        search: 'Pesquisou por',
        click: 'Clicou no botão',
        type: 'Digitou',
        scroll: 'Rolou a página',
        wait: 'Aguardou',
        pressEnter: 'Pressionou Enter',
        createTab: 'Criou nova aba',
        switchTab: 'Mudou para aba',
        closeTab: 'Fechou aba',
        reload: 'Recarregou a página',
        back: 'Voltou',
        forward: 'Avançou'
    };

    let itemsHtml = (history || [])
        .filter(step => step.action.type !== 'talk')
        .map(step => {
            const type = step.action.type;
            const icon = ACTION_ICONS[type] || 'fa-gear';
            const label = ACTION_LABELS[type] || 'Executou';
            const value = type === 'navigate' ? step.action.url :
                type === 'search' ? step.action.query :
                    type === 'click' ? step.action.selector :
                        type === 'type' ? step.action.text :
                            type === 'scroll' ? step.action.direction :
                                type === 'wait' ? `${step.action.ms}ms` : '';

            const isSuccess = step.result && step.result.success;
            const statusIcon = isSuccess ? 'fa-circle-check check' : 'fa-circle-xmark error';
            const iconStyle = isSuccess ? '' : 'color: #ef4444;';

            return `
            <div class="op-item" style="${isSuccess ? '' : 'border-color: rgba(239, 68, 68, 0.3);'}">
                <div class="op-icon" style="${iconStyle}"><i class="fas ${icon}"></i></div>
                <div class="op-content">
                    <div class="op-label">${label} <i class="fas ${statusIcon}" style="${iconStyle} margin-left: 5px;"></i></div>
                    <div class="op-value">${value}</div>
                    ${!isSuccess && step.result ? `<div style="font-size: 10px; color: #ef4444; margin-top: 2px;">${step.result.message}</div>` : ''}
                </div>
                ${type === 'navigate' ? '<div class="op-external"><i class="fas fa-arrow-up-right-from-square"></i></div>' : ''}
            </div>
        `;
        }).join('');

    // Adicionar ação atual se existir
    if (currentAction) {
        const type = currentAction.type;
        const icon = ACTION_ICONS[type] || 'fa-gear';
        const label = ACTION_LABELS[type] || 'Executando';
        const value = type === 'navigate' ? currentAction.url :
            type === 'search' ? currentAction.query :
                type === 'click' ? currentAction.selector :
                    type === 'type' ? currentAction.text :
                        type === 'scroll' ? currentAction.direction :
                            type === 'wait' ? `${currentAction.ms}ms` : '';

        itemsHtml += `
            <div class="op-item current" style="border-color: var(--accent); background: rgba(56, 189, 248, 0.05);">
                <div class="op-icon" style="background: var(--accent); color: white;"><i class="fas ${icon} fa-spin-pulse"></i></div>
                <div class="op-content">
                    <div class="op-label">${label} <i class="fas fa-spinner fa-spin" style="color: var(--accent); margin-left: 5px;"></i></div>
                    <div class="op-value">${value}</div>
                </div>
            </div>
        `;
    }

    return `
        <div class="operations-panel">
            <div class="ops-header">
                <div class="ops-title">Automação de Navegador</div>
                <div class="ops-dots">
                    <div class="dot red"></div>
                    <div class="dot yellow"></div>
                    <div class="dot green"></div>
                </div>
            </div>
            <div class="ops-list">
                ${itemsHtml}
            </div>
        </div>
    `;
}

function createMessageFooter() {
    return `
        <div class="message-footer-actions">
            <button class="footer-btn copy-btn"><i class="far fa-copy"></i> Copiar</button>
            <button class="footer-btn regen-btn"><i class="fas fa-rotate-left"></i> Regerar</button>
            <div style="flex: 1"></div>
            <button class="footer-btn thumbs-up-btn"><i class="far fa-thumbs-up"></i></button>
            <button class="footer-btn thumbs-down-btn"><i class="far fa-thumbs-down"></i></button>
        </div>
    `;
}

// Permission Elements
const permissionRequest = document.getElementById('agent-permission-request');
let permissionYesBtn = document.getElementById('permission-yes-btn');
let permissionNoBtn = document.getElementById('permission-no-btn');

async function callMistral() {
    // Se o agente já estiver rodando, o botão atua como STOP
    if (agentManager && agentManager.isRunning) {
        stopAgent();
        return;
    }

    const userPrompt = agentInput.value.trim();
    if (!userPrompt) return;

    if (!mistralApiKey && !openRouterKey) {
        addMessage('system', '⚠️ Configure sua API Key primeiro.');
        agentConfig.classList.remove('hidden');
        return;
    }

    // Inicializar agente se necessário
    if (!agentManager) {
        agentManager = new AIAgentManager();
    }

    addMessage('user', userPrompt);
    agentInput.value = '';
    agentInput.style.height = 'auto';

    // Mudar botão para modo STOP
    agentSendBtn.innerHTML = '<i class="fas fa-stop"></i>';
    agentSendBtn.classList.add('active', 'stop-mode');

    if (webviewContainer) webviewContainer.classList.add('ai-active-glow');

    try {
        let agentMsgDiv = null;

        const result = await agentManager.executeCommand(userPrompt, (update) => {
            const { status, message, history, currentAction, onPermission } = update;

            // Lidar com pedido de permissão
            if (status === 'waiting_permission') {
                permissionRequest.classList.remove('hidden');

                // Limpar listeners antigos
                const newYesBtn = permissionYesBtn.cloneNode(true);
                const newNoBtn = permissionNoBtn.cloneNode(true);
                permissionYesBtn.parentNode.replaceChild(newYesBtn, permissionYesBtn);
                permissionNoBtn.parentNode.replaceChild(newNoBtn, permissionNoBtn);

                // Atualizar referências
                permissionYesBtn = newYesBtn;
                permissionNoBtn = newNoBtn;

                permissionYesBtn.addEventListener('click', () => {
                    permissionRequest.classList.add('hidden');
                    if (onPermission) onPermission(true);
                });

                permissionNoBtn.addEventListener('click', () => {
                    permissionRequest.classList.add('hidden');
                    if (onPermission) onPermission(false);
                });

                // Atualizar texto se necessário
                const textEl = permissionRequest.querySelector('.permission-text');
                if (textEl) textEl.textContent = message || 'Operant needs your permission';

                return;
            }

            // Criar ou obter o balão de mensagem do agente
            if (!agentMsgDiv) {
                // Procurar se já existe um balão de progresso de IA recém criado
                const lastMsg = agentMessages.lastElementChild;
                if (lastMsg && lastMsg.classList.contains('agent')) {
                    agentMsgDiv = lastMsg;
                } else {
                    agentMsgDiv = addMessage('agent', '', true);
                }
            }

            // Renderizar conteúdo dinâmico
            const opsPanel = createOperationsPanel(history, currentAction);

            if (status === 'completed') {
                if (webviewContainer) webviewContainer.classList.remove('ai-active-glow');
                const footer = createMessageFooter();
                agentMsgDiv.innerHTML = `
                    <div style="margin-bottom: 8px;">${message}</div>
                    ${opsPanel}
                    ${footer}
                `;
            } else if (status === 'error') {
                if (webviewContainer) webviewContainer.classList.remove('ai-active-glow');
                agentMsgDiv.innerHTML = `
                    <div style="color: #ef4444; margin-bottom: 8px;">❌ Erro: ${message}</div>
                    ${opsPanel}
                `;
            } else {
                // Status intermediário (analyzing, thinking, executing)
                agentMsgDiv.innerHTML = `
                    <div class="agent-status" style="display: flex; align-items: center; gap: 8px; margin-bottom: 12px; font-weight: 500; color: var(--accent);">
                        <i class="fas fa-circle-notch fa-spin"></i>
                        <span>${message}</span>
                    </div>
                    ${opsPanel}
                `;
            }

            agentMessages.scrollTop = agentMessages.scrollHeight;
        });

        // Resetar botão após finalizar
        agentSendBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        agentSendBtn.classList.remove('stop-mode');
        if (agentInput.value.trim().length === 0) {
            agentSendBtn.classList.remove('active');
        }

        if (result.success) {
            console.log('Comando finalizado com sucesso');
        }
    } catch (error) {
        if (webviewContainer) webviewContainer.classList.remove('ai-active-glow');

        // Resetar botão em caso de erro
        agentSendBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        agentSendBtn.classList.remove('stop-mode');

        console.error('Erro no agente:', error);
        addMessage('system', '❌ Erro crítico: ' + error.message);
    }
}

agentSendBtn.addEventListener('click', callMistral);
agentInput.addEventListener('input', () => {
    // Auto-resize
    agentInput.style.height = 'auto';
    agentInput.style.height = (agentInput.scrollHeight) + 'px';

    if (agentInput.value.trim().length > 0) {
        agentSendBtn.classList.add('active');
    } else {
        agentSendBtn.classList.remove('active');
        agentInput.style.height = 'auto'; // Volta ao normal se vazio
    }
});
agentInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        agentSendBtn.click();
    }
});

// Feedback and Actions Delegation
if (agentMessages) {
    agentMessages.addEventListener('click', (e) => {
        // Suggestions logic
        const card = e.target.closest('.suggestion-card');
        if (card) {
            e.preventDefault();
            e.stopPropagation();
            const prompt = card.dataset.prompt;
            if (agentInput) {
                agentInput.value = prompt;
                agentInput.focus();
                agentInput.style.height = 'auto';
                agentInput.style.height = (agentInput.scrollHeight) + 'px';
            }
            if (agentSendBtn) agentSendBtn.classList.add('active');
            callMistral();
            return;
        }

        // Feedback buttons logic
        const likeBtn = e.target.closest('.thumbs-up-btn');
        const dislikeBtn = e.target.closest('.thumbs-down-btn');
        const copyBtn = e.target.closest('.copy-btn');

        if (likeBtn) {
            handleFeedback(likeBtn, true);
        } else if (dislikeBtn) {
            handleFeedback(dislikeBtn, false);
        } else if (copyBtn) {
            const msgContent = copyBtn.closest('.message').textContent.replace(/Copiar|Regerar/g, '').trim();
            navigator.clipboard.writeText(msgContent);
            const originalIcon = copyBtn.innerHTML;
            copyBtn.innerHTML = '<i class="fas fa-check"></i> Copiado';
            setTimeout(() => { copyBtn.innerHTML = originalIcon; }, 2000);
        }
    });
}

function handleFeedback(btnElement, isPositive) {
    // Visual feedback
    const parent = btnElement.parentElement;
    const allBtns = parent.querySelectorAll('.footer-btn');
    allBtns.forEach(b => b.classList.remove('active', 'selected-positive', 'selected-negative'));

    // Toggle state
    if (!btnElement.dataset.selected) {
        btnElement.classList.add('active');
        btnElement.classList.add(isPositive ? 'selected-positive' : 'selected-negative');

        // Change icon to solid
        const icon = btnElement.querySelector('i');
        icon.classList.remove('far');
        icon.classList.add('fas');

        // Send to agent
        if (agentManager) {
            agentManager.processFeedback(isPositive, "User feedback from UI");
        }

    } else {
        // Unselect (optional logic, simplified here to just select)
        const icon = btnElement.querySelector('i');
        icon.classList.remove('fas');
        icon.classList.add('far');
    }
}

// Initial state
createNewTab('https://www.google.com');

if (mistralApiKey) {
    agentConfig.classList.add('hidden');
    if (!agentManager) {
        agentManager = new AIAgentManager();
    }
}
