import { state } from './shared.js';

export function addMessage(role, content, isHtml = false) {
    const agentSuggestions = document.getElementById('agent-suggestions');
    const agentMessages = document.getElementById('agent-messages');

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

export function createOperationsPanel(history, currentAction = null) {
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

export function createMessageFooter() {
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

export function handleFeedback(btnElement, isPositive) {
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
        if (state.agentManager) {
            state.agentManager.processFeedback(isPositive, "User feedback from UI");
        }

    } else {
        // Unselect
        const icon = btnElement.querySelector('i');
        icon.classList.remove('fas');
        icon.classList.add('far');
    }
}

function toggleAgent() {
    const agentSidebar = document.getElementById('agent-sidebar');
    const isHidden = agentSidebar.classList.contains('hidden');
    if (isHidden) {
        agentSidebar.classList.remove('hidden');
    } else {
        agentSidebar.classList.add('hidden');
    }
}

export function initAgentUI() {
    const agentToggleBtn = document.getElementById('agent-toggle-btn');
    const agentMessages = document.getElementById('agent-messages');
    const agentInput = document.getElementById('agent-input');
    const agentSendBtn = document.getElementById('agent-send-btn');

    agentToggleBtn.addEventListener('click', toggleAgent);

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
                if (window.callMistral) window.callMistral();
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
}
