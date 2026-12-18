const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = Number(process.env.PORT || 3000);
const DEFAULT_MODEL = 'gpt-4o';
const DEFAULT_ENDPOINT = 'https://models.inference.ai.azure.com/chat/completions';

function loadEnvFile() {
    const envPath = path.join(__dirname, '.env');
    if (!fs.existsSync(envPath)) return;

    for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith('#')) continue;
        const separator = trimmed.indexOf('=');
        if (separator === -1) continue;
        const key = trimmed.slice(0, separator).trim();
        let value = trimmed.slice(separator + 1).trim();
        if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
            value = value.slice(1, -1);
        }
        if (!(key in process.env)) process.env[key] = value;
    }
}

loadEnvFile();

const apiKey = (process.env.GITHUB_MODELS_TOKEN || '').trim();
const endpoint = (process.env.GITHUB_MODELS_ENDPOINT || DEFAULT_ENDPOINT).trim();
const model = (process.env.GITHUB_MODELS_MODEL || DEFAULT_MODEL).trim();
const indexPath = path.join(__dirname, 'index.html');

function sendJson(response, status, body) {
    response.writeHead(status, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store'
    });
    response.end(JSON.stringify(body));
}

async function readJson(request) {
    let body = '';
    for await (const chunk of request) {
        body += chunk;
        if (body.length > 200000) {
            throw new Error('REQUEST_TOO_LARGE');
        }
    }
    return body ? JSON.parse(body) : {};
}

async function handleChat(request, response) {
    if (!apiKey) {
        sendJson(response, 503, {
            error: 'GITHUB_MODELS_TOKEN_NOT_CONFIGURED',
            message: 'Configure GITHUB_MODELS_TOKEN no servidor.'
        });
        return;
    }

    try {
        const payload = await readJson(request);
        const messages = Array.isArray(payload.messages) ? payload.messages : [];
        const validMessages = messages
            .filter(item => item && ['system', 'user', 'assistant'].includes(item.role))
            .filter(item => typeof item.content === 'string')
            .map(item => ({ role: item.role, content: item.content.slice(0, 50000) }))
            .slice(-41);

        if (validMessages.length === 0) {
            sendJson(response, 400, { error: 'INVALID_MESSAGES' });
            return;
        }

        const upstream = await fetch(endpoint, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model,
                messages: validMessages,
                temperature: payload.temperature === 0.3 ? 0.3 : 0.7
            })
        });

        const text = await upstream.text();
        if (!upstream.ok) {
            sendJson(response, upstream.status, {
                error: `HTTP_${upstream.status}`,
                message: text.slice(0, 2000)
            });
            return;
        }

        let data;
        try {
            data = JSON.parse(text);
        } catch {
            sendJson(response, 502, { error: 'INVALID_API_RESPONSE' });
            return;
        }

        sendJson(response, 200, {
            content: data.choices?.[0]?.message?.content || '',
            model
        });
    } catch (error) {
        if (error.message === 'REQUEST_TOO_LARGE') {
            sendJson(response, 413, { error: 'REQUEST_TOO_LARGE' });
        } else if (error instanceof SyntaxError) {
            sendJson(response, 400, { error: 'INVALID_JSON' });
        } else {
            console.error('Erro no GitHub Models:', error);
            sendJson(response, 502, {
                error: 'UPSTREAM_CONNECTION_FAILED',
                message: error.message
            });
        }
    }
}

function serveIndex(response) {
    fs.readFile(indexPath, (error, content) => {
        if (error) {
            sendJson(response, 500, { error: 'INDEX_NOT_FOUND' });
            return;
        }
        response.writeHead(200, {
            'Content-Type': 'text/html; charset=utf-8',
            'Cache-Control': 'no-store'
        });
        response.end(content);
    });
}

const server = http.createServer((request, response) => {
    const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

    if (request.method === 'GET' && url.pathname === '/api/status') {
        sendJson(response, 200, {
            configured: Boolean(apiKey),
            model
        });
        return;
    }

    if (request.method === 'POST' && url.pathname === '/api/chat') {
        handleChat(request, response);
        return;
    }

    if (request.method === 'GET' && (url.pathname === '/' || url.pathname === '/index.html')) {
        serveIndex(response);
        return;
    }

    sendJson(response, 404, { error: 'NOT_FOUND' });
});

server.listen(PORT, () => {
    console.log(`IssoProcura rodando em http://localhost:${PORT}`);
    console.log(apiKey ? `GitHub Models configurado (${model})` : 'GITHUB_MODELS_TOKEN ainda nao configurado');
});
