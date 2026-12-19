/* =====================================================
   PROMPTPULSE — AI MODEL BRAND LOGOS
   ===================================================== */

(() => {

    'use strict';

    const modelGrid = document.getElementById(
        'model-grid'
    );

    if (!modelGrid) return;

    if (modelGrid.dataset.logosInitialized) return;

    modelGrid.dataset.logosInitialized = 'true';

    /* =====================================================
       SVG ASSET SOURCES
       ===================================================== */

    const CDN_SOURCES = [

        'https://unpkg.com/@lobehub/icons-static-svg@latest/icons/',

        'https://cdn.jsdelivr.net/npm/@lobehub/icons-static-svg@latest/icons/'

    ];

    /* =====================================================
       IDENTIFY MODEL BRAND
       ===================================================== */

    function getBrand(provider, modelName) {

        const providerName = String(
            provider || ''
        ).toLowerCase().trim();

        const model = String(
            modelName || ''
        ).toLowerCase().trim();


        // OpenAI / ChatGPT / GPT

        if (
            providerName.includes('openai') ||
            model.includes('chatgpt') ||
            /^gpt[-\s\d]/.test(model)
        ) {

            return {
                name: 'openai',
                file: 'openai.svg'
            };
        }


        // Anthropic / Claude

        if (
            providerName.includes('anthropic') ||
            model.includes('claude')
        ) {

            return {
                name: 'claude',
                file: 'claude-color.svg'
            };
        }


        // DeepSeek

        if (
            providerName.includes('deepseek') ||
            model.includes('deepseek')
        ) {

            return {
                name: 'deepseek',
                file: 'deepseek-color.svg'
            };
        }


        // Google Gemini

        if (
            providerName.includes('gemini') ||
            model.includes('gemini')
        ) {

            return {
                name: 'gemini',
                file: 'gemini-color.svg'
            };
        }


        // Google

        if (providerName.includes('google')) {

            return {
                name: 'google',
                file: 'google-color.svg'
            };
        }


        // Mistral

        if (
            providerName.includes('mistral') ||
            model.includes('mistral') ||
            model.includes('mixtral')
        ) {

            return {
                name: 'mistral',
                file: 'mistral-color.svg'
            };
        }


        // Qwen / Alibaba

        if (
            providerName.includes('alibaba') ||
            providerName.includes('qwen') ||
            model.includes('qwen')
        ) {

            return {
                name: 'qwen',
                file: 'qwen-color.svg'
            };
        }


        // Meta / Llama

        if (
            providerName === 'meta' ||
            providerName.includes('meta ai') ||
            model.includes('llama')
        ) {

            return {
                name: 'meta',
                file: 'meta-color.svg'
            };
        }


        // xAI / Grok

        if (
            providerName === 'xai' ||
            model.includes('grok')
        ) {

            return {
                name: 'xai',
                file: 'grok.svg'
            };
        }


        // Perplexity

        if (
            providerName.includes('perplexity')
        ) {

            return {
                name: 'perplexity',
                file: 'perplexity-color.svg'
            };
        }


        // Cohere

        if (
            providerName.includes('cohere')
        ) {

            return {
                name: 'cohere',
                file: 'cohere-color.svg'
            };
        }


        // Microsoft

        if (
            providerName.includes('microsoft')
        ) {

            return {
                name: 'microsoft',
                file: 'microsoft-color.svg'
            };
        }


        // Ollama

        if (
            providerName.includes('ollama')
        ) {

            return {
                name: 'ollama',
                file: 'ollama.svg'
            };
        }


        // Unknown provider: keep its initial.

        return null;
    }

    /* =====================================================
       LOAD BRAND LOGO
       ===================================================== */

    function applyLogo(mark, provider, modelName) {

        if (!mark || mark.dataset.logoProcessed) {
            return;
        }

        mark.dataset.logoProcessed = 'true';

        const brand = getBrand(
            provider,
            modelName
        );

        if (!brand) return;

        const image = document.createElement('img');

        image.className = 'pp-provider-image';

        image.alt = '';

        image.width = 37;
        image.height = 37;

        image.decoding = 'async';

        image.referrerPolicy = 'no-referrer';

        let sourceIndex = 0;

        image.addEventListener('load', () => {

            mark.classList.add('pp-brand-logo');

            mark.dataset.brand = brand.name;

            mark.replaceChildren(image);
        });

        image.addEventListener('error', () => {

            sourceIndex++;

            if (sourceIndex < CDN_SOURCES.length) {

                image.src =
                    CDN_SOURCES[sourceIndex] +
                    brand.file;

            }

            // If every source fails, the original
            // provider initial remains visible.

        });

        image.src =
            CDN_SOURCES[sourceIndex] +
            brand.file;
    }

    /* =====================================================
       APPLY LOGOS TO MODEL PAGE
       ===================================================== */

    function decorateModelCards() {

        const cards = modelGrid.querySelectorAll(
            '.model-card'
        );

        cards.forEach(card => {

            const mark = card.querySelector(
                '.provider-mark'
            );

            const name = card.querySelector('h2');

            const provider = card.querySelector('p');

            if (!mark || !name || !provider) return;

            applyLogo(

                mark,

                provider.textContent,

                name.textContent
            );
        });
    }

    /* =====================================================
       APPLY LOGOS TO MODEL ASSIGNMENT CHECKBOXES
       ===================================================== */

    function decorateAssignmentOptions() {

        const options = document.querySelectorAll(
            '#mg-model-options .mg-model-option'
        );

        options.forEach(option => {

            const mark = option.querySelector(
                '.mg-model-monogram'
            );

            const checkbox = option.querySelector(
                'input[name="mg-model"]'
            );

            if (!mark || !checkbox) return;

            const model = state.models.find(

                item => Number(item.id) ===
                    Number(checkbox.value)
            );

            if (!model) return;

            applyLogo(

                mark,

                model.provider,

                model.modelName
            );
        });
    }

    /* =====================================================
       OBSERVE MODEL LIST CHANGES
       ===================================================== */

    const modelObserver = new MutationObserver(() => {

        decorateModelCards();
    });

    modelObserver.observe(modelGrid, {

        childList: true

    });

    /* =====================================================
       OBSERVE MANAGEMENT DIALOG
       ===================================================== */

    const managementBody = document.getElementById(
        'mg-body'
    );

    if (managementBody) {

        const managementObserver =
            new MutationObserver(() => {

                decorateAssignmentOptions();
            });

        managementObserver.observe(
            managementBody,
            {
                childList: true,
                subtree: true
            }
        );
    }

    /* =====================================================
       INITIALIZATION
       ===================================================== */

    decorateModelCards();

    decorateAssignmentOptions();

})();