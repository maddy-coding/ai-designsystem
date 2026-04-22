const fs = require("fs");
const http = require("http");
const path = require("path");
const { URL } = require("url");

const projectRoot = path.resolve(__dirname, "..");
loadDotEnv(path.join(projectRoot, ".env"));

const PORT = Number(process.env.PORT || 3000);
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || "";
const OPENAI_MODEL = process.env.OPENAI_MODEL || "gpt-5.3-codex";

const mimeTypes = {
    ".css": "text/css; charset=utf-8",
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".txt": "text/plain; charset=utf-8",
};

const blueprintSchema = {
    type: "object",
    additionalProperties: false,
    properties: {
        tone: { type: "string" },
        industry: { type: "string" },
        summary: { type: "string" },
        scheme: { type: "string", enum: ["light", "dark"] },
        density: { type: "string", enum: ["compact", "balanced", "spacious"] },
        radiusStyle: { type: "string", enum: ["sharp", "soft", "rounded"] },
        primaryColor: { type: "string" },
        secondaryColor: { type: "string" },
        neutralColor: { type: "string" },
        keywords: {
            type: "array",
            items: { type: "string" },
            minItems: 3,
            maxItems: 8,
        },
        fonts: {
            type: "object",
            additionalProperties: false,
            properties: {
                heading: fontSchema("headings"),
                body: fontSchema("body"),
            },
            required: ["heading", "body"],
        },
    },
    required: [
        "tone",
        "industry",
        "summary",
        "scheme",
        "density",
        "radiusStyle",
        "primaryColor",
        "secondaryColor",
        "neutralColor",
        "keywords",
        "fonts",
    ],
};

const server = http.createServer(async (req, res) => {
    try {
        const requestUrl = new URL(req.url, `http://${req.headers.host || "localhost"}`);

        if (req.method === "POST" && requestUrl.pathname === "/api/design-system") {
            await handleDesignSystemRequest(req, res);
            return;
        }

        if (req.method !== "GET") {
            sendJson(res, 405, { error: "Method not allowed." });
            return;
        }

        serveStatic(requestUrl.pathname, res);
    } catch (error) {
        console.error("Server error:", error);
        sendJson(res, 500, { error: "Unexpected server error." });
    }
});

server.listen(PORT, () => {
    console.log(`Design AI server running on http://localhost:${PORT}`);
});

