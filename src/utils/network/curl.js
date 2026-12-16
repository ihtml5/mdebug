// 生成可直接粘贴执行的 curl 命令
export const shellQuote = value => `'${String(value).replace(/'/g, "'\\''")}'`;

export const resolveUrl = (url, base) => {
  if (!url) return '';
  const value = String(url);
  const baseUrl =
    base || (typeof window !== 'undefined' && window.location ? window.location.href : undefined);
  try {
    if (typeof URL === 'function' && baseUrl) {
      return new URL(value, baseUrl).href;
    }
  } catch (err) {
    // 解析失败时保留原始地址
  }
  return value;
};

export const serializeRequestBody = body => {
  if (body === undefined || body === null) return {};
  if (typeof body === 'string') return { body };
  if (typeof URLSearchParams !== 'undefined' && body instanceof URLSearchParams) {
    return { body: body.toString() };
  }
  if (typeof FormData !== 'undefined' && body instanceof FormData) {
    return { bodyType: 'FormData' };
  }
  return { bodyType: 'binary' };
};

export const normalizeHeaders = headers => {
  const result = {};
  if (!headers) return result;
  try {
    if (typeof Headers !== 'undefined' && headers instanceof Headers) {
      headers.forEach((value, name) => {
        result[name] = value;
      });
    } else if (Array.isArray(headers)) {
      headers.forEach(pair => {
        if (pair && pair.length >= 2) {
          result[pair[0]] = pair[1];
        }
      });
    } else if (typeof headers === 'object') {
      Object.keys(headers).forEach(name => {
        result[name] = headers[name];
      });
    }
  } catch (err) {
    // 忽略无法读取的 headers
  }
  return result;
};

export const buildCurlCommand = entry => {
  if (!entry || !entry.name) return '';
  const method = String(entry.method || 'GET').toUpperCase();
  const url = resolveUrl(entry.name, entry.baseUrl);
  const headers = entry.requestHeaders || {};
  const hasBody = typeof entry.requestBody === 'string' && entry.requestBody.length > 0;
  const parts = ['curl', shellQuote(url)];
  if (method !== 'GET' || hasBody) {
    parts.push('-X', method);
  }
  Object.keys(headers).forEach(name => {
    const value = headers[name];
    if (value === undefined || value === null) return;
    parts.push('-H', shellQuote(`${name}: ${value}`));
  });
  if (hasBody) {
    parts.push('--data-raw', shellQuote(entry.requestBody));
  }
  return parts.join(' ');
};
