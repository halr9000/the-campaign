import { defineConfig } from 'astro/config';

const [owner = 'halr9000', repository = 'the-campaign'] = (process.env.GITHUB_REPOSITORY || 'halr9000/the-campaign').split('/');
const isGitHubPages = process.env.GITHUB_ACTIONS === 'true';
const base = isGitHubPages ? `/${repository}` : '/the-campaign';
const site = isGitHubPages
  ? `https://${owner}.github.io${base}`
  : 'https://neo.taileffc7.ts.net/the-campaign';

export default defineConfig({
  site,
  base,
  output: 'static',
  vite: {
    server: {
      allowedHosts: ['neo.taileffc7.ts.net'],
    },
    preview: {
      allowedHosts: ['neo.taileffc7.ts.net'],
    },
  },
});
