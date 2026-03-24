module.exports = {
  root: true,
  env: {
    browser: true,
    node: true,
    es2021: true
  },
  extends: ["eslint:recommended"],
  ignorePatterns: [
    "dist/**",
    "public/assets/maps/**",
    "public/assets/vendor/**",
    "public/assets/**/*.min.js",
    "public/assets/app.css",
    "playwright-report/**",
    "test-results/**"
  ],
  overrides: [
    {
      files: [
        "public/assets/app/**/*.js",
        "public/assets/data/**/*.js",
        "public/assets/entries/**/*.js",
        "public/assets/runtime/**/*.js"
      ],
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "module"
      },
      rules: {
        "no-console": "off",
        "no-unused-vars": [
          "warn",
          {
            argsIgnorePattern: "^_",
            ignoreRestSiblings: true
          }
        ]
      }
    },
    {
      files: ["public/**/*.js"],
      excludedFiles: [
        "public/assets/app/**/*.js",
        "public/assets/data/**/*.js",
        "public/assets/entries/**/*.js",
        "public/assets/runtime/**/*.js"
      ],
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "script"
      },
      rules: {
        "no-console": "off",
        "no-unused-vars": [
          "warn",
          {
            argsIgnorePattern: "^_",
            ignoreRestSiblings: true
          }
        ]
      }
    },
    {
      files: ["*.config.cjs", "*.config.js", "tests/**/*.js"],
      parserOptions: {
        ecmaVersion: "latest",
        sourceType: "script"
      },
      rules: {
        "no-console": "off",
        "no-unused-vars": [
          "warn",
          {
            argsIgnorePattern: "^_",
            ignoreRestSiblings: true
          }
        ]
      }
    }
  ]
};
