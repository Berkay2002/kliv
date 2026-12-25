import { defineConfig, globalIgnores } from "eslint/config";
import nextCoreWebVitals from "eslint-config-next/core-web-vitals";
import typescriptEslint from "@typescript-eslint/eslint-plugin";
import react from "eslint-plugin-react";
import tsParser from "@typescript-eslint/parser";
import path from "node:path";
import { fileURLToPath } from "node:url";
import js from "@eslint/js";
import { FlatCompat } from "@eslint/eslintrc";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const compat = new FlatCompat({
    baseDirectory: __dirname,
    recommendedConfig: js.configs.recommended,
    allConfig: js.configs.all
});

export default defineConfig(
    [globalIgnores(["**/node_modules/", "**/.next/", "**/out/", "**/dist/"]), {
        extends: [
            ...nextCoreWebVitals,
            ...compat.extends("eslint:recommended"),
            ...compat.extends("prettier")
        ],

        plugins: {
            "@typescript-eslint": typescriptEslint,
            react,
        },

        languageOptions: {
            parser: tsParser,
        },

        rules: {
            // TypeScript checks these itself, and the core rules misread types.
            "no-undef": "off",
            "no-unused-vars": "off",
            "@typescript-eslint/no-unused-vars": "error",
            // New in eslint-plugin-react-hooks 7. Older components still break them.
            "react-hooks/set-state-in-effect": "warn",
            "react-hooks/immutability": "warn",
            "@typescript-eslint/no-explicit-any": "warn",
            "react/react-in-jsx-scope": "off",
            "react/prop-types": "off",
        },
    }],
);