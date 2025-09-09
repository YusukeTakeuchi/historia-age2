import { defineConfig } from 'vite'

// Derive base path automatically on GitHub Pages project sites.
// When building in GitHub Actions, GITHUB_REPOSITORY is set as "owner/repo".
const repoName = process.env.GITHUB_REPOSITORY?.split('/').pop()
const isCI = !!process.env.GITHUB_ACTIONS
const base = isCI && repoName ? `/${repoName}/` : '/'

export default defineConfig({
  base,
  server: { port: 5173 },
})
