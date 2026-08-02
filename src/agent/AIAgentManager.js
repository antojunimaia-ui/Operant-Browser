// AI Agent Manager for Navegador Inteligente
// Professional-grade autonomous browser agent (Browser-Use style)
// Main class - orchestrates inspection, API calls, and action execution

import { clearMarkers, inspectPage } from './inspector.js';
import { askAINextAction } from './api-client.js';
import { executeAction, getActionDescription, sleep } from './actions.js';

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
        this.zenKey = localStorage.getItem('opencode_zen_api_key') || '';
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

    processFeedback(isPositive, message) {
        // Store feedback in conversation history for context
        this.conversationHistory.push({
            role: 'system',
            content: `User feedback: ${isPositive ? '👍 Positive' : '👎 Negative'} - ${message}`
        });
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
                const webview = document.querySelector('.tab-webview:not(.hidden-webview)');
                const pageInfo = await inspectPage(webview, this.visualInspection);

                if (onUpdate) onUpdate({
                    status: 'thinking',
                    message: `Pensando no próximo passo...`,
                    history: this.conversationHistory
                });

                const aiResponse = await askAINextAction(
                    this.conversationHistory,
                    command,
                    pageInfo,
                    this.provider,
                    this.model,
                    this.apiKey,
                    this.openRouterKey,
                    this.zenKey,
                    this.userEmail,
                    this.userPassword
                );

                if (aiResponse.status === 'completed') {
                    if (onUpdate) onUpdate({
                        status: 'completed',
                        message: aiResponse.message || 'Tarefa concluída!',
                        history: this.conversationHistory
                    });
                    clearMarkers(webview);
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

                        clearMarkers(webview);
                        return { success: true, message: aiResponse.action.message, steps: this.stepCount };
                    }

                    const actionDesc = getActionDescription(aiResponse.action);
                    if (onUpdate) onUpdate({
                        status: 'executing',
                        message: actionDesc,
                        currentAction: aiResponse.action,
                        history: this.conversationHistory
                    });

                    const result = await executeAction(webview, aiResponse.action, sleep);

                    this.conversationHistory.push({
                        step: this.stepCount,
                        action: aiResponse.action,
                        result: result,
                        reasoning: aiResponse.reasoning,
                        pageUrl: pageInfo.url,
                        pageTitle: pageInfo.title
                    });

                    await sleep(1000);
                }
            } catch (error) {
                console.error('Erro no passo:', error);
                if (onUpdate) onUpdate({ status: 'error', message: error.message, history: this.conversationHistory });
                await sleep(2000);
            }
        }
        const webview = document.querySelector('.tab-webview:not(.hidden-webview)');
        clearMarkers(webview);
        return { success: false, error: 'Limite de passos atingido', steps: this.stepCount };
    }
}

export default AIAgentManager;
