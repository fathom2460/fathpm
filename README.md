# 亗 SERVER ARCHITECT 亗

One-time Discord server setup bot built with Node.js and discord.js v14. Includes a minimal HTTP health endpoint for Render Web Services.

## Requirements
- Node.js 18.17+
- A Discord application/bot
- Bot invited to your server with Manage Channels, Manage Roles, View Channels, Send Messages, Read Message History, Embed Links.
- Enable **Message Content Intent** in Discord Developer Portal > Bot.

## Run locally
1. Extract this ZIP.
2. Run `npm install`.
3. Set the environment variable `DISCORD_TOKEN` to your bot token (do not paste it into source code or share it).
4. Run `npm start`.
5. In your Discord server, run `!start` as an administrator.

## Deploy on Render as a Web Service
1. Upload the **contents** of this folder to the root of a GitHub repository (so `package.json` and `server-architect.js` are at the repository root). Do not upload only the ZIP archive.
2. In Render, create or open a **Web Service** connected to that repository.
3. Set the Build Command to `npm install` and Start Command to `npm start`.
4. Under Environment, add `DISCORD_TOKEN` with your bot token as the value. Do not put the token in GitHub or in this file.
5. Deploy. The logs should show `HTTP health server listening on port ...` and `Server Architect online as ...`.
6. Once the bot is online in Discord, run `!start` in your server as an administrator.

The HTTP server responds with a simple status message at `/health`; it does not expose your Discord token. Render requires a Web Service to listen on the port in `PORT`, which this version now does.

**Free-plan limitation:** Render Free Web Services can spin down after inactivity. This is suitable only for a brief one-time setup attempt and is not a reliable way to keep a Discord bot online continuously. Render Background Workers are designed for persistent bot processes, but are not on the free compute plan.

## Important permissions / privacy
- The bot creates `亗 Admin`, `亗 Verified`, and `亗 Unverified` roles.
- The server owner already has Discord's owner-level access. Assign `亗 Admin` to any other trusted administrators manually.
- Assign `亗 Verified` to members after your verification bot verifies them.
- `#project-release` is configured as a bot-powered submission panel: members can view it but cannot send ordinary messages. The permanent Project Manager bot should post a button there and collect submissions via an interaction/modal.
- Discord's **Read Message History** permission does not hide newly posted messages. Do not use it as a privacy boundary for member-to-member submissions.
- The setup command is idempotent for the named categories/channels; it reuses matching channels rather than making duplicates.

## Security
Never share your bot token. Store it as `DISCORD_TOKEN` in your hosting provider's Environment Variables. If the token is exposed, reset it in the Discord Developer Portal.
