// Shared mutable state across all renderer modules
export const state = {
    activeWebview: null,
    tabs: [],
    agentManager: null,
    mistralApiKey: localStorage.getItem('mistral_api_key') || '',
    openRouterKey: localStorage.getItem('openrouter_api_key') || '',
    zenKey: localStorage.getItem('opencode_zen_api_key') || '',
    aiProvider: localStorage.getItem('ai_provider') || 'mistral',
    aiModel: localStorage.getItem('ai_model') || 'mistral-large-latest',
    isResizing: false,
    sidebarWidth: 350,
};
