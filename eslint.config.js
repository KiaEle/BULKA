const ts = require("typescript-eslint");
module.exports = [
  ...ts.configs.recommended,
  { ignores: [".expo/**", "dist/**", "eslint.config.js"] },
];
