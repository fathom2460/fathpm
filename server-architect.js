"use strict";

const {
  Client, Events, GatewayIntentBits, ChannelType, PermissionsBitField, EmbedBuilder
} = require("discord.js");
const http = require("node:http");

const TOKEN = process.env.DISCORD_TOKEN;
const PREFIX = "!";
const BRAND = "亗";
const REASON = "Server Architect setup";
const PORT = Number(process.env.PORT) || 3000;
const P = PermissionsBitField.Flags;

// ---------------------------------------------------------------------------
// HTTP health endpoint. Render Web Services must listen on $PORT.
// It exposes no bot controls and no secrets.
// ---------------------------------------------------------------------------
const healthServer = http.createServer((req, res) => {
  const ok = req.url === "/health" || req.url === "/";
  res.writeHead(ok ? 200 : 404, { "content-type": "text/plain; charset=utf-8" });
  res.end(ok ? "Server Architect is running." : "Not found");
});
healthServer.listen(PORT, "0.0.0.0", () => {
  console.log(`HTTP health server listening on port ${PORT}`);
});

if (!TOKEN) {
  console.error("Missing DISCORD_TOKEN. Add it to your host's Environment Variables.");
  process.exit(1);
}

process.on("unhandledRejection", (error) => {
  console.error("Unhandled rejection:", error);
});

// ---------------------------------------------------------------------------
// Fonts
// Current font: small caps (ꜰᴀᴛʜʜᴇʟʟᴏ). Used for all channel and category names.
// Legacy font: the bold Unicode style used by the first version. Used only to
// find and rename channels that version already created, so re-running the
// bot does not produce duplicates.
// ---------------------------------------------------------------------------
const SMALL_CAPS = {
  a: "ᴀ", b: "ʙ", c: "ᴄ", d: "ᴅ", e: "ᴇ", f: "ꜰ", g: "ɢ", h: "ʜ", i: "ɪ",
  j: "ᴊ", k: "ᴋ", l: "ʟ", m: "ᴍ", n: "ɴ", o: "ᴏ", p: "ᴘ", q: "ǫ", r: "ʀ",
  s: "ꜱ", t: "ᴛ", u: "ᴜ", v: "ᴠ", w: "ᴡ", x: "x", y: "ʏ", z: "ᴢ",
};

function smallCaps(text) {
  return [...text.toLowerCase()].map((ch) => SMALL_CAPS[ch] ?? ch).join("");
}

function legacyStylize(text) {
  return [...text].map((ch) => {
    const code = ch.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(0x1d400 + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(0x1d41a + code - 97);
    return ch;
  }).join("");
}

const channelName = (label) => `│${BRAND}・${smallCaps(label)}・${BRAND}│`.toLowerCase();
const legacyChannelName = (label) => `│${BRAND}・${legacyStylize(label)}・${BRAND}│`.toLowerCase();
const categoryName = (label) => `${BRAND} ${smallCaps(label)} ${BRAND}`;
const legacyCategoryName = (label) => `${BRAND} ${legacyStylize(label.toUpperCase())} ${BRAND}`;

// ---------------------------------------------------------------------------
// Roles
// ---------------------------------------------------------------------------
const ROLE = {
  admin: `${BRAND} Admin`,
  verified: `${BRAND} Verified`,
  unverified: `${BRAND} Unverified`,
};

// Administrator can only be granted by a bot that holds it. If the bot does not,
// fall back to the subset of administrative permissions the bot actually has.
const ADMIN_FALLBACK = [
  P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages,
  P.ManageChannels, P.ManageRoles, P.KickMembers, P.BanMembers, P.MoveMembers,
  P.MuteMembers, P.DeafenMembers, P.Connect, P.Speak, P.AttachFiles,
  P.EmbedLinks, P.AddReactions, P.CreateInstantInvite,
];

async function adminPermissions(guild) {
  const mine = (await guild.members.fetchMe()).permissions;
  if (mine.has(P.Administrator)) return [P.Administrator];
  return ADMIN_FALLBACK.filter((flag) => mine.has(flag));
}

async function ensureRole(guild, name, permissions) {
  const existing = guild.roles.cache.find((r) => r.name === name);
  return existing ?? guild.roles.create({ name, permissions, reason: REASON });
}

// ---------------------------------------------------------------------------
// Permission templates. Each takes the role/user IDs and returns overwrites.
// Model: @everyone sees only the ACCESS category (the verification gate).
// Everything else is visible to Verified members, and admin-only areas are hidden
// from both @everyone and Verified.
// ---------------------------------------------------------------------------
const ov = (id, allow = [], deny = []) => ({ id, allow, deny });

const botAllow = (ids) => ov(ids.bot, [
  P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages,
  P.ManageChannels, P.EmbedLinks,
]);

const TEMPLATES = {
  // Visible to everyone so new members can find the verification gate. Only admins post.
  gate: (ids) => [
    ov(ids.everyone, [P.ViewChannel, P.ReadMessageHistory],
      [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads]),
    ov(ids.admin, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels]),
    botAllow(ids),
  ],

  // Verified members can chat. Everyone else cannot see the channel.
  chat: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel]),
    ov(ids.verified, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.AttachFiles,
      P.EmbedLinks, P.AddReactions]),
    ov(ids.admin, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages,
      P.ManageChannels, P.AttachFiles]),
    botAllow(ids),
  ],

  // Verified members can read but not post or start threads.
  readOnly: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel]),
    ov(ids.verified, [P.ViewChannel, P.ReadMessageHistory], [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads]),
    ov(ids.admin, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels]),
    botAllow(ids),
  ],

  // Verified members can see the channel and read it, but only the bot posts (via its
  // private submission modal). Submissions go to the admin-only #projects channel.
  release: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel]),
    ov(ids.verified, [P.ViewChannel, P.ReadMessageHistory], [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads]),
    ov(ids.admin, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels]),
    botAllow(ids),
  ],

  adminOnly: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel]),
    ov(ids.verified, [], [P.ViewChannel]),
    ov(ids.admin, [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages,
      P.ManageChannels, P.AttachFiles]),
    botAllow(ids),
  ],

  voice: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel, P.Connect]),
    ov(ids.verified, [P.ViewChannel, P.Connect, P.Speak, P.Stream]),
    ov(ids.admin, [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.MoveMembers, P.MuteMembers, P.DeafenMembers]),
  ],

  adminVoice: (ids) => [
    ov(ids.everyone, [], [P.ViewChannel, P.Connect]),
    ov(ids.verified, [], [P.ViewChannel, P.Connect]),
    ov(ids.admin, [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.MoveMembers, P.MuteMembers, P.DeafenMembers]),
  ],
};

