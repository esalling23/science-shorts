# YouTube

Uploads videos to the YouTube channel, and reads the statistics and top comments of the channel's recent uploads. The `publish-youtube` step uploads the final video, and the `read-channel-signals` step of the audience feedback workflow reads the statistics and comments.

- **Credentials:** `YOUTUBE_CLIENT_ID`, `YOUTUBE_CLIENT_SECRET` and `YOUTUBE_REFRESH_TOKEN`. Run `bun run youtube:auth` to create the refresh token.
- **Scopes:** `youtube.upload` and `youtube.readonly`, listed in `YOUTUBE_SCOPES`.
- **Upload settings:** `youtube.privacyStatus`, `youtube.categoryId` and `youtube.madeForKids` in the video config.

## Setup

The OAuth client is a "Desktop app" client in a Google Cloud project that uses **Personal mode**. A Personal mode project works only for the Google account that created it. It needs no branding (homepage or privacy policy), no app verification and no test users. It does not show the "unverified app" screen, and its refresh tokens do not expire after 7 days.

The current client is in project number 66099089816. Its client id starts with `66099089816-`.

### Why not an External project

The project `mastra-workflows` (project number 233532373213, app name "Mastra Videos") has the user type External, and it is not used. An External app in "Testing" status allows only listed test users to sign in, and their refresh tokens expire after 7 days. That expiry breaks the daily `audience-feedback` workflow every week. Changing the app to "In production" requires a homepage and a privacy policy on the Branding page. The user type is a one-time choice, so an External or Internal project cannot be changed to Personal mode.

### Create a Personal mode project

1. Sign in to Google Cloud Console with the Google account that manages the YouTube channel. No other account can authorize a Personal mode app, not even a project Owner.
2. Open https://console.cloud.google.com/auth/overview/personal
3. Create a new project on that page, or select the existing Personal mode project. If the page asks you to select a project first, create an empty project at https://console.cloud.google.com/projectcreate, select it, and open the link from step 2 again. Personal mode works only for a project whose Google Auth Platform setup has not started.
4. Choose "Desktop app" as the client type, accept the terms and continue. Copy the client id and the client secret at this step, because Google does not show the secret in full again.
5. Enable YouTube Data API v3 in **the same project**: https://console.cloud.google.com/apis/library/youtube.googleapis.com. Check that the project picker at the top of the page shows the Personal mode project. For the current project, this link selects it: https://console.developers.google.com/apis/api/youtube.googleapis.com/overview?project=66099089816
6. Put the client id and secret in `.env` as `YOUTUBE_CLIENT_ID` and `YOUTUBE_CLIENT_SECRET`.
7. Run `bun run youtube:auth`, open the printed URL, and sign in with the same account. The script receives the callback on `http://127.0.0.1:53682/callback`. A Desktop app client accepts any loopback port, so the client does not need a redirect URI. Copy the printed `YOUTUBE_REFRESH_TOKEN` line into `.env`.
8. Restart `bun run dev`. The dev server reads `.env` only when it starts.

A refresh token works only with the client that issued it. After you change `YOUTUBE_CLIENT_ID`, run `bun run youtube:auth` again.

### Find the client later

Open https://console.cloud.google.com/auth/overview/personal while signed in as the channel's account. The Clients page of another project, such as https://console.cloud.google.com/auth/clients?project=mastra-workflows, does not list it. The project picker shows project names and project ids, not project numbers, so searching the picker for 66099089816 does not find the project.

## Troubleshooting

The number at the start of `YOUTUBE_CLIENT_ID`, before the first `-`, is the project number of the client's project. Google checks every API call against that project. The API must be enabled in that project, and the refresh token must come from that client.

- **`403 accessNotConfigured` or `SERVICE_DISABLED`, "YouTube Data API v3 has not been used in project N"**: the API is not enabled in project N, which is the client's project. Enabling it in a different project, such as `mastra-workflows`, does not help. Open the link in the error message, which selects project N, and click Enable. The error comes from the API call, after the token refresh has worked, so the refresh token is not the cause.
- **`Error 403: access_denied`, "has not completed the Google verification process" during `youtube:auth`**: the client is in an External project in Testing status, such as `mastra-workflows`, and the account is not a test user. Use a Personal mode client, as described in Setup.
- **`client_user_mismatch` during `youtube:auth`**: the account you chose did not create the Personal mode project. Sign in with the account that created it.
- **`400 invalid_grant` in "Google token refresh failed"**: the refresh token was revoked, has expired (refresh tokens from a Testing app expire after 7 days), or was issued for a different client. Run `bun run youtube:auth` again.
- **`401 invalid_client` or `unauthorized_client`**: the client secret is wrong, or the client id and the secret come from different clients.
- **The error stays after a fix**: restart the dev server, because it still uses the old `.env` values. After you enable an API, Google can take a few minutes to apply the change.

## Actions

- `upload` (write): uploads an mp4 file with a title, description and tags, and returns the new video id. The title is cut to 100 characters and the description to 5000, which are YouTube's limits. It needs a person's approval, because the video becomes visible to other people. The `publish-youtube` step passes `{ approvedBy: 'review:video-review' }`, because a person approves the video in that review just before the step.
- `recent-video-signals` (read): returns the views, likes, comment count and top comments of the most recent uploads.

## Files

- `module.ts`: the module class and its actions.
- `youtube-client.ts`: `YouTubeClient`, which refreshes the access token and calls the YouTube Data API. The `publish-youtube` step calls the `upload` action, and the `read-channel-signals` step calls the `recent-video-signals` action.

## Notes

- A video with comments turned off returns 403 for its comments. Its statistics are still returned, with an empty comment list.
