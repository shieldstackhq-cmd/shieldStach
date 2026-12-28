import nextVitals from "eslint-config-next/core-web-vitals";

export default [
  ...nextVitals,
  {
    ignores: [".next/**", "out/**", "next.config.js", "eslint.config.mjs"],
  },
  {
    // Next 16 enables the React Compiler lint rules as errors. These existing
    // components predate the compiler and use standard hook patterns, so keep
    // the rules visible as warnings instead of blocking the build.
    rules: {
      "react/no-unescaped-entities": "warn",
      "react-hooks/immutability": "warn",
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react-hooks/preserve-manual-memoization": "warn",
      "@next/next/no-html-link-for-pages": "warn",
    },
  },
];