// ---------------------------------------------------------------------------
// Layout. Each category has a template; each channel has its own template.
// The order here is the order the channels are created in.
// ---------------------------------------------------------------------------
const LAYOUT = [
  {
    label: "access & verification", template: "gate", channels: [
      { label: "join-verification", template: "gate", topic: "Read the rules and verify to unlock the server." },
      { label: "announcements", template: "gate", topic: "Official server announcements. Admins post updates here." },
    ],
  },
  {
    label: "project hq", template: "chat", channels: [
      { label: "project-ideas", template: "chat", topic: "Pitch ideas and start discussions for new projects." },
      { label: "project-verification", template: "chat", topic: "Submit projects for admin review before publication." },
      { label: "project-of-the-week", template: "readOnly", topic: "Featured approved project of the week. Admin posts only." },
      { label: "project-feedback", template: "chat", topic: "Share project screenshots, media and constructive feedback." },
      { label: "project-tools", template: "readOnly", topic: "Tools approved by the administration." },
      { label: "suggestions", template: "chat", topic: "Suggestions from verified community members." },
    ],
  },
  {
    label: "secure drops", template: "chat", channels: [
      { label: "project-release", template: "release", topic: "Submit finished projects using the Project Manager bot's private submission button." },
    ],
  },
  {
    label: "support & bugs", template: "chat", channels: [
      { label: "bugs-report", template: "chat", topic: "Report bugs and issues here." },
    ],
  },
  {
    label: "admin", template: "adminOnly", channels: [
      { label: "admin-channel", template: "adminOnly", topic: "Private administrator notes, discussions and logs." },
      { label: "projects", template: "adminOnly", topic: "Private project submissions delivered by the Project Manager bot." },
    ],
  },
  {
    label: "voice", template: "voice", channels: [
      { label: "general-vc", type: "voice", template: "voice" },
      { label: "project-work-vc", type: "voice", template: "voice" },
      { label: "admin-vc", type: "voice", template: "adminVoice" },
    ],
  },
];

// ---------------------------------------------------------------------------
// Find-or-create helpers. Matching accepts either the current name or the legacy
// name, and renames legacy matches, so re-running setup never duplicates anything.
// ---------------------------------------------------------------------------
function findByNames(guild, type, names) {
  const wanted = names.map((n) => n.toLowerCase());
  let best = null;
  let bestRank = Infinity;
  for (const channel of guild.channels.cache.values()) {
    if (channel.type !== type) continue;
    const rank = wanted.indexOf(channel.name.toLowerCase());
    if (rank !== -1 && rank < bestRank) {
      best = channel;
      bestRank = rank;
    }
  }
  return best;
}

async function ensureCategory(guild, label, overwrites) {
  const name = categoryName(label);
  const existing = findByNames(guild, ChannelType.GuildCategory, [name, legacyCategoryName(label)]);
  if (!existing) {
    return guild.channels.create({
      name, type: ChannelType.GuildCategory, permissionOverwrites: overwrites, reason: REASON,
    });
  }
  return existing.edit({ name, permissionOverwrites: overwrites, reason: REASON });
}

