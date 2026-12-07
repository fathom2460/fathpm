const {
  Client, GatewayIntentBits, ChannelType, PermissionsBitField,
  EmbedBuilder
} = require("discord.js");
const http = require("node:http");

const TOKEN = process.env.DISCORD_TOKEN;
const PREFIX = "!";
const BRAND = "亗";

// Render Web Services require the process to listen on the assigned HTTP port.
// This tiny health endpoint does not expose bot controls or secrets.
const PORT = Number(process.env.PORT) || 3000;
const healthServer = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    res.writeHead(200, { "content-type": "text/plain; charset=utf-8" });
    res.end("Server Architect is running.");
    return;
  }
  res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
  res.end("Not found");
});
healthServer.listen(PORT, "0.0.0.0", () => {
  console.log(`HTTP health server listening on port ${PORT}`);
});

if (!TOKEN) {
  console.error("Missing DISCORD_TOKEN. Add it to your host's Secrets/Environment Variables.");
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const P = PermissionsBitField.Flags;

function stylize(text) {
  // Decorative mixed Unicode look, while keeping names readable/searchable.
  const map = {
    A:"𝐀",B:"𝐁",C:"𝐂",D:"𝐃",E:"𝐄",F:"𝐅",G:"𝐆",H:"𝐇",I:"𝐈",J:"𝐉",
    K:"𝐊",L:"𝐋",M:"𝐌",N:"𝐍",O:"𝐎",P:"𝐏",Q:"𝐐",R:"𝐑",S:"𝐒",T:"𝐓",
    U:"𝐔",V:"𝐕",W:"𝐖",X:"𝐗",Y:"𝐘",Z:"𝐙",
    a:"𝐚",b:"𝐛",c:"𝐜",d:"𝐝",e:"𝐞",f:"𝐟",g:"𝐠",h:"𝐡",i:"𝐢",j:"𝐣",
    k:"𝐤",l:"𝐥",m:"𝐦",n:"𝐧",o:"𝐨",p:"𝐩",q:"𝐪",r:"𝐫",s:"𝐬",t:"𝐭",
    u:"𝐮",v:"𝐯",w:"𝐰",x:"𝐱",y:"𝐲",z:"𝐳"
  };
  return [...text].map(ch => map[ch] || ch).join("");
}
const channelName = (label) => `│${BRAND}・${stylize(label)}・${BRAND}│`.toLowerCase();

async function ensureRole(guild, name, permissions = []) {
  let role = guild.roles.cache.find(r => r.name === name);
  if (!role) role = await guild.roles.create({
    name, permissions, reason: "Server Architect setup"
  });
  return role;
}
async function ensureCategory(guild, name, overwrites) {
  let channel = guild.channels.cache.find(c => c.type === ChannelType.GuildCategory && c.name === name);
  if (!channel) channel = await guild.channels.create({
    name, type: ChannelType.GuildCategory, permissionOverwrites: overwrites,
    reason: "Server Architect setup"
  });
  else await channel.permissionOverwrites.set(overwrites, "Server Architect permission setup");
  return channel;
}
async function ensureText(guild, category, label, overwrites, topic) {
  const name = channelName(label);
  let channel = guild.channels.cache.find(c => c.type === ChannelType.GuildText && c.name === name);
  if (!channel) channel = await guild.channels.create({
    name, type: ChannelType.GuildText, parent: category.id,
    permissionOverwrites: overwrites, topic,
    reason: "Server Architect setup"
  });
  else {
    await channel.setParent(category.id, { lockPermissions: false });
    await channel.permissionOverwrites.set(overwrites, "Server Architect permission setup");
    if (topic) await channel.setTopic(topic).catch(() => {});
  }
  return channel;
}
async function ensureVoice(guild, category, label, overwrites) {
  const name = channelName(label);
  let channel = guild.channels.cache.find(c => c.type === ChannelType.GuildVoice && c.name === name);
  if (!channel) channel = await guild.channels.create({
    name, type: ChannelType.GuildVoice, parent: category.id,
    permissionOverwrites: overwrites, reason: "Server Architect setup"
  });
  else {
    await channel.setParent(category.id, { lockPermissions: false });
    await channel.permissionOverwrites.set(overwrites, "Server Architect permission setup");
  }
  return channel;
}

client.once("ready", () => {
  console.log(`亗 Discord connection successful. Server Architect online as ${client.user.tag}`);
});

client.on("error", (error) => {
  console.error("Discord client error:", error);
});

client.on("shardError", (error) => {
  console.error("Discord gateway connection error:", error);
});

client.on("messageCreate", async (message) => {
  if (!message.guild || message.author.bot || message.content.trim().toLowerCase() !== `${PREFIX}start`) return;
  if (!message.member.permissions.has(P.Administrator) && message.guild.ownerId !== message.author.id) {
    return message.reply("Only a server administrator can run this setup.");
  }

  const guild = message.guild;
  await message.reply("亗 **Server Architect** is building your server layout. This may take a moment...");

  try {
    const everyone = guild.roles.everyone;
    const admin = await ensureRole(guild, "亗 Admin", [P.Administrator]);
    const verified = await ensureRole(guild, "亗 Verified", []);
    await ensureRole(guild, "亗 Unverified", []);

    // The server owner already has full access. The Admin role is available for other trusted admins.
    const everyoneHidden = [
      { id: everyone.id, deny: [P.ViewChannel] }
    ];
    const everyoneReadOnly = [
      { id: everyone.id, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.CreatePublicThreads, P.CreatePrivateThreads] }
    ];
    const verifiedText = [
      { id: everyone.id, deny: [P.ViewChannel] },
      { id: verified.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory] },
      { id: admin.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels] }
    ];
    const publicText = [
      { id: everyone.id, allow: [P.ViewChannel, P.ReadMessageHistory, P.SendMessages], deny: [P.ManageMessages, P.ManageChannels] },
      { id: admin.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels] }
    ];
    const readOnly = [
      { id: everyone.id, allow: [P.ViewChannel, P.ReadMessageHistory], deny: [P.SendMessages, P.ManageMessages] },
      { id: admin.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages] }
    ];
    const adminOnly = [
      { id: everyone.id, deny: [P.ViewChannel] },
      { id: verified.id, deny: [P.ViewChannel] },
      { id: admin.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels, P.AttachFiles] }
    ];
    const publicVoice = [
      { id: everyone.id, deny: [P.ViewChannel, P.Connect] },
      { id: verified.id, allow: [P.ViewChannel, P.Connect, P.Speak, P.Stream] },
      { id: admin.id, allow: [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.MoveMembers, P.MuteMembers, P.DeafenMembers] }
    ];
    const adminVoice = [
      { id: everyone.id, deny: [P.ViewChannel, P.Connect] },
      { id: verified.id, deny: [P.ViewChannel, P.Connect] },
      { id: admin.id, allow: [P.ViewChannel, P.Connect, P.Speak, P.Stream, P.MoveMembers, P.MuteMembers, P.DeafenMembers] }
    ];

    const access = await ensureCategory(guild, `亗 ${stylize("ACCESS & VERIFICATION")} 亗`, everyoneReadOnly);
    const project = await ensureCategory(guild, `亗 ${stylize("PROJECT HQ")} 亗`, publicText);
    const drops = await ensureCategory(guild, `亗 ${stylize("SECURE DROPS")} 亗`, publicText);
    const support = await ensureCategory(guild, `亗 ${stylize("SUPPORT & BUGS")} 亗`, publicText);
    const adminCat = await ensureCategory(guild, `亗 ${stylize("ADMIN")} 亗`, adminOnly);
    const voice = await ensureCategory(guild, `亗 ${stylize("VOICE")} 亗`, publicVoice);

    await ensureText(guild, access, "join-verification", everyoneReadOnly, "Read the rules and verify to unlock the server.");
    await ensureText(guild, access, "announcements", everyoneReadOnly, "Official server announcements. Admins post updates here.");

    await ensureText(guild, project, "project-ideas", publicText, "Pitch ideas and start discussions for new projects.");
    await ensureText(guild, project, "project-verification", publicText, "Submit projects for admin review before publication.");
    await ensureText(guild, project, "project-of-the-week", readOnly, "Featured approved project of the week. Admin posts only.");
    await ensureText(guild, project, "project-feedback", publicText, "Share project screenshots, media and constructive feedback.");
    await ensureText(guild, project, "project-tools", readOnly, "Tools approved by the administration.");
    await ensureText(guild, project, "suggestions", verifiedText, "Suggestions from verified community members.");

    // Privacy note: Discord's Read Message History permission does NOT hide new messages.
    // Keep this channel as a bot-powered submission panel; Project Manager should use buttons/modals.
    const releaseOverwrites = [
      { id: everyone.id, allow: [P.ViewChannel], deny: [P.SendMessages, P.ReadMessageHistory] },
      { id: verified.id, allow: [P.ViewChannel], deny: [P.SendMessages, P.ReadMessageHistory] },
      { id: admin.id, allow: [P.ViewChannel, P.SendMessages, P.ReadMessageHistory, P.ManageMessages, P.ManageChannels] },
      { id: client.user.id, allow: [P.ViewChannel, P.SendMessages, P.EmbedLinks, P.ReadMessageHistory, P.ManageMessages] }
    ];
    const release = await ensureText(guild, drops, "project-release", releaseOverwrites, "Submit finished projects using the Project Manager bot's private submission button.");

    await ensureText(guild, support, "bugs-report", publicText, "Report bugs and issues here.");
    await ensureText(guild, adminCat, "admin-channel", adminOnly, "Private administrator notes, discussions and logs.");
    const projects = await ensureText(guild, adminCat, "projects", adminOnly, "Private project submissions delivered by the Project Manager bot.");

    await ensureVoice(guild, voice, "general-vc", publicVoice);
    await ensureVoice(guild, voice, "project-work-vc", publicVoice);
    await ensureVoice(guild, voice, "admin-vc", adminVoice);

    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle("亗 Server Architect setup complete 亗")
      .setDescription("Your categories, channels, roles and baseline permissions have been created.\n\nThe permanent Project Manager bot can place its private submission panel in #project-release and forward submissions to the private #projects channel.")
      .addFields(
        { name: "Roles created", value: "亗 Admin\n亗 Verified\n亗 Unverified", inline: true },
        { name: "Private admin destination", value: `<#${projects.id}>`, inline: true },
        { name: "Submission channel", value: `<#${release.id}>`, inline: true }
      )
      .setFooter({ text: "亗 SERVER ARCHITECT 亗" });
    await message.channel.send({ embeds: [embed] });
  } catch (error) {
    console.error(error);
    await message.channel.send("Setup hit an error. Check the bot console and confirm it has Manage Channels and Manage Roles, with its role above the roles it needs to manage.");
  }
});
console.log("Starting Discord login...");
console.log("Token exists:", Boolean(TOKEN));
client.login(TOKEN)
  .then(() => console.log("Discord login request accepted; waiting for gateway ready event..."))
  .catch((error) => {
    console.error("DISCORD LOGIN FAILED:", error?.message || error);
    process.exit(1);
  });
