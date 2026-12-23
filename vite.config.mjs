export default {
  server: {
    host: "127.0.0.1",
    port: 5175,
    strictPort: true,
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/.git/**",
        "**/*.db*",
        "**/.*-key",
        "**/backup-*/**",
        "**/.venv/**",
        "**/uploads/**",
        "**/evidence/**",
        "**/*.py",
      ],
    },
    proxy: { "/api": "http://127.0.0.1:8010" },
  },
};
