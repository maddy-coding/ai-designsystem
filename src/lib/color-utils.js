(function () {
    function clamp(value, min, max) {
        return Math.min(Math.max(value, min), max);
    }

    function normalizeHex(hex) {
        const cleaned = String(hex || "").replace("#", "").trim();
        if (cleaned.length === 3) {
            return `#${cleaned.split("").map((char) => char + char).join("")}`.toUpperCase();
        }
        return `#${cleaned.padEnd(6, "0").slice(0, 6)}`.toUpperCase();
    }

    function hexToRgb(hex) {
        const normalized = normalizeHex(hex).slice(1);
        return {
            r: parseInt(normalized.slice(0, 2), 16),
            g: parseInt(normalized.slice(2, 4), 16),
            b: parseInt(normalized.slice(4, 6), 16),
        };
    }

    function rgbToHex(r, g, b) {
        return `#${[r, g, b]
            .map((channel) => clamp(Math.round(channel), 0, 255).toString(16).padStart(2, "0"))
            .join("")}`.toUpperCase();
    }

    function mix(hexA, hexB, weight) {
        const colorA = hexToRgb(hexA);
        const colorB = hexToRgb(hexB);
        const ratio = clamp(weight, 0, 1);

        return rgbToHex(
            colorA.r + (colorB.r - colorA.r) * ratio,
            colorA.g + (colorB.g - colorA.g) * ratio,
            colorA.b + (colorB.b - colorA.b) * ratio
        );
    }

    function withAlpha(hex, alpha) {
        const { r, g, b } = hexToRgb(hex);
        return `rgba(${r}, ${g}, ${b}, ${clamp(alpha, 0, 1)})`;
    }

    function luminance(hex) {
        const { r, g, b } = hexToRgb(hex);
        const channels = [r, g, b].map((value) => {
            const normalized = value / 255;
            return normalized <= 0.03928
                ? normalized / 12.92
                : Math.pow((normalized + 0.055) / 1.055, 2.4);
        });

        return (0.2126 * channels[0]) + (0.7152 * channels[1]) + (0.0722 * channels[2]);
    }

    function readableTextColor(hex) {
        return luminance(hex) > 0.45 ? "#08111A" : "#F8FAFC";
    }

    function buildScale(baseHex) {
        const steps = {
            50: mix(baseHex, "#FFFFFF", 0.9),
            100: mix(baseHex, "#FFFFFF", 0.8),
            200: mix(baseHex, "#FFFFFF", 0.66),
            300: mix(baseHex, "#FFFFFF", 0.48),
            400: mix(baseHex, "#FFFFFF", 0.24),
            500: normalizeHex(baseHex),
            600: mix(baseHex, "#000000", 0.12),
            700: mix(baseHex, "#000000", 0.24),
            800: mix(baseHex, "#000000", 0.38),
            900: mix(baseHex, "#000000", 0.54),
        };

        return Object.entries(steps).map(([shade, hex]) => ({
            shade: Number(shade),
            hex,
            textColor: readableTextColor(hex),
        }));
    }

    function roundTo(value, step) {
        return Math.round(value / step) * step;
    }

    window.CanvasAIColorUtils = {
        buildScale,
        clamp,
        hexToRgb,
        luminance,
        mix,
        normalizeHex,
        readableTextColor,
        rgbToHex,
        roundTo,
        withAlpha,
    };
})();
