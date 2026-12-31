import { defineConfig } from 'astro/config';
import vue from '@astrojs/vue';
import vercel from '@astrojs/vercel';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// Sul nostro server (pianeta-1) la build parte con NITRO_PRESET=node-server; altrove resta Vercel.
const nostroServer = process.env.NITRO_PRESET === 'node-server';
// Dietro Caddy: senza questi nomi Astro non si fida di dominio, https e IP passati dal proxy.
const allowedDomains = ['barbaracostantini.it', 'www.barbaracostantini.it', 'barbara-costantini.159-173-151-48.sslip.io'].map((hostname) => ({ hostname, protocol: 'https' }));

export default defineConfig({
  server: { port: 3456 },
  output: 'server',
  // Nessuna ISR: tutte le pagine sono SSR (prerender = false) e leggono Supabase a ogni
  // richiesta. Con isr attivo il CDN di Vercel teneva in cache l'HTML per 1h, ignorando
  // Cache-Control: no-store, e i salvataggi dell'admin non comparivano sul sito.
  security: { allowedDomains },
  adapter: nostroServer ? node({ mode: 'standalone' }) : vercel(),
  integrations: [
    vue(),
  ],
  // Indirizzo ufficiale. La sitemap non è più generata a build-time (elencava le pagine
  // admin e non i lavori, che stanno nel database): la serve src/pages/sitemap.xml.ts.
  site: 'https://www.barbaracostantini.it',
  image: {
    // Necessario per <Image src={membro.foto_url} ...> in src/pages/admin/team/[id].astro
    // (Task 14): astro:assets rifiuta di ottimizzare un'immagine remota il cui host non è
    // esplicitamente whitelisted qui, anche in SSR (`output: 'server'`). `fmplfkzqexaposaamgwi`
    // è il ref del progetto Supabase condiviso "pianeta-xp" (vedi supabase/README.md) — le
    // foto team caricate su Storage (bucket barbara-costantini-team) sono servite da questo
    // host.
    // fmplfkzqexaposaamgwi = dev Supabase; lqnwtmmhgmnxxtduvugh = prod Supabase.
    // Entrambi necessari: le foto caricate dall'admin su Storage (bucket
    // barbara-costantini-team / barbara-costantini-progetti) vengono servite dal
    // progetto attivo nell'env corrente. Senza la whitelist, <Image src={remoteUrl}>
    // lancia un errore "hostname not allowed" in SSR.
    domains: ['fmplfkzqexaposaamgwi.supabase.co', 'lqnwtmmhgmnxxtduvugh.supabase.co'],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
