/*
  Configuration loader for DocuSign settings used by the library.
  Prefers environment variables; falls back to config/appSettings.json if present.
*/

const fs = require('fs');
const path = require('path');

// Attempt to load appSettings.json from the config folder if it exists (optional)
const appSettingsPath = path.resolve(__dirname, '../config/appSettings.json');
let settings = {};
if (fs.existsSync(appSettingsPath)) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    settings = require(appSettingsPath);
  } catch (_) {
    settings = {};
  }
}

// Resolve OAuth base URL: explicit env wins; else derive from production flag
const dsOauthServer = process.env.DS_OAUTH_BASE_URL
  ? process.env.DS_OAUTH_BASE_URL
  : (settings.production ? 'https://account.docusign.com' : 'https://account-d.docusign.com');

// Overlay environment-driven values
settings.dsClientId = process.env.DS_CLIENT_ID || settings.dsClientId;
settings.dsJWTClientId = process.env.DS_JWT_CLIENT_ID || settings.dsJWTClientId || settings.dsClientId;
settings.impersonatedUserGuid = process.env.DS_IMPERSONATED_USER_GUID || settings.impersonatedUserGuid;
settings.appUrl = process.env.DS_APP_URL || settings.appUrl;

// Private key handling: prefer explicit path from env
settings.privateKeyLocation = process.env.DS_PRIVATE_KEY_PATH || settings.privateKeyLocation;

exports.config = {
  dsOauthServer,
  ...settings,
};

