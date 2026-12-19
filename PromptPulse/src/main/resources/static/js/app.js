"use strict";

const $ = id => document.getElementById(id);

const state = {
    engineers: [],
    models: [],
    usages: [],
    quotas: {},
    loading: false,
    saving: false
};

const pages = {
    overview: {
        title: "Overview",
        description: "Monthly AI consumption across your workspace."
    },
    engineers: {
        title: "Engineers",
        description: "Monitor individual quotas and model access."
    },
    models: {
        title: "AI models",
        description: "Available models and their token consumption."
    },
    usages: {
        title: "Usage history",
        description: "Browse recorded AI consumption events."
    },
    assistant: {
        title: "Assistant",
        description: "Query your workspace using local AI."
    }
};

const chartColors = [
    "#82c9b2",
    "#c9ad80",
    "#8ba7cf",
    "#b29bcf",
    "#cf9a91",
    "#a0b5bd"
];

const numberFormat = new Intl.NumberFormat("en-US");

const formatNumber = value =>
    numberFormat.format(Number(value) || 0);

const formatPercentage = value =>
    `${Number(value || 0).toFixed(1).replace(/\.0$/, "")}%`;

function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function initials(name) {
    return String(name || "?")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join("");
}

function formatDate(value) {
    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
        return "—";
    }

    return date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    }) + " · " + date.toLocaleTimeString("en-GB", {
        hour: "2-digit",
        minute: "2-digit"
    });
}

function getTotal(usage) {
    return Number(
        usage.totalTokens ??
        (Number(usage.inputTokens) + Number(usage.outputTokens))
    );
}

function getMonthlyUsages() {
    const now = new Date();

    return state.usages.filter(usage => {
        const date = new Date(usage.usedAt);

        return date.getFullYear() === now.getFullYear()
            && date.getMonth() === now.getMonth();
    });
}

function statusClass(status) {
    if (status === "Quota reached") {
        return "danger";
    }

    if (status === "Near limit") {
        return "warning";
    }

    return "";
}

function statusBadge(status) {
    return `
        <span class="status ${statusClass(status)}">
            ${escapeHtml(status)}
        </span>
    `;
}

function progressBar(percentage, status) {
    const width = Math.max(
        0,
        Math.min(100, Number(percentage) || 0)
    );

    return `
        <div class="progress"
             role="progressbar"
             aria-label="Monthly token consumption"
             aria-valuemin="0"
             aria-valuemax="100"
             aria-valuenow="${width}"
             aria-valuetext="${escapeHtml(formatPercentage(percentage))}">
            <div class="progress-fill ${statusClass(status)}"
                 style="width:${width}%">
            </div>
        </div>
    `;
}

function person(name, team = "") {
    return `
        <div class="person">
            <span class="avatar">
                ${escapeHtml(initials(name))}
            </span>
            <div>
                <strong>${escapeHtml(name)}</strong>
                ${team ? `<small>${escapeHtml(team)}</small>` : ""}
            </div>
        </div>
    `;
}

/* API */

async function api(path, options = {}) {
    const response = await fetch(path, {
        ...options,
        headers: {
            Accept: "application/json",
            ...(options.headers || {})
        }
    });

    if (!response.ok) {
        let message = `Request failed (${response.status})`;

        try {
            const error = await response.json();

            if (error.message) {
                message = error.message;
            }
        } catch {
            // Keep the default message.
        }

        throw new Error(message);
    }

    return response.json();
}

/* NAVIGATION */

