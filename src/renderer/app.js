import { initAuth } from './auth.js';
import { initTabs, createNewTab } from './tabs.js';
import { initNavigation } from './navigation.js';
import { initResize } from './resize.js';
import { initSettings } from './settings.js';
import { initAgentConfig } from './agent-config.js';
import { initAgentUI } from './agent-ui.js';
import { initAgentExecution } from './agent-execution.js';
import { state } from './shared.js';
import AIAgentManager from '../agent/AIAgentManager.js';

// Initialize all modules in order
initAuth();
initTabs();
initNavigation();
initResize();
initSettings();
initAgentConfig();
initAgentUI();
initAgentExecution();

// Create first tab
createNewTab('https://www.google.com');

// Initialize agent manager if API key exists
if (state.mistralApiKey || state.openRouterKey || state.zenKey) {
    const agentConfig = document.getElementById('agent-config');
    if (agentConfig) agentConfig.classList.add('hidden');
    if (!state.agentManager) {
        state.agentManager = new AIAgentManager();
    }
}
