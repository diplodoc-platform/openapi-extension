import type {SandboxRequest} from './sandbox';

function shellQuote(value: string) {
    return "'" + value.split("'").join(String.raw`'\''`) + "'";
}

function curlFormQuote(value: string) {
    return '"' + value.replace(/["\\]/g, String.raw`\$&`) + '"';
}

function curlExample({url, method, headers, body}: SandboxRequest) {
    const args = ['curl --globoff', '--request ' + shellQuote(method.toUpperCase())];
    for (const [name, value] of Object.entries(headers)) {
        args.push('--header ' + shellQuote(name + ': ' + value));
    }

    if (typeof body === 'string') {
        args.push('--data-raw ' + shellQuote(body));
    } else if (body) {
        for (const [name, part] of body.entries()) {
            if (typeof part === 'string') {
                args.push('--form-string ' + shellQuote(name + '=' + part));
            } else {
                const filename = curlFormQuote('./' + part.name);
                const contentType = part.type || 'application/octet-stream';
                const mimeOption = /[;,]/.test(contentType)
                    ? 'headers=' + curlFormQuote('Content-Type: ' + contentType)
                    : 'type=' + contentType;
                args.push('--form ' + shellQuote(`${name}=@${filename};${mimeOption}`));
            }
        }
    }

    args.push('--url ' + shellQuote(url));
    return args.join(' \\\n  ');
}

function javascriptExample({url, method, headers, body}: SandboxRequest) {
    const options = {url, method: method.toUpperCase(), headers};
    const setup = "import axios from 'axios';\n\n";
    if (typeof body === 'string' || !body) {
        return setup + `await axios(${JSON.stringify({...options, data: body}, null, 2)});`;
    }

    const lines = [
        setup + '// Pass the selected File objects in order.',
        'async function send(files) {',
        '  const body = new FormData();',
    ];
    let fileIndex = 0;
    for (const [name, part] of body.entries()) {
        const value =
            typeof part === 'string'
                ? JSON.stringify(part)
                : `files[${fileIndex++}], ${JSON.stringify(part.name)}`;
        lines.push(`  body.append(${JSON.stringify(name)}, ${value});`);
    }
    lines.push(`  return axios({...${JSON.stringify(options)}, data: body});`, '}');
    return lines.join('\n');
}

export function requestExample(request: SandboxRequest, language: 'cURL' | 'JavaScript') {
    return language === 'cURL' ? curlExample(request) : javascriptExample(request);
}
