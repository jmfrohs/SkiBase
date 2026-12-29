const path = require("path");

module.exports = {
  apps: [
    {
      name: "skibase",
      script: "index.js",
      cwd: path.join(__dirname, "server"),
      env: {
        NODE_ENV: "production",
        HOST: "127.0.0.1",
        PORT: "3003",
        APP_ORIGIN: "https://skibase-app.duckdns.org",
        WEBAUTHN_RP_ID: "skibase-app.duckdns.org",
      },
    },
  ],
};
