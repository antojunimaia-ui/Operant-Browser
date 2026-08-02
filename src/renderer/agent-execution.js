import { state } from './shared.js';
import { addMessage, createOperationsPanel, createMessageFooter } from './agent-ui.js';
import AIAgentManager from '../agent/AIAgentManager.js';

// Permission elements (cached)
let permissionRequest, permissionYesBtn, permissionNoBtn;

// Parar execução do agente
function stopAgent() {
    const webviewContainer = document.getElementById('webview-container');
    const agentSendBtn = document.getElementById('agent-send-btn');

    if (state.agentManager) {
        state.agentManager.isRunning = false;
        if (webviewContainer) webviewContainer.classList.remove('ai-active-glow');
        addMessage('system', '🛑 Execução interrompida pelo usuário.');
        agentSendBtn.innerHTML = '<i class="fas fa-arrow-up"></i>';
        agentSendBtn.classList.remove('stop-mode');
    }
}

async function callMistral() {
    const webviewContainer = document.getElementById('webview-container');
    const agentInput = document.getElementById('agent-input');
    const agentSendBtn = document.getElementById('agent-send-btn');
    const agentConfig = document.getElementById('agent-config');
    const agentMessages = document.getElementById('agent-messages');

    // Se o agente já estiver rodando, o botão atua como STOP
    if (state.agentManager && state.agentManager.isRunning) {
        stopAgent();
        return;
    }

    const userPrompt = agentInput.value.trim();
    if (!userPrompt) return;

    if (!state.mistralApiKey && !state.openRouterKey && !state.zenKey) {
        addMessage('system', '⚠️ Configure sua API Key primeiro.');
        agentConfig.classList.remove('hidden');
        return;
    }

    // Inicializar agente se necessário
    if (!state.agentManager) {
        state.agentManager = new AIAgentManager();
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

        const result = await state.agentManager.executeCommand(userPrompt, (update) => {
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

export function initAgentExecution() {
    const agentSendBtn = document.getElementById('agent-send-btn');
    const agentInput = document.getElementById('agent-input');

    // Cache permission elements
    permissionRequest = document.getElementById('agent-permission-request');
    permissionYesBtn = document.getElementById('permission-yes-btn');
    permissionNoBtn = document.getElementById('permission-no-btn');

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

    // Expose callMistral globally for agent-ui.js suggestion clicks
    window.callMistral = callMistral;
}
