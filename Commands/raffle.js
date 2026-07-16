const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  PermissionFlagsBits,
} = require("discord.js");
require("dotenv").config();

const fetch = require("node-fetch");
const RaffleModel = require("../Database/Models/raffles");

const DOCK_API_KEY = process.env.DOCK_API;
const DOCK_BASE = "https://api.dockapi.io";

const RAFFLE_ASSETS = [
  { id: "106073957632259", entries: 6 },
  { id: "90056916521602", entries: 3 },
  { id: "103702766130895", entries: 1 },
];

const PRIZES = [
  "Sponsored Giveaway + valiant+",
  "Free Packages",
  "Free Courses",
  "200 Robux",
  "Pick Anything!",
];

function buildWeightedPool(entries) {
  const pool = [];
  for (const e of entries) {
    for (let i = 0; i < e.entries; i++) {
      pool.push(e.discordId);
    }
  }
  return pool;
}

module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName("raffle")
    .setDescription("Raffle system")
    .addSubcommand(sub =>
      sub
        .setName("create")
        .setDescription("Create a raffle")
        .addChannelOption(o =>
          o.setName("channel").setDescription("Channel").setRequired(true)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName("draw")
        .setDescription("Draw raffle winners")
        .addStringOption(o =>
          o.setName("messageid").setDescription("Raffle message ID").setRequired(true)
        )
        .addIntegerOption(o =>
          o.setName("winners").setDescription("Winner count").setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),

  run: async ({ interaction, client }) => {

const MANAGER_ROLE = '1455541712230547486';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.editReply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

    const sub = interaction.options.getSubcommand();

    const { getRobloxInfo } = require("../Utils/docksystem");

const info = await getRobloxInfo(interaction.user.id, interaction, client);

if (info.error) {
  return interaction.editReply({
    content: "You must verify your Roblox account before entering the raffle.",
    ephemeral: true,
  });
}

const robloxId = info.robloxId;
const robloxUsername = info.username;

async function userHasAsset(robloxId, assetId) {
  if (!robloxId) return false;

  const res = await fetch(
    `${DOCK_BASE}/roblox/owns-asset?userId=${robloxId}&assetId=${assetId}`,
    {
      headers: {
        Authorization: `Bearer ${DOCK_API_KEY}`,
      },
    }
  ).catch(() => null);

  if (!res) return false;
  const data = await res.json();
  return data?.owns === true;
}

    if (sub === "create") {
      const channel = interaction.options.getChannel("channel");

      const embed = new EmbedBuilder()
        .setTitle("New Raffle!")
        .setDescription(
`Enter the raffle to win prizes.

**Possible Prizes:**
- Sponsored Giveaway + .bape+
- A Free Order
- Free Packages
- Free Courses
- 1000 Robux
- Pick Anything You Want
- And More!

  **Raffles Entries:**
${RAFFLE_ASSETS.map(
  a => `- [${a.entries} Raffle Entry](https://www.roblox.com/catalog/${a.id})`
).join("\n")}`
        )
        .setFooter({ text: `Entries Stack From Purchases` })
        .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&')
        .setColor("#f6ffa2");

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId("raffle_join")
          .setLabel("Enter Raffle")
          .setEmoji('<:bconfetti:1472251467422502973>')
          .setStyle(ButtonStyle.Primary)
      );

      const msg = await channel.send({ embeds: [embed], components: [row] });

      await RaffleModel.create({
        Guild: interaction.guild.id,
        Channel: channel.id,
        Message: msg.id,
        Entries: [],
      });

      return interaction.editReply({ content: "Raffle created.", ephemeral: true });
    }

    if (sub === "draw") {
      const messageId = interaction.options.getString("messageid");
      const winnersCount = interaction.options.getInteger("winners");

      const raffle = await RaffleModel.findOne({ Message: messageId });
      if (!raffle || raffle.Ended)
        return interaction.editReply({ content: "Invalid raffle.", ephemeral: true });

      const pool = buildWeightedPool(raffle.Entries);
      if (!pool.length)
        return interaction.editReply({ content: "No entries.", ephemeral: true });

      const results = [];

      for (let i = 0; i < winnersCount && pool.length; i++) {
        const winner = pool[Math.floor(Math.random() * pool.length)];
        const prize = PRIZES[Math.floor(Math.random() * PRIZES.length)];

        results.push(`<:bconfetti:1472251467422502973> <@${winner}> won **${prize}**`);

        for (let j = pool.length - 1; j >= 0; j--) {
          if (pool[j] === winner) pool.splice(j, 1);
        }
      }

      raffle.Ended = true;
      await raffle.save();

      const channel = await interaction.client.channels.fetch(raffle.Channel);
      const msg = await channel.messages.fetch(raffle.Message);
      await msg.edit({ components: [] });
      await msg.reply(results.join("\n"));

      return interaction.reply({ content: "Winners drawn.", ephemeral: true });
    }
  },
};
