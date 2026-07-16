const { MessageFlags } = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown.js");
const RaffleModel = require("../Database/Models/raffles.js");
const { getRobloxInfo } = require("../Utils/docksystem.js");

async function userHasAsset(robloxId, assetId) {
  try {
    const res = await fetch(`https://inventory.roblox.com/v1/users/${robloxId}/items/0/${assetId}/is-owned`);
    if (res.status === 403 || res.status === 404) return false;
    if (!res.ok) return false;
    const data = await res.json();
    return data === true;
  } catch {
    return false;
  }
}

module.exports = {
  customID: "raffle_join",
  match: (interaction) => interaction.isButton() && interaction.customId === "raffle_join",
  async execute(interaction, client) {
    const cd = isOnCooldown({ scope: "raffle_join", id: interaction.user.id, cooldownMs: 5000 });
    if (cd.active) {
      return interaction.reply({ content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`, flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ ephemeral: true });
    const raffle = await RaffleModel.findOne({ Message: interaction.message.id });
    if (!raffle || raffle.Ended) return interaction.editReply({ content: "Raffle ended.", ephemeral: true });

    const info = await getRobloxInfo(interaction.user.id, interaction, client);
    if (info.error) {
      return interaction.editReply({ content: "You must verify your Roblox account with Docksys before entering the raffle.", ephemeral: true });
    }

    const robloxId = info.robloxId;
    let totalEntries = 0;
    const assets = [
      { id: "106073957632259", entries: 6 },
      { id: "90056916521602", entries: 3 },
      { id: "103702766130895", entries: 1 },
    ];

    for (const asset of assets) {
      const owns = await userHasAsset(robloxId, asset.id);
      if (owns) totalEntries += asset.entries;
    }

    if (!totalEntries) return interaction.editReply({ content: "You do not own any raffle entries.", ephemeral: true });

    const existing = raffle.Entries.find((e) => e.discordId === interaction.user.id);
    if (!existing) {
      raffle.Entries.push({ discordId: interaction.user.id, robloxId, entries: totalEntries });
    } else if (totalEntries > existing.entries) {
      existing.entries = totalEntries;
    } else {
      return interaction.editReply({ content: "No new raffle entries detected.", ephemeral: true });
    }

    await raffle.save();
    return interaction.editReply({ content: `Raffle entries updated! You now have **${totalEntries}** entries.`, ephemeral: true });
  },
};

