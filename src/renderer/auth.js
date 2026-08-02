import { state } from './shared.js';

// Sync AI credentials with auth state
export function syncAiCredentials(email, password) {
    if (!email) return;

    // Save to keys that the AI Agent reads
    localStorage.setItem('user_email', email);
    if (password) localStorage.setItem('user_password', password);

    if (state.agentManager) {
        state.agentManager.userEmail = email;
        state.agentManager.userPassword = password || '';
    }
}

export function initAuth() {
    // Login Elements
    const loginScreen = document.getElementById('login-screen');
    const operantEmailInput = document.getElementById('operant-email');
    const operantPasswordInput = document.getElementById('operant-password');
    const operantLoginBtn = document.getElementById('operant-login-btn');
    const skipLoginBtn = document.getElementById('skip-login-btn');
    const loadingScreen = document.getElementById('loading-screen');
    const appContainer = document.getElementById('app-container');

    // Auth UI Toggle Elements
    const authBtnText = document.getElementById('auth-btn-text');
    const authToggleText = document.getElementById('auth-toggle-text');
    const authToggleLink = document.getElementById('auth-toggle-link');

    let isSignUpMode = false;

    if (authToggleLink) {
        authToggleLink.addEventListener('click', (e) => {
            e.preventDefault();
            isSignUpMode = !isSignUpMode;

            if (isSignUpMode) {
                authBtnText.textContent = 'Criar Operant Account';
                authToggleText.textContent = 'Já tem uma conta?';
                authToggleLink.textContent = 'Fazer login';
            } else {
                authBtnText.textContent = 'Entrar na Operant Account';
                authToggleText.textContent = 'Ainda não tem uma conta?';
                authToggleLink.textContent = 'Criar conta';
            }
        });
    }

    // Auth Flow Logic
    const loggedInView = document.getElementById('logged-in-view');
    const loggedOutView = document.getElementById('logged-out-view');
    const displayUserEmail = document.getElementById('display-user-email');
    const logoutBtn = document.getElementById('logout-btn');
    const settingsOperantEmailInput = document.getElementById('settings-operant-email');
    const settingsOperantPasswordInput = document.getElementById('settings-operant-password');
    const settingsOperantLoginBtn = document.getElementById('settings-operant-login-btn');

    function updateAuthStateUI() {
        const userEmail = localStorage.getItem('operant_user_email');
        if (userEmail) {
            if (loggedInView) loggedInView.classList.remove('hidden');
            if (loggedOutView) loggedOutView.classList.add('hidden');
            if (displayUserEmail) displayUserEmail.textContent = userEmail;
        } else {
            if (loggedInView) loggedInView.classList.add('hidden');
            if (loggedOutView) loggedOutView.classList.remove('hidden');
        }
    }

    function hideLoginShowApp() {
        const email = operantEmailInput.value.trim();
        const password = operantPasswordInput.value.trim();
        const isInfinite = (email === 'loading-infinite' && password === 'loading-infinite');

        loginScreen.style.opacity = '0';
        loginScreen.style.transition = 'opacity 0.5s ease-out';

        setTimeout(() => {
            loginScreen.classList.add('hidden');

            // Mostrar Loading Screen
            loadingScreen.classList.remove('hidden');
            loadingScreen.style.opacity = '1';

            // Se for debug infinito, não agendamos o encerramento do loading
            if (isInfinite) {
                console.log('♾️ Debug: Loading infinito ativado.');
                return;
            }

            // Simular inicialização/carregamento normal
            setTimeout(() => {
                loadingScreen.style.opacity = '0';

                setTimeout(() => {
                    loadingScreen.classList.add('hidden');
                    appContainer.classList.remove('hidden');
                    updateAuthStateUI();
                }, 500);
            }, 2500); // Tempo do Loading

        }, 500);
    }

    // Auto-login startup block
    const operantSessionEmail = localStorage.getItem('operant_user_email');
    if (operantSessionEmail) {
        loginScreen.classList.add('hidden');
        loadingScreen.classList.remove('hidden');
        setTimeout(() => {
            loadingScreen.classList.add('hidden');
            appContainer.classList.remove('hidden');
            updateAuthStateUI();
        }, 1500);
    }

    // Visual Inspection Toggle
    const visualInspectionToggle = document.getElementById('toggle-visual-inspection');
    if (visualInspectionToggle) {
        visualInspectionToggle.checked = localStorage.getItem('agent_visual_inspection') === 'true';
        visualInspectionToggle.addEventListener('change', () => {
            localStorage.setItem('agent_visual_inspection', visualInspectionToggle.checked);
            if (state.agentManager) {
                state.agentManager.visualInspection = visualInspectionToggle.checked;
            }
        });
    }

    // Login button handler (signup/login)
    operantLoginBtn.addEventListener('click', () => {
        const email = operantEmailInput.value.trim();
        const password = operantPasswordInput.value.trim();

        if (!email || !password) {
            alert('Por favor, preencha todos os campos.');
            return;
        }

        let accounts = JSON.parse(localStorage.getItem('operant_accounts') || '{}');

        if (isSignUpMode) {
            if (accounts[email]) {
                alert('Este e-mail já está cadastrado.');
                return;
            }
            accounts[email] = password;
            localStorage.setItem('operant_accounts', JSON.stringify(accounts));
            alert('Conta Operant criada com sucesso!');
            localStorage.setItem('operant_user_email', email);

            // Sincronizar com IA
            syncAiCredentials(email, password);

            hideLoginShowApp();
        } else {
            // Debug Magic: loading-infinite
            if (email === 'loading-infinite' && password === 'loading-infinite') {
                hideLoginShowApp();
                return;
            }

            if (accounts[email] && accounts[email] === password) {
                localStorage.setItem('operant_user_email', email);

                // Sincronizar com IA
                syncAiCredentials(email, password);

                hideLoginShowApp();
            } else {
                alert('E-mail ou senha incorretos.');
            }
        }
    });

    // Logout button handler
    logoutBtn.addEventListener('click', () => {
        localStorage.removeItem('operant_user_email');

        // Limpar também credenciais da IA
        localStorage.removeItem('user_email');
        localStorage.removeItem('user_password');
        if (state.agentManager) {
            state.agentManager.userEmail = '';
            state.agentManager.userPassword = '';
        }

        updateAuthStateUI();
        // Reiniciar para tela de login
        location.reload();
    });

    // Skip login button handler
    skipLoginBtn.addEventListener('click', () => {
        hideLoginShowApp();
    });

    // Settings login button handler
    if (settingsOperantLoginBtn) {
        settingsOperantLoginBtn.addEventListener('click', () => {
            const email = settingsOperantEmailInput.value.trim();
            const password = settingsOperantPasswordInput.value.trim();

            let accounts = JSON.parse(localStorage.getItem('operant_accounts') || '{}');

            let success = false;

            if (accounts[email]) {
                if (accounts[email] === password) {
                    success = true;
                } else {
                    alert('Senha incorreta.');
                }
            } else {
                // Conta nova/desconhecida na tela de settings -> Criar/Vincular
                if (confirm('Esta conta ainda não existe. Deseja criar uma nova Conta Operant com estes dados?')) {
                    accounts[email] = password;
                    localStorage.setItem('operant_accounts', JSON.stringify(accounts));
                    success = true;
                }
            }

            if (success) {
                localStorage.setItem('operant_user_email', email);
                syncAiCredentials(email, password);
                updateAuthStateUI();

                // Limpa campos
                settingsOperantEmailInput.value = '';
                settingsOperantPasswordInput.value = '';
            }
        });
    }
}
