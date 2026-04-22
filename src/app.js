(function () {
    const { createApp, ref, computed, watch } = window.Vue;

    createApp({
        setup() {
            const examplePrompts = [
                "Luxury real estate platform, dark, elegant, high contrast",
                "Healthcare booking app, light, calm, trustworthy",
                "Gaming dashboard, neon, futuristic, sharp",
                "Creative agency portfolio, warm editorial, spacious",
            ];

            const userPrompt = ref("");
            const loading = ref(false);
            const system = ref(null);
            const statusMessage = ref("");
            let requestToken = 0;
            let statusTimer = null;

            const themeVars = computed(() => {
                if (!system.value) {
                    return {};
                }

                const theme = system.value.theme;
                return {
                    "--page-background": theme.pageBackground,
                    "--page-background-soft": theme.pageBackgroundSoft,
                    "--panel-background": theme.panelBackground,
                    "--panel-border": theme.panelBorder,
                    "--text-primary": theme.textPrimary,
                    "--text-secondary": theme.textSecondary,
                    "--accent": theme.accent,
                    "--accent-soft": theme.accentSoft,
                    "--shadow-color": theme.shadowColor,
                };
            });

            const formattedTokens = computed(() => JSON.stringify(system.value, null, 2));

            const themeSwatches = computed(() => {
                if (!system.value) {
                    return [];
                }

                return [
                    { label: "Page", color: system.value.theme.pageBackground },
                    { label: "Accent", color: system.value.theme.accent },
                    { label: "Surface", color: system.value.theme.surface },
                ];
            });

            function setStatus(message) {
                statusMessage.value = message;
                if (statusTimer) {
                    window.clearTimeout(statusTimer);
                }
                statusTimer = window.setTimeout(() => {
                    statusMessage.value = "";
                }, 2600);
            }

            async function requestAiBlueprint(prompt) {
                const response = await fetch("/api/design-system", {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify({ prompt }),
                });

                const payload = await response.json().catch(() => ({}));
                if (!response.ok) {
                    throw new Error(payload.error || "Unable to generate a design system from the API.");
                }

                return payload;
            }

            async function generateSystem() {
                const prompt = userPrompt.value.trim();
                if (!prompt || loading.value) {
                    return;
                }

                loading.value = true;
                const currentToken = ++requestToken;
                setStatus("Generating design system...");

                try {
                    const payload = await requestAiBlueprint(prompt);
                    if (currentToken !== requestToken) {
                        return;
                    }

                    system.value = window.CanvasAIGenerator.generateDesignSystem(
                        prompt,
                        payload.blueprint,
                        {
                            source: "openai",
                            model: payload.model,
                        }
                    );
                    setStatus(`Design system updated with ${payload.model}.`);
                } catch (error) {
                    console.error("OpenAI generation error:", error);
                    if (currentToken !== requestToken) {
                        return;
                    }

                    system.value = window.CanvasAIGenerator.generateDesignSystem(prompt, null, {
                        source: "local-fallback",
                        model: null,
                    });
                    setStatus("API unavailable, used the local fallback generator.");
                } finally {
                    if (currentToken === requestToken) {
                        loading.value = false;
                    }
                }
            }

            function applyExample(prompt) {
                userPrompt.value = prompt;
                generateSystem();
            }

            async function copyText(value, label) {
                if (!value) {
                    return;
                }

                try {
                    await navigator.clipboard.writeText(value);
                    setStatus(`${label} copied to clipboard.`);
                } catch (error) {
                    console.error("Clipboard error:", error);
                    setStatus(`Unable to copy ${label.toLowerCase()}.`);
                }
            }

            function copyTokens() {
                copyText(formattedTokens.value, "JSON tokens");
            }

            function copyHex(hex) {
                copyText(hex, "Color value");
            }

            watch(system, (nextSystem) => {
                if (!nextSystem) {
                    return;
                }
                window.CanvasAIGenerator.loadFontPair(nextSystem.typography.fonts);
            });

            return {
                applyExample,
                copyHex,
                copyTokens,
                examplePrompts,
                formattedTokens,
                generateSystem,
                loading,
                statusMessage,
                system,
                themeSwatches,
                themeVars,
                userPrompt,
            };
        },
    }).mount("#app");
})();