function showPage() {
    const requested = location.hash.substring(1);

    const page = Object.hasOwn(pages, requested)
        ? requested
        : "overview";

    document.querySelectorAll(".page").forEach(section => {
        section.hidden = section.id !== page;
    });

    document.querySelectorAll(".nav-link").forEach(link => {
        const active = link.getAttribute("href") === `#${page}`;

        link.classList.toggle("active", active);

        if (active) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    $("page-title").textContent = pages[page].title;
    $("breadcrumb").textContent = pages[page].title;
    $("page-description").textContent = pages[page].description;

    document.title = `${pages[page].title} | PromptPulse`;

    window.scrollTo(0, 0);
}

window.addEventListener("hashchange", showPage);

/* NOTIFICATIONS */

let notificationTimer;

function notify(message, error = false) {
    const element = $("notification");

    clearTimeout(notificationTimer);

    element.textContent = message;
    element.classList.toggle("error", error);
    element.hidden = false;

    if (!error) {
        notificationTimer = setTimeout(() => {
            element.hidden = true;
        }, 4500);
    }
}

function setConnection(online) {
    $("connection-dot").className =
        `connection-dot ${online ? "online" : "offline"}`;

    $("connection-text").textContent =
        online ? "Backend connected" : "Backend unavailable";
}

/* LOAD DATA */

async function loadData() {
    if (state.loading) {
        return false;
    }

    state.loading = true;
    $("refresh-button").disabled = true;

    try {
        const [engineers, models, usages] = await Promise.all([
            api("/api/engineers"),
            api("/api/models"),
            api("/api/usages")
        ]);

        const quotas = await Promise.all(
            engineers.map(engineer =>
                api(`/api/engineers/${engineer.id}/quota`)
            )
        );

        state.engineers = engineers;
        state.models = models;

        state.usages = usages.sort((a, b) =>
            new Date(b.usedAt) - new Date(a.usedAt)
            || Number(b.id) - Number(a.id)
        );

        state.quotas = Object.fromEntries(
            quotas.map(quota => [quota.engineerId, quota])
        );

        renderOverview();
        renderEngineers();
        renderModels();
        renderFilters();
        renderUsages();

        setConnection(true);

        $("last-updated").textContent =
            `Updated ${new Date().toLocaleTimeString("en-GB", {
                hour: "2-digit",
                minute: "2-digit"
            })}`;

        return true;

    } catch (error) {
        setConnection(false);
        notify(error.message, true);
        return false;

    } finally {
        state.loading = false;
        $("refresh-button").disabled = false;
    }
}

/* OVERVIEW */

function renderOverview() {
    const quotas = Object.values(state.quotas);

    const consumed = quotas.reduce(
        (sum, quota) => sum + Number(quota.consumedTokens),
        0
    );

    const remaining = quotas.reduce(
        (sum, quota) => sum + Number(quota.remainingTokens),
        0
    );

    const capacity = quotas.reduce(
        (sum, quota) => sum + Number(quota.monthlyTokenLimit),
        0
    );

    const active = state.engineers.filter(
        engineer => engineer.active
    ).length;

    const alerts = quotas.filter(
        quota => Number(quota.usagePercentage) >= 80
    ).length;

    $("total-consumed").textContent = formatNumber(consumed);
    $("total-remaining").textContent = formatNumber(remaining);
    $("total-engineers").textContent = formatNumber(active);
    $("total-alerts").textContent = formatNumber(alerts);

    $("allocation-label").textContent =
        `${formatNumber(capacity)} total capacity`;

    renderQuotas();
    renderModelChart();

    const recent = state.usages.slice(0, 5);

    $("recent-table").innerHTML = recent.length
        ? recent.map(usage => usageRow(usage, false)).join("")
        : `<tr><td colspan="5" class="empty">
               No usage records yet.
           </td></tr>`;
}

function renderQuotas() {
    if (!state.engineers.length) {
        $("quota-list").innerHTML =
            `<p class="empty">No engineers found.</p>`;
        return;
    }

    $("quota-list").innerHTML = state.engineers.map(engineer => {
        const quota = state.quotas[engineer.id];

        return `
            <div class="quota-item">

                <div class="quota-top">
                    ${person(engineer.fullName, engineer.team)}

                    <span class="quota-percentage">
                        ${formatPercentage(quota.usagePercentage)}
                    </span>
                </div>

                ${progressBar(quota.usagePercentage, quota.status)}

                <div class="quota-bottom">
                    <span>
                        ${formatNumber(quota.consumedTokens)}
                        /
                        ${formatNumber(quota.monthlyTokenLimit)}
                        tokens
                    </span>

                    ${statusBadge(quota.status)}
                </div>

            </div>
        `;
    }).join("");
}

/* MODEL DISTRIBUTION */

function getModelStatistics() {
    const monthlyUsages = getMonthlyUsages();

    return state.models.map((model, index) => {
        const records = monthlyUsages.filter(
            usage => Number(usage.modelId) === Number(model.id)
        );

        const tokens = records.reduce(
            (sum, usage) => sum + getTotal(usage),
            0
        );

        const engineers = state.engineers.filter(engineer =>
            (engineer.modelIds || []).some(
                id => Number(id) === Number(model.id)
            )
        ).length;

        return {
            ...model,
            tokens,
            engineers,
            records: records.length,
            color: chartColors[index % chartColors.length]
        };
    });
}

function renderModelChart() {
    const stats = getModelStatistics();

    const total = stats.reduce(
        (sum, model) => sum + model.tokens,
        0
    );

    const segments = stats.map(model => {
        const percentage = total
            ? model.tokens / total * 100
            : 0;

        return `
            <div class="chart-segment"
                 style="width:${percentage}%;
                        background:${model.color}"
                 title="${escapeHtml(model.modelName)}:
                        ${formatNumber(model.tokens)} tokens">
            </div>
        `;
    }).join("");

    const legend = stats.map(model => {
        const percentage = total
            ? model.tokens / total * 100
            : 0;

        return `
            <div class="legend-row">

                <span class="legend-dot"
                      style="background:${model.color}">
                </span>

                <span>${escapeHtml(model.modelName)}</span>

                <strong>${formatNumber(model.tokens)}</strong>

                <small>${formatPercentage(percentage)}</small>

            </div>
        `;
    }).join("");

    $("model-chart").innerHTML = `
        <div class="chart-total">
            <strong>${formatNumber(total)}</strong>
            <small>Tokens this month</small>
        </div>

        <div class="stacked-bar" aria-hidden="true">
            ${segments}
        </div>

        <div class="chart-legend">
            ${legend || '<p class="empty">No models available.</p>'}
        </div>
    `;
}

/* ENGINEERS */

function renderEngineers() {
    const query = $("engineer-search").value
        .trim()
        .toLowerCase();

    const engineers = state.engineers.filter(engineer =>
        `${engineer.fullName} ${engineer.team}`
            .toLowerCase()
            .includes(query)
    );

    $("engineer-table").innerHTML = engineers.length
        ? engineers.map(engineer => {

            const quota = state.quotas[engineer.id];

            const models = state.models.filter(model =>
                (engineer.modelIds || []).some(
                    id => Number(id) === Number(model.id)
                )
            );

            const modelTags = models.map(model => `
                <span class="model-tag">
                    ${escapeHtml(model.modelName)}
                </span>
            `).join("");

            return `
                <tr>

                    <td>
                        ${person(engineer.fullName, engineer.team)}
                    </td>

                    <td>${modelTags || "—"}</td>

                    <td class="table-quota">
                        <strong>
                            ${formatNumber(quota.consumedTokens)}
                            /
                            ${formatNumber(quota.monthlyTokenLimit)}
                        </strong>

                        ${progressBar(
                quota.usagePercentage,
                quota.status
            )}

                        <small>
                            ${formatPercentage(quota.usagePercentage)}
                            consumed
                        </small>
                    </td>

                    <td>
                        ${formatNumber(quota.remainingTokens)}
                    </td>

                    <td>
                        ${engineer.active
                ? statusBadge(quota.status)
                : '<span class="status neutral">Inactive</span>'
            }
                    </td>

                </tr>
            `;
        }).join("")
        : `<tr><td colspan="5" class="empty">
               No matching engineers.
           </td></tr>`;
}

/* MODELS */

function renderModels() {
    const models = getModelStatistics();

    $("model-grid").innerHTML = models.length
        ? models.map(model => `
            <article class="panel model-card">

                <div class="model-card-header">
                    <span class="provider-mark"
                          style="color:${model.color}">
                        ${escapeHtml(model.provider.charAt(0))}
                    </span>

                    <span class="status ${model.active ? "" : "neutral"}">
                        ${model.active ? "Active" : "Inactive"}
                    </span>
                </div>

                <h2>${escapeHtml(model.modelName)}</h2>
                <p>${escapeHtml(model.provider)}</p>

                <div class="model-stat">
                    <span>Monthly tokens</span>
                    <strong>${formatNumber(model.tokens)}</strong>
                </div>

                <div class="model-stat">
                    <span>Monthly requests</span>
                    <strong>${formatNumber(model.records)}</strong>
                </div>

                <div class="model-stat">
                    <span>Assigned engineers</span>
                    <strong>${formatNumber(model.engineers)}</strong>
                </div>

            </article>
        `).join("")
        : `<p class="empty">No AI models found.</p>`;
}

/* USAGE HISTORY */

function usageRow(usage, detailed) {
    const engineer = state.engineers.find(
        item => Number(item.id) === Number(usage.engineerId)
    );

    return `
        <tr>

            <td>
                ${person(usage.engineerName, engineer?.team)}
            </td>

            <td>
                <span class="model-tag">
                    ${escapeHtml(usage.modelName)}
                </span>
            </td>

            <td class="table-purpose">
                ${escapeHtml(usage.purpose)}
            </td>

            ${detailed ? `
                <td class="numeric">
                    ${formatNumber(usage.inputTokens)}
                </td>

                <td class="numeric">
                    ${formatNumber(usage.outputTokens)}
                </td>
            ` : ""}

            <td class="numeric">
                <strong>${formatNumber(getTotal(usage))}</strong>
            </td>

            <td class="table-date">
                ${escapeHtml(formatDate(usage.usedAt))}
            </td>

        </tr>
    `;
}

function renderFilters() {
    const filter = $("model-filter");
    const selected = filter.value;

    filter.innerHTML = `
        <option value="">All models</option>

        ${state.models.map(model => `
            <option value="${escapeHtml(model.id)}">
                ${escapeHtml(model.modelName)}
            </option>
        `).join("")}
    `;

    if ([...filter.options].some(option => option.value === selected)) {
        filter.value = selected;
    }
}

function renderUsages() {
    const query = $("usage-search").value.trim().toLowerCase();
    const modelId = $("model-filter").value;

    const filtered = state.usages.filter(usage => {
        const matchesQuery = `
            ${usage.engineerName}
            ${usage.modelName}
            ${usage.purpose}
        `.toLowerCase().includes(query);

        const matchesModel = !modelId
            || String(usage.modelId) === modelId;

        return matchesQuery && matchesModel;
    });

    $("usage-count").textContent =
        `${filtered.length} of ${state.usages.length} records`;

    $("usage-table").innerHTML = filtered.length
        ? filtered.map(usage => usageRow(usage, true)).join("")
        : `<tr><td colspan="7" class="empty">
               No matching usage records.
           </td></tr>`;
}

/* RECORD USAGE */

function openUsageDialog() {
    const engineers = state.engineers.filter(
        engineer => engineer.active
    );

    if (!engineers.length) {
        notify("No active engineers available.", true);
        return;
    }

    $("usage-form").reset();
    $("form-error").hidden = true;

    $("engineer-select").innerHTML = `
        <option value="">Select an engineer</option>

        ${engineers.map(engineer => `
            <option value="${escapeHtml(engineer.id)}">
                ${escapeHtml(engineer.fullName)}
            </option>
        `).join("")}
    `;

    updateModelSelect();
    updateFormTotal();

    $("usage-dialog").showModal();
    $("engineer-select").focus();
}

function closeUsageDialog() {
    if (!state.saving) {
        $("usage-dialog").close();
    }
}

function updateModelSelect() {
    const engineerId = $("engineer-select").value;
    const select = $("model-select");

    const engineer = state.engineers.find(
        item => String(item.id) === engineerId
    );

    if (!engineer) {
        select.disabled = true;

        select.innerHTML = `
            <option value="">Select an engineer first</option>
        `;

        return;
    }

    const models = state.models.filter(model =>
            model.active && (engineer.modelIds || []).some(
                id => Number(id) === Number(model.id)
            )
    );

    select.disabled = !models.length;

    select.innerHTML = `
        <option value="">
            ${models.length
        ? "Select a model"
        : "No assigned active models"}
        </option>

        ${models.map(model => `
            <option value="${escapeHtml(model.id)}">
                ${escapeHtml(model.modelName)}
            </option>
        `).join("")}
    `;
}

function updateFormTotal() {
    const input = Number($("input-tokens").value) || 0;
    const output = Number($("output-tokens").value) || 0;

    $("form-total").textContent = formatNumber(input + output);
}

async function saveUsage(event) {
    event.preventDefault();

    if (state.saving) {
        return;
    }

    const errorElement = $("form-error");
    const button = $("save-usage");

    errorElement.hidden = true;

    if (!$("model-select").value) {
        errorElement.textContent = "Select an available AI model.";
        errorElement.hidden = false;
        return;
    }

    const body = {
        engineerId: Number($("engineer-select").value),
        modelId: Number($("model-select").value),
        inputTokens: Number($("input-tokens").value),
        outputTokens: Number($("output-tokens").value),
        purpose: $("purpose").value.trim()
    };

    if (!body.purpose) {
        errorElement.textContent = "Purpose is required.";
        errorElement.hidden = false;
        return;
    }

    state.saving = true;
    button.disabled = true;
    $("cancel-dialog").disabled = true;
    $("close-dialog").disabled = true;
    button.textContent = "Saving…";

    try {
        await api("/api/usages", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        $("usage-dialog").close();

        const refreshed = await loadData();

        if (refreshed) {
            notify("Usage record saved successfully.");
        } else {
            notify(
                "Record saved, but the dashboard could not refresh.",
                true
            );
        }

    } catch (error) {
        errorElement.textContent = error.message;
        errorElement.hidden = false;

    } finally {
        state.saving = false;

        button.disabled = false;
        $("cancel-dialog").disabled = false;
        $("close-dialog").disabled = false;
        button.textContent = "Save record";
    }
}

/* INITIALIZATION */

$("current-month").textContent = new Date().toLocaleDateString(
    "en-US",
    {
        month: "long",
        year: "numeric"
    }
);

$("refresh-button").addEventListener("click", async () => {
    const refreshed = await loadData();

    if (refreshed) {
        notify("Dashboard updated.");
    }
});

$("engineer-search").addEventListener("input", renderEngineers);
$("usage-search").addEventListener("input", renderUsages);
$("model-filter").addEventListener("change", renderUsages);

$("engineer-select").addEventListener("change", updateModelSelect);
$("input-tokens").addEventListener("input", updateFormTotal);
$("output-tokens").addEventListener("input", updateFormTotal);

$("usage-form").addEventListener("submit", saveUsage);

$("close-dialog").addEventListener("click", closeUsageDialog);
$("cancel-dialog").addEventListener("click", closeUsageDialog);

$("usage-dialog").addEventListener("cancel", event => {
    if (state.saving) {
        event.preventDefault();
    }
});

document.querySelectorAll("[data-record]").forEach(button => {
    button.addEventListener("click", openUsageDialog);
});

$("chat-form").addEventListener("submit", event => {
    event.preventDefault();
});

if (!location.hash) {
    history.replaceState(null, "", "#overview");
}

showPage();
loadData();