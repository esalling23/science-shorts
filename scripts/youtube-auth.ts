/**
 * Gets a YouTube refresh token for YOUTUBE_REFRESH_TOKEN.
 * Needs a "Desktop app" OAuth client in a Personal mode project that has the YouTube Data API v3 enabled,
 * and YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in .env. See src/modules/youtube/README.md.
 */
import { YOUTUBE_SCOPES } from '../src/modules/youtube/youtube-client';

const clientId = process.env.YOUTUBE_CLIENT_ID;
const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
if (!clientId || !clientSecret) {
  console.error('Set YOUTUBE_CLIENT_ID and YOUTUBE_CLIENT_SECRET in .env first.');
  process.exit(1);
}

const port = 53682;
const redirectUri = `http://127.0.0.1:${port}/callback`;
const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?${new URLSearchParams({
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: YOUTUBE_SCOPES.join(' '),
  access_type: 'offline',
  prompt: 'consent',
})}`;

const server = Bun.serve({
  port,
  hostname: '127.0.0.1',
  async fetch(request) {
    const url = new URL(request.url);
    if (url.pathname !== '/callback') return new Response('Not found', { status: 404 });
    const code = url.searchParams.get('code');
    if (!code) return new Response(`Authorization failed: ${url.searchParams.get('error')}`, { status: 400 });

    const response = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });
    const body = (await response.json()) as { refresh_token?: string; error?: string };
    setTimeout(() => server.stop(), 100);
    if (!body.refresh_token) {
      console.error('No refresh token returned:', body);
      return new Response('No refresh token returned. See the terminal.', { status: 500 });
    }
    console.log('\nAdd this line to .env:\n');
    console.log(`YOUTUBE_REFRESH_TOKEN=${body.refresh_token}\n`);
    return new Response('Done. The refresh token is printed in the terminal. You can close this tab.');
  },
});

console.log(`Open this URL in a browser signed in to the channel's Google account:\n\n${authUrl}\n`);
