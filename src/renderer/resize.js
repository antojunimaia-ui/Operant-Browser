import { state } from './shared.js';

export function initResize() {
    const agentResizer = document.getElementById('agent-resizer');
    const resizeOverlay = document.getElementById('resize-overlay');
    const agentSidebar = document.getElementById('agent-sidebar');

    agentResizer.addEventListener('mousedown', (e) => {
        state.isResizing = true;
        resizeOverlay.classList.remove('hidden');
        document.body.style.userSelect = 'none';
    });

    window.addEventListener('mousemove', (e) => {
        if (!state.isResizing) return;

        // Sidebar is on the right, so width is window width minus mouse X
        const newWidth = window.innerWidth - e.clientX;

        // Apply constraints
        if (newWidth >= 250 && newWidth <= 800) {
            state.sidebarWidth = newWidth;
            agentSidebar.style.width = `${state.sidebarWidth}px`;
        }
    });

    window.addEventListener('mouseup', () => {
        if (state.isResizing) {
            state.isResizing = false;
            resizeOverlay.classList.add('hidden');
            document.body.style.userSelect = 'auto';
            localStorage.setItem('agent_sidebar_width', state.sidebarWidth);
        }
    });

    // Load saved width
    const savedWidth = localStorage.getItem('agent_sidebar_width');
    if (savedWidth) {
        state.sidebarWidth = parseInt(savedWidth);
        agentSidebar.style.width = `${state.sidebarWidth}px`;
    }
}
