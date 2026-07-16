const {
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder
} = require("discord.js");
require("dotenv").config();

// ðŸ”¹ CONFIG
const WELCOME_CHANNEL_ID = "1475597504643858523";
const AUTO_ROLE_ID = "1517415297106313236";

// ðŸ”¹ READY
// ðŸ”¹ MEMBER JOIN
module.exports = (client) => {
client.once("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on("guildMemberAdd", async (member) => {

  const guild = member.guild;
  const channel = guild.channels.cache.get(WELCOME_CHANNEL_ID);
  const role = guild.roles.cache.get(AUTO_ROLE_ID);
  // Auto role
  if (role) {
    try {
      await member.roles.add(role);
    } catch (err) {
      console.error("Failed to assign role:", err);
    }
  }

  if (!channel) {
    console.error("Welcome channel not found");
    return;
  }

  const memberCount = guild.memberCount;

  const mcButton = new ButtonBuilder()
    .setCustomId("member_count")
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('<:Community:1515765068023857172>')
    .setLabel(memberCount.toString())
    .setDisabled(true);

  const getStartedButton = new ButtonBuilder()
    .setStyle(ButtonStyle.Link)
    .setLabel("Dashboard")
    .setURL("https://discord.com/channels/1475592701897609419/1475597504643858523");

  const row = new ActionRowBuilder().addComponents(
    mcButton,
    getStartedButton
  );

  await channel.send({
    content: `Welcome to **${guild.name}**, ${member}! We now have **${memberCount}** members.`,
    components: [row],
  });
});
};

