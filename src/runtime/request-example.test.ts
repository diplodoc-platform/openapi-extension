import {describe, expect, it} from 'vitest';

import {requestExample} from './request-example';

describe('request examples', () => {
    const request = {
        url: 'https://api.example/items/1?q=a%26b',
        method: 'post',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({name: "O'Brien"}),
    };

    it('quotes the payload for the shell and preserves the request in JavaScript', () => {
        const curl = requestExample(request, 'cURL');
        expect(curl).toContain(`--data-raw '{"name":"O'\\''Brien"}'`);
        expect(curl).toContain("--header 'Content-Type: application/json'");
        expect(curl).toContain("--url '" + request.url + "'");

        const js = requestExample(request, 'JavaScript');
        expect(js).toContain(JSON.stringify(request.url));
        expect(js).toContain(JSON.stringify(request.body));
    });

    it('preserves multipart values, filenames and per-file content types', () => {
        const body = new FormData();
        body.append('label', '@literal');
        body.append('files', new File(['hello'], 'hello.txt'));
        body.append('files', new File(['{}'], 'sample.json', {type: 'application/json'}));
        body.append(
            'files',
            new File(['some text'], 'notes.txt', {type: 'text/plain; charset=utf-8'}),
        );
        const upload = {...request, body, headers: {}};

        const curl = requestExample(upload, 'cURL');
        expect(curl).toContain("--form-string 'label=@literal'");
        expect(curl).toContain(`--form 'files=@"./hello.txt";type=application/octet-stream'`);

        expect(curl).toContain(`--form 'files=@"./sample.json";type=application/json'`);

        expect(curl).toContain(
            `--form 'files=@"./notes.txt";headers="Content-Type: text/plain; charset=utf-8"'`,
        );

        const js = requestExample(upload, 'JavaScript');
        expect(js).toContain('body.append("label", "@literal")');
        expect(js).toContain('body.append("files", files[0], "hello.txt")');
    });
});
