// Adapted from push-receiver-v2 (MIT) - see ../../LICENSE.push-receiver-v2
// Only change from upstream: `require('uuid/v4')` -> native `crypto.randomUUID()`.
// This also fixes a real bug: `uuid@11` removed the `uuid/v4` subpath export,
// so this module throws MODULE_NOT_FOUND under any modern uuid version.
// Dropping the `uuid` package entirely removes both the bug and the need
// for a uuid override in consumers of this package.
const { randomUUID } = require('crypto');
const { register: registerGCM } = require('../gcm');
const { installFCM, registerFCM } = require('../fcm');

module.exports = register;

async function register(config) {
  // Should be unique by app - One GCM registration/token by app/appId
  const appId = `wp:receiver.push.com#${randomUUID()}`;
  const subscription = await registerGCM(appId);
  const installation = await installFCM(config);
  const result = await registerFCM({
    ...config,
    authToken : installation.authToken.token,
    token : subscription.token
  });
  // Need to be saved by the client
  return Object.assign({}, result, { gcm : subscription });
}
