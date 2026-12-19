/* =====================================================
   PROMPTPULSE — MERIDIAN FLOATING ASSISTANT
   ===================================================== */

(() => {

    'use strict';

    const assistantPage = document.getElementById('assistant');

    if (!assistantPage) return;

    if (document.getElementById('pp-quick-launcher')) return;

    const workspace = assistantPage.querySelector('.mc-workspace');

    const newConversation = document.getElementById('mc-new');

    if (!workspace || !newConversation) {

        console.warn(
            'Quick assistant must load after assistant.js.'
        );

        return;
    }

    const originalParent = workspace.parentNode;

    const originalPosition = document.createComment(
        'Meridian assistant workspace'
    );

    originalParent.insertBefore(
        originalPosition,
        workspace
    );

    /* SVG ICONS */

    const icons = {

        pulse: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="M2 12h5l3-8 4 16 3-8h5"/>
            </svg>
        `,

        close: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18"/>
            </svg>
        `,

        expand: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="
                    M15 3h6v6
                    M21 3l-7 7
                    M9 21H3v-6
                    M3 21l7-7
                "/>
            </svg>
        `,

        newChat: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="M12 5v14M5 12h14"/>
            </svg>
        `

    };

    /* CREATE FLOATING BUTTON */

    const launcher = document.createElement('button');

    launcher.type = 'button';

    launcher.id = 'pp-quick-launcher';

    launcher.className = 'pp-quick-launcher';

    launcher.setAttribute(
        'aria-label',
        'Open PromptPulse assistant'
    );

    launcher.setAttribute('aria-expanded', 'false');

    launcher.setAttribute(
        'aria-controls',
        'pp-quick-panel'
    );

    launcher.innerHTML = `

        <span class="pp-quick-launcher-mark">
            ${icons.pulse}
        </span>

        <span id="pp-quick-launcher-label">
            Ask Pulse
        </span>

    `;

    /* CREATE FLOATING CHAT WINDOW */

    const panel = document.createElement('section');

    panel.id = 'pp-quick-panel';

    panel.className = 'pp-quick-panel';

    panel.setAttribute('role', 'region');

    panel.setAttribute(
        'aria-label',
        'PromptPulse quick assistant'
    );

    panel.hidden = true;

    panel.innerHTML = `

        <header class="pp-quick-header">

            <div class="pp-quick-brand">

                <span class="pp-quick-brand-mark">
                    ${icons.pulse}
                </span>

                <div>
                    <h2>PromptPulse</h2>
                    <small>Workspace assistant</small>
                </div>

            </div>

            <div class="pp-quick-actions">

                <button type="button"
                        id="pp-quick-new"
                        class="pp-quick-action"
                        title="New conversation"
                        aria-label="New conversation">

                    ${icons.newChat}

                </button>

                <button type="button"
                        id="pp-quick-expand"
                        class="pp-quick-action"
                        title="Open full assistant"
                        aria-label="Open full assistant">

                    ${icons.expand}

                </button>

                <button type="button"
                        id="pp-quick-close"
                        class="pp-quick-action"
                        title="Close assistant"
                        aria-label="Close assistant">

                    ${icons.close}

                </button>

            </div>

        </header>

    `;

    document.body.append(panel, launcher);

    const launcherMark = launcher.querySelector(
        '.pp-quick-launcher-mark'
    );

    const launcherLabel = document.getElementById(
        'pp-quick-launcher-label'
    );

    const quickNew = document.getElementById('pp-quick-new');

    const quickExpand = document.getElementById(
        'pp-quick-expand'
    );

    const quickClose = document.getElementById(
        'pp-quick-close'
    );

    let opened = false;

    /* OPEN ASSISTANT */

    function openAssistant() {

        if (opened) return;

        if (!assistantPage.hidden) return;

        opened = true;

        // Reuse the original assistant and its event listeners.
        panel.appendChild(workspace);

        panel.hidden = false;

        launcher.setAttribute('aria-expanded', 'true');

        launcher.setAttribute(
            'aria-label',
            'Close PromptPulse assistant'
        );

        launcherMark.innerHTML = icons.close;

        launcherLabel.textContent = 'Close chat';

        quickNew.disabled = newConversation.disabled;

        requestAnimationFrame(() => {

            const messages = document.getElementById(
                'mc-messages'
            );

            const input = document.getElementById(
                'chat-input'
            );

            if (messages) {

                messages.scrollTop = messages.scrollHeight;
            }

            if (input && !input.disabled) {

                input.focus({
                    preventScroll: true
                });

            } else {

                quickClose.focus({
                    preventScroll: true
                });
            }
        });
    }

    /* CLOSE ASSISTANT */

    function closeAssistant(restoreFocus = true) {

        if (!opened) return;

        opened = false;

        // Return the workspace to the full Assistant page.
        originalParent.insertBefore(
            workspace,
            originalPosition.nextSibling
        );

        panel.hidden = true;

        launcher.setAttribute('aria-expanded', 'false');

        launcher.setAttribute(
            'aria-label',
            'Open PromptPulse assistant'
        );

        launcherMark.innerHTML = icons.pulse;

        launcherLabel.textContent = 'Ask Pulse';

        if (restoreFocus && !launcher.hidden) {

            launcher.focus({
                preventScroll: true
            });
        }
    }

    /* TOGGLE ASSISTANT */

    launcher.addEventListener('click', () => {

        if (opened) {

            closeAssistant();

        } else {

            openAssistant();
        }
    });

    quickClose.addEventListener('click', () => {

        closeAssistant();
    });

    /* NEW CONVERSATION */

    quickNew.addEventListener('click', () => {

        if (!newConversation.disabled) {

            newConversation.click();
        }
    });

    /* EXPAND INTO FULL ASSISTANT */

    quickExpand.addEventListener('click', () => {

        closeAssistant(false);

        window.location.hash = '#assistant';

        requestAnimationFrame(() => {

            const input = document.getElementById(
                'chat-input'
            );

            if (input && !input.disabled) {

                input.focus({
                    preventScroll: true
                });
            }
        });
    });

    /* KEEP THE POPUP AVAILABLE ON DASHBOARD PAGES */

    function synchronizeNavigation() {

        const onAssistantPage =
            window.location.hash === '#assistant';

        if (onAssistantPage) {

            closeAssistant(false);
        }

        launcher.hidden = onAssistantPage;
    }

    window.addEventListener(
        'hashchange',
        synchronizeNavigation
    );

    /* CLOSE WITH ESCAPE */

    document.addEventListener('keydown', event => {

        if (
            event.key === 'Escape' &&
            opened &&
            !document.querySelector('dialog[open]')
        ) {

            event.preventDefault();

            closeAssistant();
        }
    });

    /* KEEP NEW CHAT DISABLED DURING GENERATION */

    const observer = new MutationObserver(() => {

        quickNew.disabled = newConversation.disabled;
    });

    observer.observe(newConversation, {

        attributes: true,

        attributeFilter: ['disabled']
    });

    synchronizeNavigation();

})();