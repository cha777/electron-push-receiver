// Adapted from push-receiver-v2 (MIT) - see ../../LICENSE.push-receiver-v2
// Replaces `request-promise` (and transitively `request`, `tough-cookie`,
// `qs`, and a vulnerable nested `form-data`) with Node's built-in fetch.
// Preserves the original module's behavior exactly: infinite retry with a
// backoff that steps 5s per attempt, capped at 15s.
const { waitFor } = require('../timeout');

const MAX_RETRY_TIMEOUT = 15; // seconds
const RETRY_STEP = 5; // seconds

module.exports = requestWithRetry;
// Non-retrying single-shot variant, used by fcm/index.js (which never retried before).
module.exports.once = doRequest;

function requestWithRetry(options) {
  return retry(0, options);
}

async function retry(retryCount, options) {
  try {
    return await doRequest(options);
  } catch (e) {
    const timeout = Math.min(retryCount * RETRY_STEP, MAX_RETRY_TIMEOUT);
    console.error(`Request failed : ${e.message}`);
    console.error(`Retrying in ${timeout} seconds`);
    await waitFor(timeout * 1000);
    return retry(retryCount + 1, options);
  }
}

async function doRequest({ url, method = 'GET', headers = {}, body, form, encoding, json }) {
  let requestBody = body;
  const requestHeaders = { ...headers };

  if (form) {
    requestBody = new URLSearchParams(form).toString();
    if (!requestHeaders['Content-Type']) {
      requestHeaders['Content-Type'] = 'application/x-www-form-urlencoded';
    }
  } else if (json && body !== undefined) {
    requestBody = JSON.stringify(body);
    if (!requestHeaders['Content-Type']) {
      requestHeaders['Content-Type'] = 'application/json';
    }
  }

  const response = await fetch(url, { method, headers: requestHeaders, body: requestBody });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Request to ${url} failed with status ${response.status}: ${text}`);
  }

  if (encoding === null) {
    return Buffer.from(await response.arrayBuffer());
  }
  if (json) {
    return response.json();
  }
  return response.text();
}
