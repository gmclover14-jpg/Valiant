const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Warning } = require('../Database/Models/moderation');
const { createCaseAndLog, DEFAULT_REASON } = require('../Utils/modlog');

const EMBED_COLOR = 0xf6ffa2;
const ALLOWED_ROLE_IDS = [
  '1455541712230547486',
  '1455535788413550814',
  '1455536774859329762',
  '1455542046289825926'
];

async function hasModPermission(interaction) {
  const member = await interaction.guild.members.fetch(interaction.user.id);
  return member.roles.cache.some(r => ALLOWED_ROLE_IDS.includes(r.id));
}

async function checkBase(interaction, target) {
  if (!(await hasModPermission(interaction))) {
    await interaction.editReply({ content: "You don't have permission.", ephemeral: true });
    return false;
  }
  if (target.id === interaction.user.id) {
    await interaction.editReply({ content: "You can't moderate yourself.", ephemeral: true });
    return false;
  }
  if (target.bot) {
    await interaction.editReply({ content: "You can't moderate bots.", ephemeral: true });
    return false;
  }
  return true;
}
module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName('clearwarnings')
    .setDescription('Clear all warnings for a user')
    .addUserOption(o => o.setName('user').setDescription('User to clear warnings for').setRequired(true)),
  run: async ({ interaction, client }) => {
    const target = interaction.options.getUser('user');
    if (!(await checkBase(interaction, target))) return;

    const result = await Warning.deleteMany({ guildId: interaction.guild.id, userId: target.id });

    const caseId = await createCaseAndLog(client, {
      guildId: interaction.guild.id,
      action: 'Clear Warnings',
      target,
      moderator: interaction.user,
      reason: DEFAULT_REASON,
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      title: 'Warnings Cleared',
      extraFields: [
        { name: 'Warnings Removed', value: String(result.deletedCount), inline: true }
      ]
    });

    interaction.followUp({
      embeds: [new EmbedBuilder().setColor(EMBED_COLOR)
        .setTitle(`Cleared Warnings - Case #${caseId}`)
        .addFields(
          { name: 'Username', value: target.tag, inline: true },
          { name: 'Moderator', value: interaction.user.tag, inline: true },
          { name: 'Warnings Removed', value: String(result.deletedCount), inline: true }
        )
        .setTimestamp()
      ],
      ephemeral: true
    });
  }
};

