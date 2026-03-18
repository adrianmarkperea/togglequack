import js from "@eslint/js";
import prettier from "eslint-config-prettier";

export default [
  js.configs.recommended,
  prettier,
  {
    languageOptions: {
      globals: {
        document: "readonly",
        window: "readonly",
        console: "readonly",
        BroadcastChannel: "readonly",
        crypto: "readonly",
        navigator: "readonly",
        setTimeout: "readonly",
        setInterval: "readonly",
        clearTimeout: "readonly",
        clearInterval: "readonly",
        confirm: "readonly",
        alert: "readonly",
        CustomEvent: "readonly",
        Blob: "readonly",
        URL: "readonly",
        File: "readonly",
      },
    },
  },
];
