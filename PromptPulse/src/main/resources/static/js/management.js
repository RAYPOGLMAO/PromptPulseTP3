/* =====================================================
   PROMPTPULSE — MERIDIAN WORKSPACE MANAGEMENT
   ===================================================== */

(() => {

    'use strict';

    const $ = id => document.getElementById(id);

    if ($('mg-dialog')) return;

    const engineerPage = $('engineers');
    const modelPage = $('models');

    const engineerTable = $('engineer-table');
    const modelGrid = $('model-grid');

    if (
        !engineerPage ||
        !modelPage ||
        !engineerTable ||
        !modelGrid
    ) return;

    /* =====================================================
       ICON LIBRARY
       ===================================================== */

    const icons = {

        plus: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="M12 5v14M5 12h14"/>
            </svg>
        `,

        edit: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="
                    M12 20H4v-8
                    L15 1l8 8-11 11Z
                    M13 3l8 8
                " transform="translate(1 1) scale(.85)"/>
            </svg>
        `,

        close: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="m6 6 12 12M18 6 6 18"/>
            </svg>
        `,

        power: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="
                    M12 3v9
                    M6 6a9 9 0 1 0 12 0
                "/>
            </svg>
        `,

        check: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="m5 12 4 4L19 6"/>
            </svg>
        `,

        warning: `
            <svg class="icon" viewBox="0 0 24 24"
                 aria-hidden="true">
                <path d="
                    M12 3 2 21h20L12 3Z
                    M12 9v5
                    M12 17h.01
                "/>
            </svg>
        `

    };

    /* =====================================================
       DOM HELPERS
       ===================================================== */

    function element(tag, className, text) {

        const node = document.createElement(tag);

        if (className) {
            node.className = className;
        }

        if (text !== undefined && text !== null) {
            node.textContent = text;
        }

        return node;
    }

    function makeButton(
        className,
        label,
        icon,
        handler
    ) {

        const button = document.createElement('button');

        button.type = 'button';

        button.className = className;

        if (icon) {
            button.innerHTML = icon;
        }

        button.append(
            document.createTextNode(label)
        );

        button.addEventListener(
            'click',
            handler
        );

        return button;
    }

    /* =====================================================
       CREATE MANAGEMENT DIALOG
       ===================================================== */

    const dialog = document.createElement('dialog');

    dialog.id = 'mg-dialog';

    dialog.className = 'mg-dialog';

    dialog.setAttribute(
        'aria-labelledby',
        'mg-title'
    );

    dialog.innerHTML = `

        <form id="mg-form">

            <header class="mg-header">

                <div>

                    <span class="mg-kicker">
                        WORKSPACE MANAGEMENT
                    </span>

                    <h2 id="mg-title">
                        Manage workspace
                    </h2>

                    <p id="mg-description"></p>

                </div>

                <button type="button"
                        id="mg-close"
                        class="mg-close"
                        aria-label="Close dialog">

                    ${icons.close}

                </button>

            </header>

            <div class="mg-body" id="mg-body">
            </div>

            <p id="mg-error"
               class="mg-form-error"
               role="alert"
               hidden></p>

            <footer class="mg-footer">

                <button type="button"
                        class="button secondary"
                        id="mg-cancel">

                    Cancel

                </button>

                <button type="submit"
                        class="button primary"
                        id="mg-submit">

                    Save changes

                </button>

            </footer>

        </form>

    `;

    document.body.append(dialog);

    const form = $('mg-form');
    const body = $('mg-body');
    const submit = $('mg-submit');
    const errorBox = $('mg-error');

    let session = null;
    let saving = false;

    /* =====================================================
       ACTIVE STATUS FIELD
       ===================================================== */

    function activeField(kind) {

        return `

            <label class="mg-active-option">

                <div>

                    <strong>Active status</strong>

                    <small>
                        ${kind === 'engineer'
            ? 'Allow this engineer to record AI usage.'
            : 'Allow this model to be used in new records.'}
                    </small>

                </div>

                <span class="mg-switch">

                    <input type="checkbox"
                           id="mg-active"
                           aria-label="Active status">

                    <span class="mg-switch-track"></span>

                </span>

            </label>

        `;
    }

    /* =====================================================
       DIALOG STATE
       ===================================================== */

    function prepareDialog(
        title,
        description,
        actionLabel,
        danger = false
    ) {

        $('mg-title').textContent = title;

        $('mg-description').textContent = description;

        submit.textContent = actionLabel;

        submit.className = danger
            ? 'button mg-danger-button'
            : 'button primary';

        submit.disabled = false;

        $('mg-close').disabled = false;
        $('mg-cancel').disabled = false;

        errorBox.hidden = true;

        errorBox.textContent = '';

        body.replaceChildren();
    }

    function closeDialog() {

        if (saving) return;

        dialog.close();

        session = null;
    }

    function canOpenDialog() {

        if (saving || dialog.open) {
            return false;
        }

        if (state.loading) {

            notify(
                'Please wait until the workspace finishes loading.',
                true
            );

            return false;
        }

        return true;
    }

    /* =====================================================
       ENGINEER FORM
       ===================================================== */

    function openEngineerForm(engineer = null) {

        if (!canOpenDialog()) return;

        const editing = engineer !== null;

        session = {
            kind: 'engineer',
            operation: editing ? 'edit' : 'create',
            id: engineer?.id ?? null
        };

        prepareDialog(

            editing
                ? 'Edit engineer'
                : 'Add engineer',

            editing
                ? 'Update profile, quota and model access.'
                : 'Create an engineer and configure AI model access.',

            editing
                ? 'Save changes'
                : 'Create engineer'
        );

        body.innerHTML = `

            <label class="mg-field">

                Full name

                <input type="text"
                       id="mg-full-name"
                       maxlength="255"
                       placeholder="Enter full name"
                       required>

            </label>

            <div class="mg-field-grid">

                <label class="mg-field">

                    Team

                    <input type="text"
                           id="mg-team"
                           maxlength="255"
                           placeholder="e.g. Platform"
                           required>

                </label>

                <label class="mg-field">

                    Monthly token limit

                    <input type="number"
                           id="mg-quota"
                           min="1"
                           max="2147483647"
                           step="1"
                           placeholder="25000"
                           required>

                </label>

            </div>

            ${activeField('engineer')}

            <fieldset class="mg-section">

                <legend class="mg-section-title">
                    Authorized models
                </legend>

                <p class="mg-section-description">
                    Select the AI models this engineer may use.
                </p>

                <div id="mg-model-options"
                     class="mg-model-options">
                </div>

                <p id="mg-assignment-count"
                   class="mg-assignment-count">
                </p>

            </fieldset>

        `;

        $('mg-full-name').value =
            engineer?.fullName ?? '';

        $('mg-team').value =
            engineer?.team ?? '';

        $('mg-quota').value =
            engineer?.monthlyTokenLimit ?? 25000;

        $('mg-active').checked =
            engineer?.active ?? true;

        renderModelOptions(
            engineer?.modelIds ?? []
        );

        dialog.showModal();

        $('mg-full-name').focus();
    }

    /* =====================================================
       MODEL ASSIGNMENT OPTIONS
       ===================================================== */

    function renderModelOptions(selectedIds) {

        const container = $('mg-model-options');

        const selected = new Set(
            selectedIds.map(Number)
        );

        container.replaceChildren();

        if (!state.models.length) {

            container.append(
                element(
                    'p',
                    'empty',
                    'No AI models available yet.'
                )
            );
        }

        for (const model of state.models) {

            const label = element(
                'label',
                'mg-model-option'
            );

            const checkbox =
                document.createElement('input');

            checkbox.type = 'checkbox';

            checkbox.name = 'mg-model';

            checkbox.value = model.id;

            checkbox.checked = selected.has(
                Number(model.id)
            );

            const mark = element(
                'span',
                'mg-model-monogram',
                String(model.provider || '?')
                    .charAt(0)
                    .toUpperCase()
            );

            const details = element(
                'div',
                'mg-model-details'
            );

            details.append(

                element(
                    'strong',
                    '',
                    model.modelName
                ),

                element(
                    'small',
                    '',
                    model.active
                        ? model.provider
                        : model.provider + ' · Inactive'
                )
            );

            checkbox.addEventListener(
                'change',
                updateAssignmentCount
            );

            label.append(
                checkbox,
                mark,
                details
            );

            container.append(label);
        }

        updateAssignmentCount();
    }

    function updateAssignmentCount() {

        const selected = body.querySelectorAll(
            'input[name="mg-model"]:checked'
        ).length;

        $('mg-assignment-count').textContent =

            selected === 1
                ? '1 model selected'
                : `${selected} models selected`;
    }

    /* =====================================================
       AI MODEL FORM
       ===================================================== */

    function openModelForm(model = null) {

        if (!canOpenDialog()) return;

        const editing = model !== null;

        session = {
            kind: 'model',
            operation: editing ? 'edit' : 'create',
            id: model?.id ?? null
        };

        prepareDialog(

            editing
                ? 'Edit AI model'
                : 'Add AI model',

            editing
                ? 'Update model information and availability.'
                : 'Register another AI model in the workspace.',

            editing
                ? 'Save changes'
                : 'Create AI model'
        );

        body.innerHTML = `

            <label class="mg-field">

                Provider

                <input type="text"
                       id="mg-provider"
                       maxlength="255"
                       placeholder="e.g. Google, OpenAI, Mistral"
                       required>

            </label>

            <label class="mg-field">

                Model name

                <input type="text"
                       id="mg-model-name"
                       maxlength="255"
                       placeholder="e.g. Gemini, GPT-4"
                       required>

            </label>

            ${activeField('model')}

            <div class="mg-confirmation-note">

                Registered models become available for
                engineer assignments and usage records.

            </div>

        `;

        $('mg-provider').value =
            model?.provider ?? '';

        $('mg-model-name').value =
            model?.modelName ?? '';

        $('mg-active').checked =
            model?.active ?? true;

        dialog.showModal();

        $('mg-provider').focus();
    }

    /* =====================================================
       ACTIVATE / DEACTIVATE CONFIRMATION
       ===================================================== */

    function openStatusDialog(kind, record) {

        if (!canOpenDialog()) return;

        const active = !record.active;

        const name = kind === 'engineer'
            ? record.fullName
            : record.modelName;

        session = {
            kind,
            operation: 'toggle',
            id: record.id,
            active
        };

        const action = active
            ? 'Activate'
            : 'Deactivate';

        const recordType = kind === 'engineer'
            ? 'engineer'
            : 'AI model';

        prepareDialog(

            `${action} ${recordType}`,

            'Review this change before confirming.',

            action,

            !active
        );

        const confirmation = element(
            'div',
            'mg-confirmation'
        );

        const icon = element(
            'span',
            'mg-confirmation-icon' +
            (active ? ' success' : '')
        );

        icon.innerHTML = active
            ? icons.check
            : icons.warning;

        const title = element(
            'h3',
            '',
            `${action} ${name}?`
        );

        let description;

        if (kind === 'engineer') {

            description = active

                ? 'This engineer will be able to record usage with assigned active AI models.'

                : 'This engineer will no longer be able to record new AI usage.';

        } else {

            description = active

                ? 'Engineers assigned to this model will be able to use it again, provided their accounts are active.'

                : 'This AI model will no longer be available for new usage records.';
        }

        confirmation.append(

            icon,

            title,

            element(
                'p',
                '',
                description
            ),

            element(
                'div',
                'mg-confirmation-note',
                'Existing usage records and model assignments will be preserved.'
            )
        );

        body.append(confirmation);

        dialog.showModal();

        $('mg-cancel').focus();
    }

    /* =====================================================
       FORM PAYLOADS
       ===================================================== */

    function engineerPayload() {

        const fullName =
            $('mg-full-name').value.trim();

        const team =
            $('mg-team').value.trim();

        const quota =
            Number($('mg-quota').value);

        if (!fullName || !team) {

            throw new Error(
                'Full name and team are required.'
            );
        }

        if (
            !Number.isInteger(quota) ||
            quota <= 0 ||
            quota > 2147483647
        ) {

            throw new Error(
                'Enter a valid positive monthly token limit.'
            );
        }

        const modelIds = Array.from(

            body.querySelectorAll(
                'input[name="mg-model"]:checked'
            ),

            checkbox => Number(checkbox.value)
        );

        return {
            fullName,
            team,
            monthlyTokenLimit: quota,
            active: $('mg-active').checked,
            modelIds
        };
    }

    function modelPayload() {

        const provider =
            $('mg-provider').value.trim();

        const modelName =
            $('mg-model-name').value.trim();

        if (!provider || !modelName) {

            throw new Error(
                'Provider and model name are required.'
            );
        }

        return {
            provider,
            modelName,
            active: $('mg-active').checked
        };
    }

    /* =====================================================
       SAVE MANAGEMENT CHANGES
       ===================================================== */

    async function saveManagement(event) {

        event.preventDefault();

        if (!session || saving) return;

        errorBox.hidden = true;

        const currentSession = { ...session };

        const baseUrl = currentSession.kind === 'engineer'
            ? '/api/engineers'
            : '/api/models';

        let url;
        let options;

        try {

            if (currentSession.operation === 'toggle') {

                url =
                    `${baseUrl}/${currentSession.id}/active` +
                    `?active=${currentSession.active}`;

                options = {
                    method: 'PATCH'
                };

            } else {

                const payload =
                    currentSession.kind === 'engineer'
                        ? engineerPayload()
                        : modelPayload();

                const editing =
                    currentSession.operation === 'edit';

                url = editing
                    ? `${baseUrl}/${currentSession.id}`
                    : baseUrl;

                options = {

                    method: editing ? 'PUT' : 'POST',

                    headers: {
                        'Content-Type': 'application/json'
                    },

                    body: JSON.stringify(payload)
                };
            }

        } catch (error) {

            errorBox.textContent = error.message;

            errorBox.hidden = false;

            return;
        }

        const originalLabel = submit.textContent;

        saving = true;

        submit.disabled = true;
        $('mg-close').disabled = true;
        $('mg-cancel').disabled = true;

        submit.textContent = 'Saving…';

        try {

            await api(url, options);

        } catch (error) {

            errorBox.textContent = error.message;

            errorBox.hidden = false;

            saving = false;

            submit.disabled = false;
            $('mg-close').disabled = false;
            $('mg-cancel').disabled = false;

            submit.textContent = originalLabel;

            return;
        }

        dialog.close();

        session = null;

        let refreshed = false;

        try {

            refreshed = await loadData();

        } catch {

            refreshed = false;

        } finally {

            saving = false;

            submit.disabled = false;
            $('mg-close').disabled = false;
            $('mg-cancel').disabled = false;

            submit.textContent = originalLabel;
        }

        let message;

        const type = currentSession.kind === 'engineer'
            ? 'Engineer'
            : 'AI model';

        if (currentSession.operation === 'create') {

            message = `${type} created successfully.`;

        } else if (currentSession.operation === 'edit') {

            message = `${type} updated successfully.`;

        } else {

            const status = currentSession.active
                ? 'activated'
                : 'deactivated';

            message = `${type} ${status} successfully.`;
        }

        if (refreshed) {

            notify(message);

        } else {

            notify(
                message + ' Refresh the dashboard to see the changes.',
                true
            );
        }
    }

    /* =====================================================
       ADD ENGINEER BUTTON
       ===================================================== */

    const engineerHeading = engineerPage.querySelector(
        '.panel-heading'
    );

    const addEngineerButton = makeButton(

        'button primary mg-add-button',

        'Add engineer',

        icons.plus,

        () => openEngineerForm()
    );

    engineerHeading.append(addEngineerButton);

    /* =====================================================
       ADD MODEL BUTTON
       ===================================================== */

    const modelToolbar = element(
        'div',
        'mg-toolbar'
    );

    const addModelButton = makeButton(

        'button primary mg-add-button',

        'Add AI model',

        icons.plus,

        () => openModelForm()
    );

    modelToolbar.append(addModelButton);

    modelPage.insertBefore(
        modelToolbar,
        modelGrid
    );

    /* =====================================================
       ENGINEER TABLE ACTIONS
       ===================================================== */

    function getVisibleEngineers() {

        const search = $('engineer-search');

        const query = search
            ? search.value.trim().toLowerCase()
            : '';

        return state.engineers.filter(engineer =>

            `${engineer.fullName} ${engineer.team}`

                .toLowerCase()

                .includes(query)
        );
    }

    function decorateEngineers() {

        const header = engineerPage.querySelector(
            'thead tr'
        );

        if (
            header &&
            !header.querySelector('.mg-actions-heading')
        ) {

            header.append(

                element(
                    'th',
                    'mg-actions-heading',
                    'Actions'
                )
            );
        }

        const engineers = getVisibleEngineers();

        const rows = Array.from(
            engineerTable.querySelectorAll('tr')
        );

        if (!engineers.length) {

            const emptyCell = engineerTable.querySelector(
                'td[colspan]'
            );

            if (emptyCell) {

                emptyCell.colSpan = 6;
            }

            return;
        }

        rows.forEach((row, index) => {

            if (row.querySelector('.mg-actions-cell')) {
                return;
            }

            const engineer = engineers[index];

            if (!engineer) return;

            const cell = element(
                'td',
                'mg-actions-cell'
            );

            const actions = element(
                'div',
                'mg-actions'
            );

            const editButton = makeButton(

                'mg-action',

                'Edit',

                icons.edit,

                () => openEngineerForm(engineer)
            );

            editButton.setAttribute(
                'aria-label',
                `Edit ${engineer.fullName}`
            );

            const statusButton = makeButton(

                engineer.active
                    ? 'mg-action mg-action-danger'
                    : 'mg-action mg-action-success',

                engineer.active
                    ? 'Deactivate'
                    : 'Activate',

                icons.power,

                () => openStatusDialog(
                    'engineer',
                    engineer
                )
            );

            statusButton.setAttribute(

                'aria-label',

                `${engineer.active ? 'Deactivate' : 'Activate'} ` +
                engineer.fullName
            );

            actions.append(
                editButton,
                statusButton
            );

            cell.append(actions);

            row.append(cell);
        });
    }

    /* =====================================================
       MODEL CARD ACTIONS
       ===================================================== */

    function decorateModels() {

        const cards = modelGrid.querySelectorAll(
            '.model-card'
        );

        cards.forEach((card, index) => {

            if (card.querySelector('.mg-model-actions')) {
                return;
            }

            const model = state.models[index];

            if (!model) return;

            const actions = element(
                'div',
                'mg-model-actions'
            );

            const editButton = makeButton(

                'mg-action',

                'Edit model',

                icons.edit,

                () => openModelForm(model)
            );

            const statusButton = makeButton(

                model.active
                    ? 'mg-action mg-action-danger'
                    : 'mg-action mg-action-success',

                model.active
                    ? 'Deactivate'
                    : 'Activate',

                icons.power,

                () => openStatusDialog(
                    'model',
                    model
                )
            );

            editButton.setAttribute(
                'aria-label',
                `Edit ${model.modelName}`
            );

            statusButton.setAttribute(
                'aria-label',
                `${model.active ? 'Deactivate' : 'Activate'} ` +
                model.modelName
            );

            actions.append(
                editButton,
                statusButton
            );

            card.append(actions);
        });
    }

    /* =====================================================
       AUTOMATIC UI UPDATES

       The existing app.js rebuilds these elements
       whenever data is refreshed or filtered.

       These observers restore our management buttons.
       ===================================================== */

    const engineerObserver = new MutationObserver(() => {

        decorateEngineers();
    });

    engineerObserver.observe(engineerTable, {

        childList: true
    });

    const modelObserver = new MutationObserver(() => {

        decorateModels();
    });

    modelObserver.observe(modelGrid, {

        childList: true
    });

    /* =====================================================
       EVENT LISTENERS
       ===================================================== */

    form.addEventListener(
        'submit',
        saveManagement
    );

    $('mg-close').addEventListener(
        'click',
        closeDialog
    );

    $('mg-cancel').addEventListener(
        'click',
        closeDialog
    );

    dialog.addEventListener('cancel', event => {

        event.preventDefault();

        closeDialog();
    });

    /* =====================================================
       INITIALIZATION
       ===================================================== */

    decorateEngineers();

    decorateModels();

})();