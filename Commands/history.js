const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { ModAction } = require('../Database/Models/moderation');
const { sendModerationLog } = require('../Utils/modlog');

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
    await interaction.reply({ content: "You don't have permission.", ephemeral: true });
    return false;
  }
  if (target.id === interaction.user.id) {
    await interaction.reply({ content: "You can't moderate yourself.", ephemeral: true });
    return false;
  }
  if (target.bot) {
    await interaction.reply({ content: "You can't moderate bots.", ephemeral: true });
    return false;
  }
  return true;
}

module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName('history')
    .setDescription('View moderation history for a user')
    .addUserOption(o => o.setName('user').setDescription('User to view history for').setRequired(true)),
  run: async ({ interaction, client }) => {
    const target = interaction.options.getUser('user');
    if (!(await checkBase(interaction, target))) return;

    const cases = await ModAction.find({ guildId: interaction.guild.id, userId: target.id }).sort({ caseId: -1 }).limit(10);
    if (!cases.length) return interaction.editReply({ content: 'No moderation history found.', ephemeral: true });
    await sendModerationLog(client, {
      title: 'Moderation History Viewed',
      action: 'History View',
      target,
      moderator: interaction.user,
      reason: 'Viewed moderation history.',
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      extraFields: [
        { name: 'Cases Returned', value: String(cases.length), inline: true }
      ]
    });

    const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Moderation History - ${target.tag}`);
    cases.forEach(c => {
      embed.addFields({ name: `Case #${c.caseId} - ${c.action}`, value: `Reason: ${c.reason}`, inline: false });
    });

    interaction.followUp({ embeds: [embed], ephemeral: false });
  }
};

