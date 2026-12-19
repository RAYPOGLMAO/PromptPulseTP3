/* PromptPulse — Meridian assistant. Load after app.js. */

(() => {
    'use strict';

    const page = document.getElementById('assistant');

    if (!page || page.dataset.meridianChat) return;

    page.dataset.meridianChat = 'true';

    const KEY = 'promptpulse.meridian.chats.v1';

    const icon = (name) => `
        <svg class="icon" aria-hidden="true">
            <use href="#i-${name}"/>
        </svg>
    `;

    page.innerHTML = `
        <div class="meridian-chat panel">

            <aside class="mc-library" aria-label="Conversation history">

                <div class="mc-library-top">
                    <span class="mc-kicker">THE ARCHIVE</span>
                    <h2>Conversations</h2>

                    <button id="mc-new" class="button primary" type="button">
                        ${icon('plus')} New conversation
                    </button>
                </div>

                <div id="mc-history" class="mc-history"></div>

                <div class="mc-library-foot">
                    <span class="mc-kicker">PRIVATE WORKSPACE</span>
                    <p>History saved in this browser.</p>
                </div>

            </aside>

            <div class="mc-workspace">

                <header class="mc-header">

                    <div class="mc-heading">

                        <span class="mc-seal">
                            ${icon('pulse')}
                        </span>

                        <div>
                            <span class="mc-kicker">
                                NOVASTACK / INTELLIGENCE
                            </span>

                            <h2 id="mc-title">PromptPulse Assistant</h2>
                        </div>

                    </div>

                    <span id="mc-status"
                          class="status neutral"
                          role="status">Ready</span>

                </header>

                <div id="mc-messages"
                     class="mc-messages"
                     role="region"
                     aria-label="Conversation messages"
                     tabindex="0">
                </div>

                <form id="chat-form" class="mc-composer">

                    <label for="chat-input">Your question</label>

                    <div class="mc-input-row">

                        <textarea id="chat-input"
                                  rows="2"
                                  maxlength="8000"
                                  placeholder="Ask about monthly usage, remaining tokens or quotas…"
                                  required></textarea>

                        <button id="mc-send"
                                type="submit"
                                class="button primary">
                            Send ${icon('arrow')}
                        </button>

                        <button id="mc-stop"
                                type="button"
                                class="button secondary"
                                hidden>
                            Stop
                            <span class="mc-stop-icon"
                                  aria-hidden="true"></span>
                        </button>

                    </div>

                    <div class="mc-composer-foot">
                        <span>Enter to send · Shift + Enter for a new line</span>
                        <span>Local AI · MCP</span>
                    </div>

                    <p id="mc-notice"
                       class="mc-notice"
                       role="status"
                       hidden></p>

                </form>

            </div>

        </div>
    `;

    const $ = id => document.getElementById(id);

    const ui = {
        history: $('mc-history'),
        title: $('mc-title'),
        status: $('mc-status'),
        messages: $('mc-messages'),
        form: $('chat-form'),
        input: $('chat-input'),
        send: $('mc-send'),
        stop: $('mc-stop'),
        fresh: $('mc-new'),
        notice: $('mc-notice')
    };

    const el = (tag, cls, value) => {
        const node = document.createElement(tag);

        if (cls) node.className = cls;
        if (value != null) node.textContent = value;

        return node;
    };

    const button = (cls, label, fn) => {
        const node = el('button', cls, label);

        node.type = 'button';
        node.addEventListener('click', fn);

        return node;
    };

    let store = {
        chats: [],
        active: null
    };

    let storageProblem = false;
    let running = null;

    /* =====================================================
       LOCAL CONVERSATION STORAGE
       ===================================================== */

    function load() {
        try {
            const raw = JSON.parse(
                localStorage.getItem(KEY) || 'null'
            );

            if (!raw || !Array.isArray(raw.chats)) return;

            store.chats = raw.chats
                .filter(c =>
                    c &&
                    /^[a-zA-Z0-9_-]{1,100}$/.test(c.id) &&
                    Array.isArray(c.messages)
                )
                .map(c => ({

                    id: c.id,

                    title: String(
                        c.title || 'New conversation'
                    ),

                    updated: Number(c.updated) || Date.now(),

                    messages: c.messages
                        .filter(m =>
                            m &&
                            ['user', 'assistant'].includes(m.role) &&
                            typeof m.text === 'string'
                        )
                        .map(m => ({
                            role: m.role,
                            text: m.text,
                            state: ['stopped', 'error'].includes(m.state)
                                ? m.state
                                : m.state === 'streaming'
                                    ? 'stopped'
                                    : 'done'
                        }))
                }));

            store.active = store.chats.some(
                c => c.id === raw.active
            )
                ? raw.active
                : store.chats[0]?.id || null;

        } catch {
            storageProblem = true;
        }
    }

    function save() {
        try {
            localStorage.setItem(
                KEY,
                JSON.stringify(store)
            );

            storageProblem = false;

        } catch {
            storageProblem = true;
        }
    }

    function notice(text = '') {

        const warning = storageProblem
            ? 'Browser storage is unavailable or full. History may not survive a reload.'
            : '';

        ui.notice.textContent = [text, warning]
            .filter(Boolean)
            .join(' ');

        ui.notice.hidden = !ui.notice.textContent;
    }

    const current = () =>
        store.chats.find(c => c.id === store.active);

    function newId() {
        return 'meridian-' + (
            globalThis.crypto?.randomUUID?.() ||
            Array.from(
                crypto.getRandomValues(new Uint32Array(4)),
                n => n.toString(16).padStart(8, '0')
            ).join('')
        );
    }

    /* =====================================================
       CONVERSATION MANAGEMENT
       ===================================================== */

    function fresh() {

        if (running) return;

        store.active = null;

        save();
        render();

        ui.input.value = '';
        ui.input.focus();
    }

    function choose(id) {

        if (running) return;

        store.active = id;

        save();
        render();

        ui.input.value = '';
        ui.input.focus();
    }

    function remove(chat) {

        if (running || !window.confirm(
            'Remove this conversation from this browser? Server-side memory will remain.'
        )) return;

        store.chats = store.chats.filter(
            c => c.id !== chat.id
        );

        if (store.active === chat.id) {
            store.active = null;
        }

        save();
        render();
    }

    /* =====================================================
       CONVERSATION SIDEBAR
       ===================================================== */

    function renderHistory() {

        ui.history.replaceChildren();

        const chats = [...store.chats].sort(
            (a, b) => b.updated - a.updated
        );

        if (!chats.length) {

            ui.history.append(
                el(
                    'p',
                    'mc-no-history',
                    'Your conversations will appear here.'
                )
            );

            return;
        }

        const today = new Date().toDateString();

        let previous = '';

        for (const chat of chats) {

            const group =
                new Date(chat.updated).toDateString() === today
                    ? 'Today'
                    : 'Earlier';

            if (group !== previous) {

                ui.history.append(
                    el('div', 'mc-history-label', group)
                );

                previous = group;
            }

            const row = el(
                'div',
                'mc-history-row' +
                (chat.id === store.active ? ' is-active' : '')
            );

            const select = button(
                'mc-history-select',
                null,
                () => choose(chat.id)
            );

            select.innerHTML = icon('chat');

            select.append(
                el(
                    'span',
                    'mc-history-title',
                    chat.title
                )
            );

            select.title = chat.title;

            if (chat.id === store.active) {
                select.setAttribute('aria-current', 'true');
            }

            select.disabled = !!running;

            const del = button(
                'mc-history-delete',
                null,
                () => remove(chat)
            );

            del.innerHTML = icon('close');

            del.title = 'Delete local conversation';

            del.setAttribute(
                'aria-label',
                'Delete conversation: ' + chat.title
            );

            del.disabled = !!running;

            row.append(select, del);

            ui.history.append(row);
        }
    }

    /* =====================================================
       SAFE MARKDOWN RENDERING
       ===================================================== */

    function inline(parent, text) {

        const pattern =
            /(`[^`\n]+`|\*\*[^*\n]+\*\*|\*[^*\n]+\*)/g;

        let last = 0;

        for (const match of text.matchAll(pattern)) {

            parent.append(
                document.createTextNode(
                    text.slice(last, match.index)
                )
            );

            const token = match[0];

            const tag = token.startsWith('`')
                ? 'code'
                : token.startsWith('**')
                    ? 'strong'
                    : 'em';

            const n = tag === 'strong' ? 2 : 1;

            parent.append(
                el(tag, '', token.slice(n, -n))
            );

            last = match.index + token.length;
        }

        parent.append(
            document.createTextNode(text.slice(last))
        );
    }

    function markdown(target, text) {

        target.replaceChildren();

        let list = null;
        let pre = null;
        let paragraph = null;

        for (const line of text
            .replace(/\r\n?/g, '\n')
            .split('\n')) {

            if (/^\s*```/.test(line)) {

                list = null;
                paragraph = null;

                if (pre) {

                    pre = null;

                } else {

                    const block = el('pre');

                    pre = el('code');

                    block.append(pre);

                    target.append(block);
                }

                continue;
            }

            if (pre) {

                pre.append(
                    document.createTextNode(line + '\n')
                );

                continue;
            }

            if (!line.trim()) {

                list = null;
                paragraph = null;

                continue;
            }

            const heading = /^(#{1,6})\s+(.+)$/.exec(line);

            if (heading) {

                list = null;
                paragraph = null;

                const h = el(
                    'h' + Math.min(6, heading[1].length + 2)
                );

                inline(h, heading[2]);

                target.append(h);

                continue;
            }

            const item =
                /^\s*(?:([-*+])|(\d+)\.)\s+(.+)$/.exec(line);

            if (item) {

                paragraph = null;

                const tag = item[2] ? 'OL' : 'UL';

                if (!list || list.tagName !== tag) {

                    list = el(tag.toLowerCase());

                    if (item[2]) {
                        list.start = Number(item[2]);
                    }

                    target.append(list);
                }

                const li = el('li');

                inline(li, item[3]);

                list.append(li);

                continue;
            }

            list = null;

            if (!paragraph) {

                paragraph = el('p');

                target.append(paragraph);

            } else {

                paragraph.append(
                    document.createTextNode('\n')
                );
            }

            inline(paragraph, line);
        }
    }

    /* =====================================================
       WELCOME SCREEN
       ===================================================== */

    function welcome() {

        const root = el('div', 'mc-welcome');

        root.innerHTML = `

            <div class="mc-engraving" aria-hidden="true">

                <svg viewBox="0 0 240 110"
                     fill="none"
                     xmlns="http://www.w3.org/2000/svg">

                    <g stroke="currentColor" stroke-width=".65">

                        <path d="
                            M0 94C56 94 69 13 120 13S184 94 240 94
                            M0 85C56 85 69 22 120 22S184 85 240 85
                            M0 76C56 76 69 31 120 31S184 76 240 76
                            M0 67C56 67 69 40 120 40S184 67 240 67
                            M0 58C56 58 69 49 120 49S184 58 240 58
                        "/>

                        <circle cx="120" cy="55" r="47"/>

                        <circle cx="120"
                                cy="55"
                                r="54"
                                stroke-dasharray="1 4"/>

                    </g>

                    <path d="M92 55h15l6-15 11 30 7-15h17"
                          stroke="currentColor"
                          stroke-width="1.8"
                          stroke-linecap="round"
                          stroke-linejoin="round"/>

                </svg>

            </div>

            <span class="mc-kicker">
                A CLEARER VIEW OF YOUR WORKSPACE
            </span>

            <h2>Intelligence, with context.</h2>

            <p>
                Ask a question about your engineers' monthly usage,
                available tokens or quota status.
            </p>

            <div class="mc-suggestions"></div>

        `;

        const suggestions = root.querySelector('.mc-suggestions');

        const prompts = [

            [
                '01',
                'Monthly consumption',
                'How many tokens has Nour Ben Salem used this month?'
            ],

            [
                '02',
                'Quota status',
                'Has Meriem Jlassi reached her monthly quota?'
            ],

            [
                '03',
                'Remaining capacity',
                'How many tokens does Yassine Trabelsi have left?'
            ],

            [
                '04',
                'Understand quotas',
                'What happens when an engineer reaches the monthly quota?'
            ]

        ];

        for (const [number, label, prompt] of prompts) {

            const b = button(
                'mc-suggestion',
                null,
                () => {
                    ui.input.value = prompt;
                    ui.input.focus();
                }
            );

            b.append(
                el('span', 'mc-suggestion-number', number),
                el('span', '', label)
            );

            b.title = prompt;

            const arrow = el(
                'span',
                'mc-suggestion-arrow'
            );

            arrow.innerHTML = icon('arrow');

            b.append(arrow);

            suggestions.append(b);
        }

        return root;
    }

    /* =====================================================
       CHAT MESSAGES
       ===================================================== */

    function messageNode(message) {

        const row = el(
            'article',
            'mc-message mc-' + message.role
        );

        const badge = el('span', 'mc-avatar');

        if (message.role === 'assistant') {

            badge.innerHTML = icon('pulse');

        } else {

            badge.textContent = 'U';
        }

        badge.setAttribute('aria-hidden', 'true');

        const wrap = el('div', 'mc-message-main');

        wrap.append(
            el(
                'div',
                'mc-message-label',
                message.role === 'assistant'
                    ? 'PromptPulse'
                    : 'You'
            )
        );

        const body = el('div', 'mc-message-body');

        wrap.append(body);

        row.append(badge, wrap);

        const meta = el('div', 'mc-message-meta');

        wrap.append(meta);

        function update(final = false) {

            if (message.role === 'assistant' && final) {

                markdown(body, message.text);

            } else {

                body.textContent =
                    message.text ||
                    (
                        message.state === 'streaming'
                            ? 'Thinking…'
                            : ''
                    );
            }

            body.classList.toggle(
                'mc-streaming',
                message.state === 'streaming'
            );

            meta.replaceChildren();

            if (message.state === 'stopped') {

                meta.append(
                    el('span', '', 'Generation stopped')
                );
            }

            if (message.state === 'error') {

                meta.append(
                    el('span', '', 'Response incomplete')
                );
            }

            if (
                message.role === 'assistant' &&
                final &&
                message.text
            ) {

                const copy = button(

                    'mc-copy',

                    'Copy',

                    async () => {

                        try {

                            await navigator.clipboard.writeText(
                                message.text
                            );

                            copy.textContent = 'Copied';

                            setTimeout(() => {
                                copy.textContent = 'Copy';
                            }, 1200);

                        } catch {

                            notice(
                                'Clipboard unavailable. Select the response to copy it manually.'
                            );
                        }
                    }
                );

                meta.append(copy);
            }
        }

        update(message.state !== 'streaming');

        return {
            row,
            update
        };
    }

    function scrollBottom() {

        ui.messages.scrollTop = ui.messages.scrollHeight;
    }

    function renderMessages() {

        ui.messages.replaceChildren();

        const chat = current();

        ui.title.textContent =
            chat?.title || 'PromptPulse Assistant';

        if (!chat?.messages.length) {

            ui.messages.append(welcome());

        } else {

            for (const m of chat.messages) {

                ui.messages.append(
                    messageNode(m).row
                );
            }
        }

        scrollBottom();
    }

    function syncControls() {

        const busy = !!running;

        ui.fresh.disabled = busy;
        ui.send.hidden = busy;
        ui.stop.hidden = !busy;
        ui.input.disabled = busy;

        ui.status.textContent = busy
            ? 'Responding'
            : 'Ready';

        ui.status.className = 'status ' + (
            busy ? 'warning' : 'neutral'
        );

        renderHistory();
    }

    function render() {

        renderMessages();
        syncControls();
        notice();
    }

    /* =====================================================
       SSE STREAMING PARSER
       ===================================================== */

    async function readEvents(response, onData) {

        if (!response.body) {

            throw new Error(
                'Streaming is unavailable in this browser.'
            );
        }

        const reader = response.body.getReader();

        const decoder = new TextDecoder();

        let buffer = '';
        let lines = [];
        let eventType = '';

        function dispatch() {

            if (eventType === 'error') {

                throw new Error(
                    lines.join('\n') || 'Server stream error.'
                );
            }

            if (lines.length) {

                onData(lines.join('\n'));
            }

            lines = [];
            eventType = '';
        }

        function consume(line) {

            if (line.endsWith('\r')) {

                line = line.slice(0, -1);
            }

            if (!line) {

                dispatch();
                return;
            }

            if (line.startsWith(':')) {

                return;
            }

            const i = line.indexOf(':');

            const field = i === -1
                ? line
                : line.slice(0, i);

            let value = i === -1
                ? ''
                : line.slice(i + 1);

            if (value.startsWith(' ')) {

                value = value.slice(1);
            }

            if (field === 'data') {

                lines.push(value);

            } else if (field === 'event') {

                eventType = value;
            }
        }

        try {

            while (true) {

                const {value, done} = await reader.read();

                buffer += decoder.decode(
                    value || new Uint8Array(),
                    {stream: !done}
                );

                let i;

                while ((i = buffer.indexOf('\n')) !== -1) {

                    consume(buffer.slice(0, i));

                    buffer = buffer.slice(i + 1);
                }

                if (done) {

                    if (buffer) consume(buffer);

                    if (lines.length || eventType) {

                        dispatch();
                    }

                    break;
                }
            }

        } finally {

            try {

                await reader.cancel();

            } catch {
            }

            reader.releaseLock();
        }
    }

    /* =====================================================
       SEND MESSAGE TO SPRING AI
       ===================================================== */

    async function send(question) {

        if (running || !question.trim()) return;

        if (question.length > 8000) {

            notice(
                'Question must contain at most 8,000 characters.'
            );

            return;
        }

        let chat = current();

        if (!chat) {

            chat = {
                id: newId(),

                title: question
                    .replace(/\s+/g, ' ')
                    .slice(0, 52),

                updated: Date.now(),

                messages: []
            };

            store.chats.push(chat);

            store.active = chat.id;
        }

        const user = {
            role: 'user',
            text: question,
            state: 'done'
        };

        const answer = {
            role: 'assistant',
            text: '',
            state: 'streaming'
        };

        chat.messages.push(user, answer);

        chat.updated = Date.now();

        const controller = new AbortController();

        running = controller;

        ui.input.value = '';

        save();
        notice();

        renderMessages();
        syncControls();

        const view = messageNode(answer);

        ui.messages.lastElementChild.replaceWith(view.row);

        let errorText = '';

        try {

            const query = new URLSearchParams({
                question,
                conversationId: chat.id
            });

            const response = await fetch(
                '/api/ai/stream?' + query,
                {
                    headers: {
                        Accept: 'text/event-stream'
                    },

                    cache: 'no-store',

                    signal: controller.signal
                }
            );

            if (!response.ok) {

                throw new Error(
                    'Assistant request failed (HTTP ' +
                    response.status + ').'
                );
            }

            if (
                !(response.headers.get('content-type') || '')
                    .includes('text/event-stream')
            ) {

                throw new Error(
                    'Expected an event stream from the assistant.'
                );
            }

            await readEvents(response, chunk => {

                const nearBottom =
                    ui.messages.scrollHeight -
                    ui.messages.scrollTop -
                    ui.messages.clientHeight < 100;

                answer.text += chunk;

                view.update();

                if (nearBottom) {

                    scrollBottom();
                }
            });

            if (!answer.text.trim()) {

                throw new Error(
                    'The assistant returned no text.'
                );
            }

            answer.state = 'done';

        } catch (error) {

            if (controller.signal.aborted) {

                answer.state = 'stopped';

                errorText =
                    'Stopped in this browser. Server-side conversation memory may differ.';

            } else {

                answer.state = 'error';

                errorText =
                    (error.message || 'Connection failed.') +
                    ' Check that PromptPulse, MCP and Ollama are running.';
            }

        } finally {

            running = null;

            chat.updated = Date.now();

            save();

            view.update(true);

            syncControls();

            notice(errorText);

            scrollBottom();

            if (!page.hidden) {

                ui.input.focus();
            }
        }
    }

    /* =====================================================
       EVENT LISTENERS
       ===================================================== */

    ui.fresh.addEventListener(
        'click',
        fresh
    );

    ui.stop.addEventListener(
        'click',
        () => running?.abort()
    );

    ui.form.addEventListener(
        'submit',
        event => {

            event.preventDefault();

            send(ui.input.value.trim());
        }
    );

    ui.input.addEventListener(
        'keydown',
        event => {

            if (
                event.key === 'Enter' &&
                !event.shiftKey &&
                !event.isComposing
            ) {

                event.preventDefault();

                if (!running) {

                    ui.form.requestSubmit();
                }
            }
        }
    );

    /* =====================================================
       INITIALIZATION
       ===================================================== */

    load();

    render();

})();