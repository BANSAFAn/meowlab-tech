import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://tech.meowlab.fun',
  output: 'static',
  trailingSlash: 'always',
  build: {
    format: 'directory',
  },
});
