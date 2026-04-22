(function () {
    const {
        buildScale,
        mix,
        normalizeHex,
        readableTextColor,
        roundTo,
        withAlpha,
    } = window.CanvasAIColorUtils;

    const palettePresets = [
        {
            name: "Luxury",
            industry: "Luxury",
            mode: "dark",
            keywords: ["luxury", "premium", "elegant", "real estate", "jewelry", "boutique", "high-end"],
            primary: "#C8923E",
            secondary: "#7B4D2A",
            neutral: "#161110",
        },
        {
            name: "Fintech",
            industry: "Fintech",
            mode: "dark",
            keywords: ["fintech", "bank", "finance", "saas", "startup", "dashboard", "b2b"],
            primary: "#3B82F6",
            secondary: "#10B981",
            neutral: "#0F172A",
        },
        {
            name: "Healthcare",
            industry: "Healthcare",
            mode: "light",
            keywords: ["health", "healthcare", "medical", "clinic", "wellness", "care", "fitness"],
            primary: "#0EA5A4",
            secondary: "#38BDF8",
            neutral: "#F2F7F7",
        },
        {
            name: "Creative",
            industry: "Creative Brand",
            mode: "light",
            keywords: ["creative", "studio", "agency", "editorial", "art", "portfolio", "brand"],
            primary: "#EC5E3A",
            secondary: "#5B52FF",
            neutral: "#F6F0EB",
        },
        {
            name: "Gaming",
            industry: "Gaming",
            mode: "dark",
            keywords: ["gaming", "esports", "cyber", "neon", "futuristic", "streaming"],
            primary: "#F43FD6",
            secondary: "#00D4FF",
            neutral: "#0A0B16",
        },
        {
            name: "Nature",
            industry: "Lifestyle",
            mode: "light",
            keywords: ["organic", "nature", "outdoor", "travel", "eco", "sustainable", "hospitality"],
            primary: "#3D8B57",
            secondary: "#C7863A",
            neutral: "#F4F0E7",
        },
        {
            name: "Default",
            industry: "Digital Product",
            mode: "dark",
            keywords: [],
            primary: "#4F8CFF",
            secondary: "#7C3AED",
            neutral: "#0B1220",
        },
    ];

    const typographyPresets = [
        {
            keywords: ["luxury", "premium", "elegant", "editorial", "real estate"],
            heading: { name: "Cormorant Garamond", googleFamily: "Cormorant+Garamond", cssStack: "'Cormorant Garamond', serif" },
            body: { name: "Manrope", googleFamily: "Manrope", cssStack: "'Manrope', sans-serif" },
            description: "High-contrast serif headlines with a clean modern body face.",
        },
        {
            keywords: ["fintech", "saas", "startup", "dashboard", "tech", "b2b"],
            heading: { name: "Space Grotesk", googleFamily: "Space+Grotesk", cssStack: "'Space Grotesk', sans-serif" },
            body: { name: "Inter", googleFamily: "Inter", cssStack: "'Inter', sans-serif" },
            description: "Product-oriented grotesk pairing tuned for clarity and trust.",
        },
        {
            keywords: ["gaming", "cyber", "neon", "futuristic"],
            heading: { name: "Sora", googleFamily: "Sora", cssStack: "'Sora', sans-serif" },
            body: { name: "IBM Plex Sans", googleFamily: "IBM+Plex+Sans", cssStack: "'IBM Plex Sans', sans-serif" },
            description: "Sharp geometric headings with sturdy UI-focused body text.",
        },
        {
            keywords: ["health", "wellness", "fitness", "care", "medical"],
            heading: { name: "Plus Jakarta Sans", googleFamily: "Plus+Jakarta+Sans", cssStack: "'Plus Jakarta Sans', sans-serif" },
            body: { name: "Source Sans 3", googleFamily: "Source+Sans+3", cssStack: "'Source Sans 3', sans-serif" },
            description: "Friendly contemporary sans serif pair with high readability.",
        },
        {
            keywords: ["creative", "agency", "art", "portfolio", "brand"],
            heading: { name: "Fraunces", googleFamily: "Fraunces", cssStack: "'Fraunces', serif" },
            body: { name: "DM Sans", googleFamily: "DM+Sans", cssStack: "'DM Sans', sans-serif" },
            description: "Expressive display headlines balanced by practical UI text.",
        },
        {
            keywords: [],
            heading: { name: "Outfit", googleFamily: "Outfit", cssStack: "'Outfit', sans-serif" },
            body: { name: "Manrope", googleFamily: "Manrope", cssStack: "'Manrope', sans-serif" },
            description: "Neutral modern sans pair suitable for general digital products.",
        },
    ];

    const keywordLibrary = {
        dark: ["dark", "moody", "night", "black", "cinematic"],
        light: ["light", "airy", "bright", "clean", "soft"],
        bold: ["bold", "high contrast", "dramatic", "loud"],
        playful: ["playful", "friendly", "fun", "energetic"],
        elegant: ["luxury", "elegant", "premium", "refined"],
        compact: ["compact", "dense", "dashboard"],
        spacious: ["spacious", "airy", "roomy", "editorial"],
        rounded: ["rounded", "friendly", "soft", "playful"],
        sharp: ["sharp", "crisp", "angular", "brutalist"],
    };

    function includesAny(text, keywords) {
        return keywords.some((keyword) => text.includes(keyword));
    }

    function pickPalettePreset(text) {
        return palettePresets.find((preset) => includesAny(text, preset.keywords)) || palettePresets[palettePresets.length - 1];
    }

    function pickTypographyPreset(text) {
        return typographyPresets.find((preset) => includesAny(text, preset.keywords)) || typographyPresets[typographyPresets.length - 1];
    }

    function detectScheme(text, fallback) {
        if (includesAny(text, keywordLibrary.light)) {
            return "light";
        }
        if (includesAny(text, keywordLibrary.dark)) {
            return "dark";
        }
        return fallback;
    }

    function detectDensity(text) {
        if (includesAny(text, keywordLibrary.compact)) {
            return "compact";
        }
        if (includesAny(text, keywordLibrary.spacious) || includesAny(text, ["luxury", "portfolio", "real estate"])) {
            return "spacious";
        }
        return "balanced";
    }

    function detectRadiusStyle(text) {
        if (includesAny(text, keywordLibrary.sharp)) {
            return "sharp";
        }
        if (includesAny(text, keywordLibrary.rounded)) {
            return "rounded";
        }
        if (includesAny(text, keywordLibrary.elegant)) {
            return "soft";
        }
        return "soft";
    }

    function radiusValue(radiusStyle) {
        if (radiusStyle === "sharp") {
            return 8;
        }
        if (radiusStyle === "rounded") {
            return 20;
        }
        return 14;
    }

    function collectKeywords(text, preset) {
        const detected = [];
        Object.entries(keywordLibrary).forEach(([label, values]) => {
            if (includesAny(text, values)) {
                detected.push(label);
            }
        });

        if (preset.name !== "Default") {
            detected.unshift(preset.name.toLowerCase());
        }

        return Array.from(new Set(detected)).slice(0, 8);
    }

    function buildSummary({ industry, scheme, density, prompt }) {
        const contrast = includesAny(prompt, keywordLibrary.bold) ? "high contrast" : "controlled contrast";
        const atmosphere = scheme === "dark" ? "moody atmosphere" : "bright editorial calm";
        return `A ${industry.toLowerCase()} direction with ${contrast}, ${density} spacing, and a ${atmosphere}. Primary and secondary scales are tuned to move together across interface chrome, calls to action, and supporting surfaces.`;
    }

    function buildTheme({ scheme, primaryScale, secondaryScale, neutralColor }) {
        if (scheme === "light") {
            const pageBackground = mix("#FFFFFF", neutralColor, 0.74);
            return {
                pageBackground,
                pageBackgroundSoft: withAlpha(primaryScale[2].hex, 0.26),
                panelBackground: withAlpha("#FFFFFF", 0.72),
                panelBorder: withAlpha(mix(primaryScale[5].hex, "#FFFFFF", 0.72), 0.34),
                textPrimary: "#101828",
                textSecondary: "#526072",
                accent: primaryScale[5].hex,
                accentSoft: withAlpha(primaryScale[4].hex, 0.24),
                shadowColor: withAlpha(mix(primaryScale[5].hex, "#B8C2D0", 0.6), 0.22),
                surface: "#FFFFFF",
                surfaceAlt: mix(pageBackground, secondaryScale[1].hex, 0.18),
            };
        }

        const pageBackground = mix(neutralColor, "#020406", 0.42);
        return {
            pageBackground,
            pageBackgroundSoft: withAlpha(primaryScale[5].hex, 0.18),
            panelBackground: withAlpha(mix(neutralColor, primaryScale[8].hex, 0.18), 0.82),
            panelBorder: withAlpha(primaryScale[4].hex, 0.22),
            textPrimary: "#F8FAFC",
            textSecondary: "#9BA7B8",
            accent: primaryScale[4].hex,
            accentSoft: withAlpha(primaryScale[5].hex, 0.16),
            shadowColor: withAlpha(primaryScale[8].hex, 0.32),
            surface: mix(neutralColor, "#101828", 0.34),
            surfaceAlt: mix(pageBackground, secondaryScale[6].hex, 0.18),
        };
    }

    function buildSpacing(density) {
        const multiplier = density === "compact" ? 0.88 : density === "spacious" ? 1.14 : 1;
        const base = [
            ["space-1", 4],
            ["space-2", 8],
            ["space-3", 12],
            ["space-4", 16],
            ["space-6", 24],
            ["space-8", 32],
            ["space-12", 48],
            ["space-16", 64],
            ["space-24", 96],
        ];

        return base.map(([token, px]) => ({
            token,
            px: roundTo(px * multiplier, 2),
        }));
    }

    function buildTypeScale(density) {
        const multiplier = density === "compact" ? 0.94 : density === "spacious" ? 1.06 : 1;
        const scale = [
            ["xs", 12],
            ["sm", 14],
            ["base", 16],
            ["lg", 18],
            ["xl", 24],
            ["2xl", 30],
            ["3xl", 38],
            ["4xl", 48],
            ["5xl", 60],
        ];

        return scale.map(([token, px]) => {
            const adjusted = roundTo(px * multiplier, 1);
            return {
                token,
                px: adjusted,
                rem: Number((adjusted / 16).toFixed(3)),
            };
        });
    }

    function buildComponents({ theme, radius, primaryScale, secondaryScale, scheme }) {
        const primaryText = readableTextColor(primaryScale[5].hex);

        return {
            buttonPrimary: {
                background: `linear-gradient(135deg, ${primaryScale[4].hex}, ${primaryScale[6].hex})`,
                color: primaryText,
                borderRadius: `${radius}px`,
                border: `1px solid ${withAlpha(primaryScale[5].hex, 0.16)}`,
                boxShadow: `0 16px 36px ${withAlpha(primaryScale[6].hex, 0.28)}`,
            },
            buttonSecondary: {
                backgroundColor: withAlpha(theme.surface, scheme === "light" ? 0.86 : 0.7),
                color: theme.textPrimary,
                borderRadius: `${radius}px`,
                border: `1px solid ${withAlpha(secondaryScale[4].hex, 0.22)}`,
                boxShadow: `inset 0 1px 0 ${withAlpha("#FFFFFF", scheme === "light" ? 0.35 : 0.05)}`,
            },
            input: {
                color: theme.textPrimary,
                borderRadius: `${Math.max(radius - 2, 10)}px`,
                border: `1px solid ${withAlpha(primaryScale[4].hex, 0.24)}`,
                backgroundColor: withAlpha(theme.surfaceAlt, scheme === "light" ? 0.62 : 0.42),
                boxShadow: `inset 0 1px 0 ${withAlpha("#FFFFFF", scheme === "light" ? 0.5 : 0.05)}`,
            },
            badge: {
                backgroundColor: withAlpha(primaryScale[4].hex, scheme === "light" ? 0.16 : 0.2),
                color: primaryScale[5].hex,
                border: `1px solid ${withAlpha(primaryScale[4].hex, 0.24)}`,
            },
            card: {
                background: `linear-gradient(180deg, ${withAlpha(theme.surface, scheme === "light" ? 0.96 : 0.92)}, ${withAlpha(theme.surfaceAlt, scheme === "light" ? 0.82 : 0.86)})`,
                color: theme.textPrimary,
                borderRadius: `${radius + 8}px`,
                border: `1px solid ${withAlpha(primaryScale[3].hex, 0.16)}`,
                boxShadow: `0 24px 60px ${theme.shadowColor}`,
            },
        };
    }

    function defaultFontFromPreset(fontPreset, usage, fallbackDescription) {
        return {
            name: fontPreset.name,
            googleFamily: fontPreset.googleFamily,
            cssStack: fontPreset.cssStack,
            usage,
            description: fallbackDescription,
        };
    }

    function sanitizeFont(font, fallback, usage, description) {
        return {
            name: font && font.name ? font.name : fallback.name,
            googleFamily: font && font.googleFamily ? font.googleFamily : fallback.googleFamily,
            cssStack: font && font.cssStack ? font.cssStack : fallback.cssStack,
            usage,
            description: font && font.description ? font.description : description,
        };
    }

    function normalizeBlueprint(prompt, aiBlueprint) {
        const normalizedPrompt = String(prompt || "").trim().toLowerCase();
        const palettePreset = pickPalettePreset(normalizedPrompt);
        const typographyPreset = pickTypographyPreset(normalizedPrompt);

        const headingFallback = defaultFontFromPreset(
            typographyPreset.heading,
            "Headings",
            typographyPreset.description
        );
        const bodyFallback = defaultFontFromPreset(
            typographyPreset.body,
            "Body",
            "Body copy, labels, and supporting UI text stay clean and readable across dense screens."
        );

        const scheme = aiBlueprint && (aiBlueprint.scheme === "light" || aiBlueprint.scheme === "dark")
            ? aiBlueprint.scheme
            : detectScheme(normalizedPrompt, palettePreset.mode);

        const density = aiBlueprint && ["compact", "balanced", "spacious"].includes(aiBlueprint.density)
            ? aiBlueprint.density
            : detectDensity(normalizedPrompt);

        const radiusStyle = aiBlueprint && ["sharp", "soft", "rounded"].includes(aiBlueprint.radiusStyle)
            ? aiBlueprint.radiusStyle
            : detectRadiusStyle(normalizedPrompt);

        return {
            tone: aiBlueprint && aiBlueprint.tone
                ? aiBlueprint.tone
                : `${scheme === "dark" ? "Dark" : "Light"} ${palettePreset.industry} - ${density === "spacious" ? "Expansive" : density === "compact" ? "Compact" : "Balanced"} and ${includesAny(normalizedPrompt, keywordLibrary.bold) ? "Bold" : "Refined"}`,
            industry: aiBlueprint && aiBlueprint.industry ? aiBlueprint.industry : palettePreset.industry,
            summary: aiBlueprint && aiBlueprint.summary
                ? aiBlueprint.summary
                : buildSummary({
                    industry: palettePreset.industry,
                    scheme,
                    density,
                    prompt: normalizedPrompt,
                }),
            scheme,
            density,
            radiusStyle,
            radius: radiusValue(radiusStyle),
            primaryColor: normalizeHex(aiBlueprint && aiBlueprint.primaryColor ? aiBlueprint.primaryColor : palettePreset.primary),
            secondaryColor: normalizeHex(aiBlueprint && aiBlueprint.secondaryColor ? aiBlueprint.secondaryColor : palettePreset.secondary),
            neutralColor: normalizeHex(aiBlueprint && aiBlueprint.neutralColor ? aiBlueprint.neutralColor : palettePreset.neutral),
            keywords: Array.isArray(aiBlueprint && aiBlueprint.keywords) && aiBlueprint.keywords.length
                ? aiBlueprint.keywords.slice(0, 8)
                : collectKeywords(normalizedPrompt, palettePreset),
            fonts: [
                sanitizeFont(aiBlueprint && aiBlueprint.fonts ? aiBlueprint.fonts.heading : null, headingFallback, "Headings", headingFallback.description),
                sanitizeFont(aiBlueprint && aiBlueprint.fonts ? aiBlueprint.fonts.body : null, bodyFallback, "Body", bodyFallback.description),
            ],
        };
    }

    function loadFontPair(fonts) {
        const families = Array.from(new Set((fonts || []).map((font) => font.googleFamily))).filter(Boolean);
        if (!families.length) {
            return;
        }

        const href = `https://fonts.googleapis.com/css2?${families
            .map((family) => `family=${family}:wght@400;500;600;700`)
            .join("&")}&display=swap`;

        let link = document.getElementById("dynamic-fonts");
        if (!link) {
            link = document.createElement("link");
            link.id = "dynamic-fonts";
            link.rel = "stylesheet";
            document.head.appendChild(link);
        }
        link.href = href;
    }

    function generateDesignSystem(rawPrompt, aiBlueprint, sourceMeta) {
        const prompt = String(rawPrompt || "").trim();
        const blueprint = normalizeBlueprint(prompt, aiBlueprint);

        const primaryScale = buildScale(blueprint.primaryColor);
        const secondaryScale = buildScale(blueprint.secondaryColor);
        const neutralBase = blueprint.scheme === "light"
            ? mix("#DDE3EA", blueprint.neutralColor, 0.55)
            : mix("#4C5B70", blueprint.neutralColor, 0.68);
        const neutralScale = buildScale(neutralBase);
        const successScale = buildScale("#16A34A");
        const warningScale = buildScale("#F59E0B");
        const errorScale = buildScale("#DC2626");

        const theme = buildTheme({
            scheme: blueprint.scheme,
            primaryScale,
            secondaryScale,
            neutralColor: blueprint.neutralColor,
        });

        return {
            tone: blueprint.tone,
            meta: {
                prompt,
                industry: blueprint.industry,
                detectedKeywords: blueprint.keywords,
                summary: blueprint.summary,
                source: sourceMeta && sourceMeta.source ? sourceMeta.source : "local",
                model: sourceMeta && sourceMeta.model ? sourceMeta.model : null,
            },
            theme,
            colors: {
                primary: primaryScale,
                secondary: secondaryScale,
                neutral: neutralScale,
                success: successScale,
                warning: warningScale,
                error: errorScale,
            },
            typography: {
                fonts: blueprint.fonts,
                scale: buildTypeScale(blueprint.density),
            },
            spacing: buildSpacing(blueprint.density),
            components: buildComponents({
                theme,
                radius: blueprint.radius,
                primaryScale,
                secondaryScale,
                scheme: blueprint.scheme,
            }),
        };
    }

    window.CanvasAIGenerator = {
        generateDesignSystem,
        loadFontPair,
    };
})();
