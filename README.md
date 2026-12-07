# 亗 SERVER ARCHITECT 亗 (v2.0.0)

A one-time Discord server setup bot built with Node.js and discord.js v14. An administrator runs `!start` in the server, and the bot creates the roles, categories, channels and permissions. It also runs a small HTTP health endpoint for Render Web Services.

## What changed in v2

- **Font:** every channel and category name uses small caps (`ꜰᴀᴛʜʜᴇʟʟᴏ` style).
- **Migration without duplicates:** re-running `!start` finds channels from v1 by their old names and renames them. It does not create copies.
- **Verification gate now works:** in v1, every public channel was visible to @everyone, so the Verified role gated nothing. Now only the ACCESS category is visible to everyone. Project, support and voice channels require the Verified role. Admin channels are hidden from everyone except admins.
- **Admin role falls back safely:** Discord only lets a bot grant permissions it holds itself. If the bot lacks Administrator, the Admin role receives only the administrative permissions the bot actually has, instead of the setup failing.
- **Concurrency guard:** a second `!start` while setup is running is refused.
- **Permission check:** the owner or an administrator can run `!start`. Previously the check could fail on uncached members.
- **Clean shutdown:** handles SIGTERM and SIGINT, which Render sends on redeploy.
- **Better errors:** failures report the actual error and the likely fix.
- **Current discord.js event names** (`Events.ClientReady` and others).

## Channel names

| Category | Channel | Name |
|---|---|---|
| ACCESS & VERIFICATION | join-verification | `│亗・ᴊᴏɪɴ-ᴠᴇʀɪꜰɪᴄᴀᴛɪᴏɴ・亗│` |
| ACCESS & VERIFICATION | announcements | `│亗・ᴀɴɴᴏᴜɴᴄᴇᴍᴇɴᴛꜱ・亗│` |
| PROJECT HQ | project-ideas | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ɪᴅᴇᴀꜱ・亗│` |
| PROJECT HQ | project-verification | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ᴠᴇʀɪꜰɪᴄᴀᴛɪᴏɴ・亗│` |
| PROJECT HQ | project-of-the-week | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ᴏꜰ-ᴛʜᴇ-ᴡᴇᴇᴋ・亗│` |
| PROJECT HQ | project-feedback | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ꜰᴇᴇᴅʙᴀᴄᴋ・亗│` |
| PROJECT HQ | project-tools | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ᴛᴏᴏʟꜱ・亗│` |
| PROJECT HQ | suggestions | `│亗・ꜱᴜɢɢᴇꜱᴛɪᴏɴꜱ・亗│` |
| SECURE DROPS | project-release | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ʀᴇʟᴇᴀꜱᴇ・亗│` |
| SUPPORT & BUGS | bugs-report | `│亗・ʙᴜɢꜱ-ʀᴇᴘᴏʀᴛ・亗│` |
| ADMIN | admin-channel | `│亗・ᴀᴅᴍɪɴ-ᴄʜᴀɴɴᴇʟ・亗│` |
| ADMIN | projects | `│亗・ᴘʀᴏᴊᴇᴄᴛꜱ・亗│` |
| VOICE | general-vc | `│亗・ɢᴇɴᴇʀᴀʟ-ᴠᴄ・亗│` |
| VOICE | project-work-vc | `│亗・ᴘʀᴏᴊᴇᴄᴛ-ᴡᴏʀᴋ-ᴠᴄ・亗│` |
| VOICE | admin-vc | `│亗・ᴀᴅᴍɪɴ-ᴠᴄ・亗│` |

Categories use the same font, for example `亗 ᴘʀᴏᴊᴇᴄᴛ ʜǫ 亗`. The letter x has no small-caps form in Unicode, so it stays as a plain x.

## Permissions model

- **@everyone:** sees only ACCESS & VERIFICATION, and cannot post there.
- **Verified:** sees and uses the project, drops, support and voice channels. Project-of-the-week and project-tools are read-only. The release channel is view-only.
- **Admin:** full access everywhere.
- **Unverified:** created and reserved for your verification bot. This bot does not assign it.
- Admin-only channels are hidden from @everyone and Verified.

Assign the Verified role to members after they verify. Assign Admin manually to trusted administrators. The server owner already has full access.

## Run locally

1. Extract this ZIP and run `npm install`.
2. Set `DISCORD_TOKEN` to your bot token. Do not paste it into source code.
3. Run `npm start`.
4. In your server, run `!start` as an administrator.

## Bot setup in the Discord Developer Portal

- Bot > **Message Content Intent**: enabled (required for `!start`).
- Invite the bot with **Administrator**, or at minimum Manage Channels, Manage Roles, View Channels, Send Messages, Read Message History, Embed Links, and Move/Mute/Deafen Members. With Administrator, the Admin role gets full permissions. Without it, the Admin role gets only the permissions the bot holds.
- The bot's role must sit above any roles it needs to manage.

## Deploy on Render as a Web Service

1. Upload the **contents** of this folder to the root of a GitHub repository, so `package.json` and `server-architect.js` sit at the repository root. Do not upload only the ZIP.
2. In Render, create a **Web Service** from that repository.
3. Build command: `npm install`. Start command: `npm start`.
4. Under Environment, add `DISCORD_TOKEN`.
5. Deploy. The logs should show `HTTP health server listening on port ...` and `Discord connection successful`.
6. Run `!start` in your server as an administrator.

`/health` returns a plain status message and never reveals the token.

**Free-plan limitation:** Render Free Web Services spin down after inactivity. That is fine for a one-time setup run but not for keeping the bot online. For a persistent bot, use a paid plan or a Background Worker.

## Security

Never share your bot token. If it is exposed, reset it in the Discord Developer Portal and update `DISCORD_TOKEN` in Render.
