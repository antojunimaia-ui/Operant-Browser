# 🤖 Agente IA Profissional - Navegador Inteligente

## 🚀 Visão Geral

O Navegador Inteligente agora conta com um **Agente IA de nível profissional**, baseado na arquitetura de extensões de navegador avançadas. Este agente é capaz de realizar tarefas complexas de forma autônoma, com raciocínio contextual e auto-correção.

## ✨ Características Principais

### 🧠 Inteligência Avançada
- **Loop Autônomo**: Até 25 passos sequenciais para completar tarefas complexas
- **Inspeção Profunda de Página**: Analisa headings, parágrafos, elementos interativos com pontuação de "clicabilidade"
- **Raciocínio Contextual**: Entende a intenção do usuário, não apenas as palavras
- **Auto-Correção**: Aprende com erros e tenta abordagens alternativas

### 🎯 Sistema de Pontuação de Elementos
Cada elemento interativo recebe um **clickScore** baseado em:
- Tipo de elemento (botão, link, etc)
- Atributos interativos (onclick, cursor pointer)
- Classes e IDs que indicam interatividade
- Penalizações para textos longos (provavelmente não são botões)

Elementos são classificados:
- 🟢 **Score 8+**: Elementos altamente confiáveis (botões reais)
- 🟡 **Score 5-7**: Elementos clicáveis
- 🔴 **Score <5**: Possivelmente apenas texto decorativo

### 🔄 Gerenciamento de Erros
- **Retry Automático**: Tenta alternativas se uma ação falhar
- **Contador de Erros**: Aborta após 3 erros consecutivos
- **Feedback Detalhado**: Logs completos de cada passo

## 📋 Exemplos de Comandos

### Comandos Simples
```
entre no youtube e pesquise alanzoka
vá para o google e procure receitas de bolo
abra a amazon e busque fone bluetooth
```

### Comandos Complexos
```
entre no youtube, pesquise "tutorial de python", clique no primeiro vídeo e role para ver os comentários

vá para o google, pesquise "melhores práticas javascript", clique no primeiro artigo e role até o final

entre no github, pesquise "awesome python", clique no primeiro repositório e role para ver a lista
```

### Comandos Avançados
```
entre no youtube, pesquise "inteligência artificial 2026", role para baixo até encontrar vídeos com mais de 1 milhão de views, clique no segundo vídeo mais popular

vá para o stackoverflow, pesquise "python async await", ordene por votos, clique na resposta mais votada e role até ver exemplos de código
```

## 🛠️ Arquitetura Técnica

### Componentes

#### 1. AIAgentManager (`ai-agent.js`)
Gerenciador principal do agente com:
- Loop autônomo de execução
- Sistema de inspeção de página
- Comunicação com API da Mistral
- Execução de ações no navegador

#### 2. Inspeção de Página
```javascript
{
    url: "https://...",
    title: "Título da Página",
    headings: [...],           // H1, H2, H3
    paragraphs: [...],         // Parágrafos principais
    visibleElements: [...],    // Elementos interativos com clickScore
    hasSearchBox: true/false,
    scrollPosition: 0,
    pageHeight: 2000,
    viewportHeight: 800
}
```

#### 3. Ações Disponíveis
- `navigate`: Navega para uma URL
- `search`: Usa o campo de busca da página
- `click`: Clica em elementos (por seletor CSS)
- `type`: Digita texto em campos
- `scroll`: Rola a página (up/down)
- `wait`: Aguarda um tempo (uso mínimo)

### Fluxo de Execução

```
1. Usuário envia comando
   ↓
2. Agente inspeciona página atual
   ↓
3. Consulta IA com contexto completo
   ↓
4. IA decide próxima ação
   ↓
5. Executa ação no navegador
   ↓
6. Aguarda processamento
   ↓
7. Volta ao passo 2 (até 25 vezes)
   ↓
8. IA marca como "completed" quando satisfeito
```

## 🎯 Diretrizes de Raciocínio da IA

### Análise Contextual
- Analisa URL atual para entender onde está
- Verifica título da página para confirmar contexto
- Identifica padrões nos elementos disponíveis

### Estratégia Adaptativa
- Se uma ação falhou, tenta abordagem alternativa
- Se não encontrar botão, tenta pressionar Enter
- Se não encontrar por seletor, tenta por texto
- Rola a página se não encontrar elementos esperados

### Eficiência
- Não navega se já estiver no site correto
- Combina ações quando possível
- Evita ações redundantes
- Lê conteúdo para entender contexto

### Robustez
- Sempre verifica se elementos existem
- Usa múltiplas estratégias de seleção
- Considera variações de nomes
- **SEMPRE prefere elementos com clickScore alto (🟢)**

## 🔧 Configuração

### 1. API Key da Mistral
1. Clique no ícone do robô 🤖 na barra de ferramentas
2. Digite sua API Key da Mistral
3. Clique em "Salvar"

### 2. Uso
1. Abra o painel do Agente
2. Digite seu comando em linguagem natural
3. Pressione Enter ou clique em enviar
4. Acompanhe o progresso em tempo real

## 📊 Logs e Debugging

O agente fornece logs detalhados no console do navegador:

```
═══════════════════════════════════════
🚀 INICIANDO COMANDO: entre no youtube e pesquise alanzoka
🤖 PROVEDOR: MISTRAL
🧠 MODELO: mistral-large-latest
═══════════════════════════════════════

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📍 PASSO 1/25
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
📊 Informações da página: {...}
🤔 Consultando IA...
💡 Decisão da IA: {...}
⚙️ Executando ação: {...}
✅ Resultado: {...}
```

## 🚫 Limitações Atuais

O agente **NÃO PODE**:
- ❌ Fazer login (requer credenciais)
- ❌ Baixar arquivos
- ❌ Fazer uploads
- ❌ Preencher captchas
- ❌ Interagir com conteúdo em iframes

O agente **PODE**:
- ✅ Navegar entre sites
- ✅ Pesquisar em campos de busca
- ✅ Clicar em elementos visíveis
- ✅ Rolar páginas
- ✅ Digitar em campos de texto públicos
- ✅ Ler e analisar conteúdo da página

## 🎓 Dicas para Comandos Eficazes

### ✅ Bons Comandos
- Seja específico: "entre no youtube e pesquise o canal do alanzoka"
- Use verbos claros: "entre", "pesquise", "clique", "role"
- Mencione o site: "vá para o google"
- Descreva a ação: "clique no primeiro resultado"

### ❌ Evite
- Comandos muito vagos: "faça algo no youtube"
- Múltiplas tarefas não relacionadas
- Ações impossíveis (downloads, logins)
- Comandos muito longos (mais de 3-4 ações)

## 🔮 Próximas Melhorias

- [ ] Suporte para múltiplos provedores de IA (OpenAI, Anthropic, Google)
- [ ] Sistema de memória de longo prazo
- [ ] Capacidade de aprender com feedback do usuário
- [ ] Suporte para tarefas agendadas
- [ ] Integração com APIs externas

## 📝 Licença

MIT License - veja LICENSE para detalhes.