async function ensureChannel(guild, category, spec, overwrites) {
  const isVoice = spec.type === "voice";
  const type = isVoice ? ChannelType.GuildVoice : ChannelType.GuildText;
  const name = channelName(spec.label);
  const topic = !isVoice && spec.topic ? { topic: spec.topic } : {};
  const existing = findByNames(guild, type, [name, legacyChannelName(spec.label)]);

  if (!existing) {
    return guild.channels.create({
      name, type, parent: category.id, permissionOverwrites: overwrites, reason: REASON, ...topic,
    });
  }
  return existing.edit({
    name, parent: category.id, permissionOverwrites: overwrites, reason: REASON, ...topic,
  });
}

// ---------------------------------------------------------------------------
// Setup
// ---------------------------------------------------------------------------
async function runSetup(guild, botId) {
  const admin = await ensureRole(guild, ROLE.admin, await adminPermissions(guild));
  const verified = await ensureRole(guild, ROLE.verified, []);
  await ensureRole(guild, ROLE.unverified, []); // reserved for the verification bot

  const ids = {
    everyone: guild.roles.everyone.id,
    admin: admin.id,
    verified: verified.id,
    bot: botId,
  };

  const categories = {};
  for (const section of LAYOUT) {
    categories[section.label] = await ensureCategory(guild, section.label, TEMPLATES[section.template](ids));
  }

  const channels = {};
  for (const section of LAYOUT) {
    for (const spec of section.channels) {
      channels[spec.label] = await ensureChannel(
        guild, categories[section.label], spec, TEMPLATES[spec.template](ids),
      );
    }
  }
  return channels;
}

// ---------------------------------------------------------------------------
// Discord client
// ---------------------------------------------------------------------------
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
  ],
});

const running = new Set(); // guild IDs with a setup in progress

client.once(Events.ClientReady, (readyClient) => {
  console.log(`Discord connection successful. Server Architect online as ${readyClient.user.tag}`);
});

client.on(Events.Error, (error) => console.error("Discord client error:", error));
client.on(Events.ShardError, (error) => console.error("Discord gateway error:", error));

client.on(Events.MessageCreate, async (message) => {
  if (!message.guild || message.author.bot) return;
  if (message.content.trim().toLowerCase() !== `${PREFIX}start`) return;

  const guild = message.guild;
  const isOwner = guild.ownerId === message.author.id;
  const isAdmin = message.member?.permissions.has(P.Administrator) ?? false;
  if (!isOwner && !isAdmin) {
    return message.reply("Only a server administrator can run this setup.");
  }
  if (running.has(guild.id)) {
    return message.reply("Setup is already running for this server.");
  }

  running.add(guild.id);
  try {
    await message.reply("亗 **Server Architect** is building your server layout. This may take a moment...");
    const channels = await runSetup(guild, client.user.id);

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle("亗 Server Architect setup complete 亗")
      .setDescription(
        "Categories, channels, roles and permissions are in place. Re-running this command updates them without creating duplicates.\n\n" +
        "The Project Manager bot should post its submission button in the submission channel and forward entries to the admin-only projects channel."
      )
      .addFields(
        { name: "Roles", value: `${ROLE.admin}\n${ROLE.verified}\n${ROLE.unverified}`, inline: true },
        { name: "Private admin destination", value: `<#${channels["projects"].id}>`, inline: true },
        { name: "Submission channel", value: `<#${channels["project-release"].id}>`, inline: true },
      )
      .setFooter({ text: "亗 SERVER ARCHITECT 亗" });
    await message.channel.send({ embeds: [embed] });
  } catch (error) {
    console.error("Setup failed:", error);
    await message.channel.send(
      `Setup failed: ${error.message}. Confirm the bot has Manage Channels and Manage Roles, and that its role sits above the roles it manages.`
    ).catch(() => {});
  } finally {
    running.delete(guild.id);
  }
});

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, () => {
    console.log(`${signal} received, shutting down.`);
    healthServer.close();
    client.destroy();
    process.exit(0);
  });
}

// Checks whether this server can reach Discord's API at all. Logs the result either way.
async function checkDiscordReachable() {
  const started = Date.now();
  try {
    const res = await fetch("https://discord.com/api/v10/gateway", {
      signal: AbortSignal.timeout(15000),
    });
    console.log(`Discord API reachable: HTTP ${res.status} in ${Date.now() - started} ms`);
  } catch (error) {
    console.error(`Discord API NOT reachable after ${Date.now() - started} ms:`, error?.cause?.code || error?.message || error);
  }
}

async function startBot() {
  await checkDiscordReachable();

  console.log("Attempting Discord login...");
  const stallTimer = setTimeout(() => {
    console.error("Discord login still pending after 45 seconds. The gateway connection is stalled.");
  }, 45000);

  try {
    await client.login(TOKEN);
    clearTimeout(stallTimer);
    console.log("Discord login request accepted; waiting for the ready event...");
  } catch (error) {
    clearTimeout(stallTimer);
    console.error("DISCORD LOGIN FAILED:", error?.message || error);
    process.exit(1);
  }
}

startBot();
