import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";

export default defineConfig({
  site: "https://docs.kbllr.com",
  integrations: [
    starlight({
      title: "Core-X Docs",
      description:
        "Documentation for the Core-X local-first AI ecosystem on Apple Silicon",
      social: {
        github: "https://github.com/KBLLR/core-x",
      },
      logo: {
        src: "./src/assets/logo.svg",
        replacesTitle: false,
      },
      customCss: ["./src/styles/custom.css"],
      editLink: {
        baseUrl: "https://github.com/KBLLR/kbllr-docs/edit/main/",
      },
      sidebar: [
        { label: "Overview", slug: "index" },
        { label: "Quickstart", slug: "quickstart" },
        {
          label: "Architecture",
          items: [
            { label: "System Architecture", slug: "architecture" },
            { label: "Services & Ports", slug: "services" },
            { label: "Protocols", slug: "protocols" },
            { label: "Spacebot Orchestrator", slug: "spacebot" },
            { label: "MCP Servers", slug: "mcp-servers" },
            { label: "Media Stack", slug: "media-stack" },
          ],
        },
        {
          label: "Guides",
          items: [
            { label: "Unified UI", slug: "ui" },
            { label: "Figma for Dummies", slug: "figma" },
            { label: "CLI Usage", slug: "cli" },
            { label: "Common Workflows", slug: "workflows" },
            { label: "Data & Pipelines", slug: "data-pipelines" },
          ],
        },
        {
          label: "Ecosystem",
          items: [
            { label: "Museum", slug: "museum" },
            { label: "Anthology", slug: "anthology" },
            { label: "Disk Study", slug: "disk-study" },
          ],
        },
        {
          label: "Reference",
          items: [
            { label: "API Reference", slug: "api-reference" },
            { label: "Truth-Check", slug: "truth-check" },
            { label: "Troubleshooting", slug: "troubleshooting" },
            { label: "Command Cheat-Sheet", slug: "cheat-sheet" },
          ],
        },
        { label: "Changelog", slug: "changelog" },
      ],
      head: [
        {
          tag: "meta",
          attrs: {
            name: "generator",
            content: "kbllr-docs docgen",
          },
        },
        {
          tag: "script",
          attrs: {
            src: "/resize-columns.js",
            defer: true,
          },
        },
      ],
    }),
  ],
});
