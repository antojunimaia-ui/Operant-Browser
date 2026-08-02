import { state } from './shared.js';
import { updateConfigUI } from './agent-config.js';

export function initSettings() {
    const browserSettingsBtn = document.getElementById('browser-settings-btn');
    const settingsPage = document.getElementById('settings-page');
    const closeSettingsPageBtn = document.getElementById('close-settings-page');
    const settingsNavItems = document.querySelectorAll('.settings-nav-item');
    const settingsTabs = document.querySelectorAll('.settings-tab-content');
    const agentConfigBtn = document.getElementById('agent-config-btn');

    function toggleBrowserSettings() {
        const isHidden = settingsPage.classList.contains('hidden');
        if (isHidden) {
            settingsPage.classList.remove('hidden');
            if (state.activeWebview) state.activeWebview.classList.add('hidden');
        } else {
            settingsPage.classList.add('hidden');
            if (state.activeWebview) state.activeWebview.classList.remove('hidden');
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

    // Botão "Abrir Configurações" do painel agent-config (quando não há API Key)
    if (agentConfigBtn) {
        agentConfigBtn.addEventListener('click', () => {
            // Abrir a página de configurações se estiver fechada
            if (settingsPage.classList.contains('hidden')) {
                settingsPage.classList.remove('hidden');
                if (state.activeWebview) state.activeWebview.classList.add('hidden');
            }
            // Reutilizar a lógica das abas de configuração clicando na aba do agente
            const targetNav = document.querySelector('.settings-nav-item[data-tab="agent-settings"]');
            if (targetNav) targetNav.click();
        });
    }
}
