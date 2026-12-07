# 亗 SERVER ARCHITECT 亗

One-time Discord server setup bot built with Node.js and discord.js v14.

## Requirements
- Node.js 18.17+
- A Discord application/bot
- Bot invited to your server with Manage Channels, Manage Roles, View Channels, Send Messages, Read Message History, Embed Links.
- Enable **Message Content Intent** in Discord Developer Portal > Bot.

## Run
1. Extract this ZIP.
2. Run `npm install`.
3. Set the environment variable `DISCORD_TOKEN` to your bot token (do not paste it into source code or share it).
4. Run `npm start`.
5. In your Discord server, run `!start` as an administrator.

## Important permissions / privacy
- The bot creates `亗 Admin`, `亗 Verified`, and `亗 Unverified` roles.
- The server owner already has Discord's owner-level access. Assign `亗 Admin` to any other trusted administrators manually.
- Assign `亗 Verified` to members after your verification bot verifies them.
- `#project-release` is configured as a bot-powered submission panel: members can view it but cannot send ordinary messages. The permanent Project Manager bot should post a button there and collect submissions via an interaction/modal.
- Discord's **Read Message History** permission does not hide newly posted messages. Do not use it as a privacy boundary for member-to-member submissions.
- The setup command is idempotent for the named categories/channels; it reuses matching channels rather than making duplicates.

## Security
Never share your bot token. Store it as `DISCORD_TOKEN` in your hosting provider's Secrets/Environment Variables.
