// API Client Module - AI API calling logic extracted from AIAgentManager

/**
 * Ask the AI for the next action based on conversation history and page info
 * @param {Array} conversationHistory - Array of previous step records
 * @param {string} command - The user's command/task
 * @param {Object} pageInfo - Current page inspection data
 * @param {string} provider - AI provider ('mistral', 'openrouter', 'opencode-zen')
 * @param {string} model - Model identifier
 * @param {string} apiKey - Mistral API key
 * @param {string} openRouterKey - OpenRouter API key
 * @param {string} zenKey - OpenCode Zen API key
 * @param {string} userEmail - User email for credentials
 * @param {string} userPassword - User password for credentials
 * @returns {Object} AI response with status, action, reasoning, and message
 */
export async function askAINextAction(conversationHistory, command, pageInfo, provider, model, apiKey, openRouterKey, zenKey, userEmail, userPassword) {
    const historyText = conversationHistory.map(h =>
        `Passo ${h.step}: ${h.action.type} (${h.result.success ? '✅' : '❌'}) - ${h.reasoning}`
    ).join('\n');

    const credentials = (userEmail || userPassword)
        ? `\n🔐 CREDENCIAIS DISPONÍVEIS (Use para login se necessário):
- E-mail/Usuário: ${userEmail}
- Senha: ${userPassword}\n`
        : '';

    const prompt = `Você é o Operant Agent, um agente de elite com AUTONOMIA TOTAL sobre o navegador. 
Sua missão: "${command}"

🔐 CREDENCIAIS PARA LOGIN (USE SEMPRE QUE NECESSÁRIO SEM PERGUNTAR):
- E-mail/Usuário: ${userEmail || 'Não disponível'}
- Senha: ${userPassword || 'Não disponível'}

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

    let apiUrl = 'https://openrouter.ai/api/v1/chat/completions';
    let usedKey = openRouterKey;

    if (provider === 'mistral') {
        apiUrl = 'https://api.mistral.ai/v1/chat/completions';
        usedKey = apiKey;
    } else if (provider === 'opencode-zen') {
        apiUrl = 'https://opencode.ai/zen/v1/chat/completions';
        usedKey = zenKey;
    }

    const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + usedKey },
        body: JSON.stringify({
            model: model,
            messages: [{ role: 'user', content: prompt }],
            temperature: 0.1,
            response_format: { type: "json_object" }
        })
    });

    // Tentar ler o corpo da resposta para diagnóstico
    let data;
    try {
        data = await response.json();
    } catch (e) {
        throw new Error(`Resposta inválida da API (HTTP ${response.status}).`);
    }

    // Se a API retornar erro explícito, mostrar a mensagem real
    if (data.error) {
        const errMsg = data.error.message || data.error || JSON.stringify(data.error);
        throw new Error(`Erro da API (${provider}): ${errMsg}`);
    }

    if (!response.ok) {
        throw new Error(`Erro na requisição: HTTP ${response.status}.`);
    }

    if (!data.choices || data.choices.length === 0) {
        throw new Error('A API não retornou nenhuma resposta. Verifique se o modelo é compatível com o endpoint /chat/completions.');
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
