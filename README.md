# 🤖 Operant Browser — Um Navegador Inteligente

<div align="center">

**Um navegador desktop com Agente de IA autônomo integrado, construído com Electron.**

[![Electron](https://img.shields.io/badge/Electron-40.x-47848F?style=flat-square&logo=electron&logoColor=white)](https://www.electronjs.org/)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES2022-F7DF1E?style=flat-square&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![Mistral AI](https://img.shields.io/badge/Mistral%20AI-Integrado-FF7000?style=flat-square)](https://mistral.ai/)
[![OpenRouter](https://img.shields.io/badge/OpenRouter-Integrado-6C47FF?style=flat-square)](https://openrouter.ai/)
[![License](https://img.shields.io/badge/License-ISC-blue?style=flat-square)](LICENSE)

</div>

---

## 📖 Sobre o Projeto

O **Operant Browser** é um navegador desktop de última geração que vai além da navegação comum. Ele integra um **Agente de IA autônomo** capaz de controlar o navegador, realizar pesquisas, preencher formulários, rolar páginas e completar tarefas complexas — tudo em linguagem natural.

Construído com Electron, o navegador oferece uma experiência nativa no Windows com suporte a múltiplas abas, barra de endereços inteligente e uma sidebar de IA completamente redimensionável.

---

## ✨ Funcionalidades

### 🌐 Navegador Completo

- **Múltiplas abas** com favicons e títulos dinâmicos
- **Barra de endereços inteligente** — aceita URLs ou termos de busca diretamente
- **Navegação completa** com botões de Voltar, Avançar e Recarregar
- **Nova janela em nova aba** para links com `target="_blank"`
- **Sessão persistente** (`partition: persist:main`) — mantém login em sites entre sessões
- **Título customizado sem bordas** com overlay nativo do Windows

### 🤖 Agente de IA Autônomo (Operant Agent)

- **Loop autônomo** com até 50 passos para completar tarefas complexas
- **Inspeção profunda de página** — analisa elementos interativos, textos, headings e metadados
- **Raciocínio contextual** — o agente entende o *objetivo*, não apenas palavras-chave
- **Auto-correção** — se uma ação falhar, tenta abordagens alternativas automaticamente
- **Marcadores visuais** opcionais — exibe números sobre os elementos que a IA está analisando
- **Gerenciamento de abas** — o agente pode criar, trocar e fechar abas

### 🔌 Suporte a múltiplos provedores de IA

| Provedor | Modelos |
|---|---|
| **Mistral AI** | Mistral Large, Medium, Small, Pixtral 12B |
| **OpenRouter** | Gemini 2.0 Flash (grátis), Llama 3.2, DeepSeek R1, + 200 modelos carregados dinamicamente via API |

### 🔐 Autenticação

- Tela de login com criação de conta local (e-mail + senha)
- Modo convidado sem necessidade de login
- Credenciais sincronizadas com o agente para uso em sites autenticados

---

## 🏗️ Arquitetura

```
Navegador Inteligente/
├── main.js              # Processo principal do Electron (BrowserWindow, flags de segurança)
├── preload.js           # Bridge segura entre o processo principal e o renderer
├── index.html           # Interface principal (UI completa)
├── renderer.js          # Lógica da UI: abas, navegação, autenticação, sidebar do agente
├── ai-agent.js          # AIAgentManager — loop autônomo, inspeção de página, execução de ações
├── styles.css           # Estilos principais do navegador
├── agent-styles.css     # Estilos da sidebar do Agente de IA
├── build/
│   └── icon.ico         # Ícone do executável
└── dist/                # Saída dos binários (gerado pelo electron-builder)
```

### Fluxo de Execução do Agente

```
Usuário envia comando
       ↓
Agente inspeciona a página ativa
   - URL, título, elementos interativos (até 80)
   - Headings, parágrafos, abas abertas
       ↓
Consulta a API de IA com contexto completo
   - Histórico de passos anteriores
   - Estado atual da página
   - Credenciais do usuário (se disponíveis)
       ↓
IA responde com uma ação em JSON
       ↓
Agente executa a ação
   (navigate / click / type / scroll / search / createTab / ...)
       ↓
Aguarda e volta ao início
   (até status="completed" ou limite de 50 passos)
```

### Sistema de Ações do Agente

| Ação | Descrição |
|---|---|
| `navigate` | Navega para uma URL |
| `search` | Usa o campo de busca da página ativa |
| `click` | Clica em elemento por seletor CSS (com fallback por texto) |
| `hover` | Move o cursor sobre um elemento (para menus dropdown) |
| `type` | Digita texto em um campo de input |
| `scroll` | Rola a página para cima ou para baixo |
| `pressEnter` | Pressiona Enter no elemento ativo / submete formulário |
| `createTab` | Abre uma nova aba |
| `switchTab` | Muda para uma aba pelo ID |
| `closeTab` | Fecha uma aba pelo ID |
| `wait` | Aguarda um tempo em ms |
| `reload` | Recarrega a página ativa |
| `back` / `forward` | Navega no histórico |
| `talk` | Envia uma mensagem ao usuário sem executar ação |

---

## 🚀 Como Usar

### Pré-requisitos

- [Node.js](https://nodejs.org/) v18 ou superior
- npm

### Instalação

```bash
# Clone o repositório
git clone <url-do-repositorio>
cd "Navegador Inteligente"

# Instale as dependências
npm install
```

### Executar em modo desenvolvimento

```bash
npm start
```

> O `electron-reload` está ativo em desenvolvimento — as mudanças no código reiniciam o app automaticamente.

### Build para Windows

```bash
# Gera instalador (.exe NSIS) e versão portátil
npm run build-win
```

Os arquivos serão gerados em `dist/`:

- `Navegador Inteligente-Setup-2.1.3.exe` — instalador com wizard
- `Navegador Inteligente-Portable-2.1.3.exe` — portátil, sem instalação

---

## ⚙️ Configuração do Agente de IA

1. Abra o navegador e clique no ícone 🤖 na barra de ferramentas
2. Vá em **Configurações → Operant Agent**
3. Selecione o **Provedor** (Mistral AI ou OpenRouter)
4. Selecione o **Modelo** desejado
5. Insira sua **API Key**
6. Clique em **Salvar Motor de IA**

### Obter API Keys

- **Mistral AI:** [console.mistral.ai](https://console.mistral.ai/)
- **OpenRouter:** [openrouter.ai/keys](https://openrouter.ai/keys) — oferece modelos gratuitos como Gemini 2.0 Flash

---

## 💬 Exemplos de Comandos

### Comandos simples

```
Entre no YouTube e pesquise por lofi music
Vá para o Google e procure o preço do dólar hoje
Abra o GitHub e busque por projetos de machine learning
```

### Comandos com múltiplas etapas

```
Entre no YouTube, pesquise "tutorial de Python", clique no primeiro vídeo e role para ver os comentários

Vá no Google, procure "melhores práticas JavaScript", entre no primeiro artigo e role até o final

Abra o Stack Overflow, pesquise "async await Python", ordene por votos e clique na resposta mais votada
```

### Comandos avançados com múltiplas abas

```
Abra duas abas: uma com o YouTube e outra com o Google, pesquise em cada uma por "inteligência artificial 2026"

Entre no Gmail, leia o assunto do primeiro e-mail não lido e me diga o que diz
```

---

## 🔍 Inspeção Visual

Ative a **Inspeção Visual** nas configurações do agente para ver em tempo real quais elementos a IA está analisando. Cada elemento interativo recebe um número e um highlight azul na tela.

---

## ⚠️ Limitações Conhecidas

| Suportado | Não Suportado |
|---|---|
| ✅ Navegação entre sites | ❌ Download de arquivos |
| ✅ Pesquisa em campos de busca | ❌ Upload de arquivos |
| ✅ Clique em elementos visíveis | ❌ Interação com iframes aninhados |
| ✅ Preenchimento de formulários | ❌ Resolução de CAPTCHAs |
| ✅ Scroll e leitura de conteúdo | ❌ Extensões do Chrome |
| ✅ Gerenciamento de múltiplas abas | ❌ Notificações push |

---

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| **Electron 40** | Framework desktop (janela nativa + webview) |
| **electron-builder** | Geração de instaladores Windows (NSIS + Portátil) |
| **electron-reload** | Hot-reload em desenvolvimento |
| **Mistral AI API** | Provedor principal de IA |
| **OpenRouter API** | Provedor alternativo com 200+ modelos |
| **Font Awesome 6** | Ícones da interface |
| **Google Fonts (Outfit)** | Tipografia |

---

## 📄 Licença

Distribuído sob a licença **ISC**. Veja o arquivo `LICENSE` para mais detalhes.

---

<div align="center">

Feito com ❤️ por **Junior_7i** · Operant Browser v2.1.3

</div>

