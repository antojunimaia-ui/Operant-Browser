import { state } from './shared.js';
import { addMessage } from './agent-ui.js';
import AIAgentManager from '../agent/AIAgentManager.js';

// Cache para evitar requisições desnecessárias
let openRouterModelsCache = null;

async function fetchOpenRouterModels() {
    const aiModelSelect = document.getElementById('ai-model');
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

export function updateConfigUI() {
    const mistralGroup = document.getElementById('mistral-models');
    const openrouterGroup = document.getElementById('openrouter-models');
    const zenGroup = document.getElementById('zen-models');
    const apiKeyLabel = document.getElementById('api-key-label');
    const aiProviderSelect = document.getElementById('ai-provider');
    const aiModelSelect = document.getElementById('ai-model');
    const mistralApiKeyInput = document.getElementById('mistral-api-key');

    // Ocultar e desabilitar todos os grupos por padrão
    [mistralGroup, openrouterGroup, zenGroup].forEach(g => {
        if (g) { g.disabled = true; g.style.display = 'none'; }
    });

    if (aiProviderSelect.value === 'mistral') {
        apiKeyLabel.textContent = 'API Key da Mistral:';
        mistralApiKeyInput.value = state.mistralApiKey;
        mistralGroup.disabled = false;
        mistralGroup.style.display = '';

        // Selecionar o primeiro modelo da Mistral se o atual não for dela
        if (!aiModelSelect.value.startsWith('mistral') && !aiModelSelect.value.startsWith('pixtral')) {
            aiModelSelect.value = 'mistral-large-latest';
        }
    } else if (aiProviderSelect.value === 'opencode-zen') {
        apiKeyLabel.textContent = 'API Key do OpenCode Zen:';
        mistralApiKeyInput.value = state.zenKey;
        zenGroup.disabled = false;
        zenGroup.style.display = '';

        // Selecionar um modelo Zen se o atual não for da Zen
        if (!Array.from(zenGroup.querySelectorAll('option')).some(o => o.value === aiModelSelect.value)) {
            aiModelSelect.value = 'deepseek-v4-flash';
        }
    } else {
        apiKeyLabel.textContent = 'API Key do OpenRouter:';
        mistralApiKeyInput.value = state.openRouterKey;
        openrouterGroup.disabled = false;
        openrouterGroup.style.display = '';

        // Buscar modelos dinamicamente
        fetchOpenRouterModels();
    }
}

export function initAgentConfig() {
    const aiProviderSelect = document.getElementById('ai-provider');
    const aiModelSelect = document.getElementById('ai-model');
    const mistralApiKeyInput = document.getElementById('mistral-api-key');
    const toggleMistralApiKeyBtn = document.getElementById('toggle-mistral-api-key');
    const saveApiKeyBtn = document.getElementById('save-api-key');

    // Toggle API key visibility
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

    // Provider change listener
    aiProviderSelect.addEventListener('change', updateConfigUI);

    // Carregar configurações salvas
    if (state.aiModel) {
        aiModelSelect.value = state.aiModel;
    }
    if (state.aiProvider) {
        aiProviderSelect.value = state.aiProvider;
        updateConfigUI();
    }

    // Save API key button handler
    saveApiKeyBtn.addEventListener('click', () => {
        const key = mistralApiKeyInput.value.trim();
        const provider = aiProviderSelect.value;
        const model = aiModelSelect.value;

        if (key) {
            if (provider === 'mistral') {
                state.mistralApiKey = key;
                localStorage.setItem('mistral_api_key', key);
            } else if (provider === 'opencode-zen') {
                state.zenKey = key;
                localStorage.setItem('opencode_zen_api_key', key);
            } else {
                state.openRouterKey = key;
                localStorage.setItem('openrouter_api_key', key);
            }

            state.aiProvider = provider;
            state.aiModel = model;

            localStorage.setItem('ai_provider', provider);
            localStorage.setItem('ai_model', model);

            addMessage('system', `✅ Configurações salvas! Provedor: ${provider}, Modelo: ${model}`);

            // Reinicializar o gerenciador com novas configurações
            if (state.agentManager) {
                state.agentManager.apiKey = state.mistralApiKey;
                state.agentManager.openRouterKey = state.openRouterKey;
                state.agentManager.zenKey = state.zenKey;
                state.agentManager.provider = provider;
                state.agentManager.model = model;
            } else {
                state.agentManager = new AIAgentManager();
            }
        } else {
            addMessage('system', '⚠️ Por favor, insira uma API Key válida.');
        }
    });
}
