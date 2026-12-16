import {
  buildCurlCommand,
  shellQuote,
  resolveUrl,
  serializeRequestBody,
  normalizeHeaders,
} from '@/utils/network/curl';

describe('utils/network/curl module', () => {
  test('GET request without request fields', () => {
    expect(buildCurlCommand({ name: 'http://localhost/api/user' })).toBe(
      "curl 'http://localhost/api/user'",
    );
  });

  test('POST request with headers and JSON body', () => {
    const entry = {
      name: 'http://localhost/api/user',
      method: 'post',
      requestHeaders: {
        'Content-Type': 'application/json',
        'X-Token': 'abc',
      },
      requestBody: '{"name":"mdebug"}',
    };
    expect(buildCurlCommand(entry)).toBe(
      "curl 'http://localhost/api/user' -X POST -H 'Content-Type: application/json' -H 'X-Token: abc' --data-raw '{\"name\":\"mdebug\"}'",
    );
  });

  test('escapes single quotes in url, headers and body', () => {
    const entry = {
      name: "http://localhost/api/it's",
      method: 'POST',
      requestHeaders: { 'X-Name': "it's me" },
      requestBody: "{\"text\":\"it's ok\"}",
    };
    expect(buildCurlCommand(entry)).toBe(
      "curl 'http://localhost/api/it'\\''s' -X POST -H 'X-Name: it'\\''s me' --data-raw '{\"text\":\"it'\\''s ok\"}'",
    );
    expect(shellQuote("a'b")).toBe("'a'\\''b'");
  });

  test('resolves relative url against current location', () => {
    expect(buildCurlCommand({ name: '/api/list?page=1' })).toBe(
      "curl 'http://localhost/api/list?page=1'",
    );
    expect(
      buildCurlCommand({
        name: '/api/list',
        baseUrl: 'https://example.com/app/index.html',
      }),
    ).toBe("curl 'https://example.com/api/list'");
    expect(resolveUrl('api/list', 'https://example.com/app/')).toBe(
      'https://example.com/app/api/list',
    );
  });

  test('legacy entry without method, headers or body falls back to GET', () => {
    const entry = {
      name: 'http://localhost/api/legacy',
      httpcode: 200,
      response: 'ok',
      type: 'xhr',
    };
    expect(buildCurlCommand(entry)).toBe("curl 'http://localhost/api/legacy'");
    expect(buildCurlCommand({})).toBe('');
    expect(buildCurlCommand(null)).toBe('');
  });

  test('GET with body keeps GET method', () => {
    const entry = {
      name: 'http://localhost/api/search',
      method: 'GET',
      requestBody: 'q=mdebug',
    };
    expect(buildCurlCommand(entry)).toBe(
      "curl 'http://localhost/api/search' -X GET --data-raw 'q=mdebug'",
    );
  });

  test('omits body for FormData and binary request bodies', () => {
    const formData = new FormData();
    formData.append('name', 'mdebug');
    const serialized = serializeRequestBody(formData);
    expect(serialized).toEqual({ bodyType: 'FormData' });
    expect(
      buildCurlCommand({
        name: 'http://localhost/api/upload',
        method: 'POST',
        requestHeaders: { 'X-Requested-With': 'XMLHttpRequest' },
        bodyType: serialized.bodyType,
      }),
    ).toBe("curl 'http://localhost/api/upload' -X POST -H 'X-Requested-With: XMLHttpRequest'");
  });

  test('serializeRequestBody handles text, URLSearchParams and empty bodies', () => {
    expect(serializeRequestBody(undefined)).toEqual({});
    expect(serializeRequestBody(null)).toEqual({});
    expect(serializeRequestBody('a=1')).toEqual({ body: 'a=1' });
    expect(serializeRequestBody(new URLSearchParams({ a: '1', b: '2' }))).toEqual({
      body: 'a=1&b=2',
    });
    expect(serializeRequestBody({ a: 1 })).toEqual({ bodyType: 'binary' });
  });

  test('normalizeHeaders handles plain objects and header pairs', () => {
    expect(normalizeHeaders({ 'Content-Type': 'application/json' })).toEqual({
      'Content-Type': 'application/json',
    });
    expect(normalizeHeaders([['X-A', '1'], ['X-B', '2']])).toEqual({
      'X-A': '1',
      'X-B': '2',
    });
    expect(normalizeHeaders(undefined)).toEqual({});
  });
});