async function handleDesignSystemRequest(req, res) {
    const body = await readJsonBody(req);
    const prompt = typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (!prompt) {
        sendJson(res, 400, { error: "Prompt is required." });
        return;
    }

    if (!OPENAI_API_KEY) {
        sendJson(res, 500, {
            error: "Missing OPENAI_API_KEY. Add it to your environment or .env file.",
        });
        return;
    }

    const response = await fetch("https://api.openai.com/v1/responses", {
        method: "POST",
        headers: {
            Authorization: `Bearer ${OPENAI_API_KEY}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: OPENAI_MODEL,
            reasoning: {
                effort: "medium",
            },
            instructions: [
                "You are a senior design systems architect.",
                "Generate a compact design blueprint for a modern web product.",
                "Choose tasteful, realistic colors and Google Fonts pairings that fit the user's product and tone.",
                "Return only data that matches the provided schema.",
                "All color fields must be 6-digit hex values beginning with #.",
                "For fonts, include the Google family name using + separators and a valid CSS stack.",
            ].join(" "),
            input: `Create a custom design system blueprint for this product prompt: ${prompt}`,
            text: {
                format: {
                    type: "json_schema",
                    name: "design_system_blueprint",
                    strict: true,
                    schema: blueprintSchema,
                },
            },
            max_output_tokens: 1200,
        }),
    });

    const payload = await response.json();
    if (!response.ok) {
        const apiMessage = payload && payload.error && payload.error.message
            ? payload.error.message
            : "OpenAI request failed.";
        sendJson(res, response.status, { error: apiMessage });
        return;
    }

    let blueprint;
    const parsedBlueprint = extractParsedResponse(payload);
    if (parsedBlueprint) {
        blueprint = parsedBlueprint;
    } else {
        const text = extractResponseText(payload);
        if (!text) {
            sendJson(res, 502, { error: "OpenAI returned an empty response." });
            return;
        }

        try {
            blueprint = JSON.parse(text);
        } catch (error) {
            console.error("Unable to parse model JSON:", text);
            sendJson(res, 502, { error: "OpenAI returned invalid JSON." });
            return;
        }
    }

    sendJson(res, 200, {
        blueprint,
        model: OPENAI_MODEL,
    });
}

function serveStatic(urlPathname, res) {
    const sanitizedPath = urlPathname === "/" ? "/index.html" : urlPathname;
    const filePath = path.resolve(projectRoot, `.${sanitizedPath}`);

    if (!filePath.startsWith(projectRoot)) {
        sendJson(res, 403, { error: "Forbidden." });
        return;
    }

    fs.readFile(filePath, (error, fileBuffer) => {
        if (error) {
            if (error.code === "ENOENT") {
                sendJson(res, 404, { error: "Not found." });
                return;
            }

            sendJson(res, 500, { error: "Unable to read file." });
            return;
        }

        const extension = path.extname(filePath).toLowerCase();
        res.writeHead(200, {
            "Content-Type": mimeTypes[extension] || "application/octet-stream",
            "Cache-Control": "no-store",
        });
        res.end(fileBuffer);
    });
}

function sendJson(res, statusCode, payload) {
    res.writeHead(statusCode, {
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
    });
    res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
    return new Promise((resolve, reject) => {
        let raw = "";

        req.on("data", (chunk) => {
            raw += chunk;
            if (raw.length > 1_000_000) {
                reject(new Error("Request body too large."));
                req.destroy();
            }
        });

        req.on("end", () => {
            if (!raw) {
                resolve({});
                return;
            }

            try {
                resolve(JSON.parse(raw));
            } catch (error) {
                reject(new Error("Invalid JSON body."));
            }
        });

        req.on("error", reject);
    });
}

function loadDotEnv(filePath) {
    if (!fs.existsSync(filePath)) {
        return;
    }

    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    lines.forEach((line) => {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) {
            return;
        }

        const separatorIndex = trimmed.indexOf("=");
        if (separatorIndex === -1) {
            return;
        }

        const key = trimmed.slice(0, separatorIndex).trim();
        const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");
        if (key && !process.env[key]) {
            process.env[key] = value;
        }
    });
}

function extractResponseText(payload) {
    if (payload && typeof payload.output_text === "string" && payload.output_text.trim()) {
        return payload.output_text;
    }

    if (!payload || !Array.isArray(payload.output)) {
        return "";
    }

    for (const item of payload.output) {
        if (!item || !Array.isArray(item.content)) {
            continue;
        }

        for (const contentItem of item.content) {
            if (contentItem && typeof contentItem.text === "string" && contentItem.text.trim()) {
                return contentItem.text;
            }
        }
    }

    return "";
}

function extractParsedResponse(payload) {
    if (!payload || !Array.isArray(payload.output)) {
        return null;
    }

    for (const item of payload.output) {
        if (!item || !Array.isArray(item.content)) {
            continue;
        }

        for (const contentItem of item.content) {
            if (contentItem && typeof contentItem.parsed === "object" && contentItem.parsed !== null) {
                return contentItem.parsed;
            }
        }
    }

    return null;
}

function fontSchema(description) {
    return {
        type: "object",
        additionalProperties: false,
        properties: {
            name: { type: "string" },
            googleFamily: { type: "string" },
            cssStack: { type: "string" },
            description: { type: "string" },
        },
        required: ["name", "googleFamily", "cssStack", "description"],
        description: `Font settings for ${description}.`,
    };
}
