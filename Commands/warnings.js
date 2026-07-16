const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { Warning } = require('../Database/Models/moderation');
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
    .setName('warnings')
    .setDescription('View warnings for a user')
    .addUserOption(o => o.setName('user').setDescription('User to view warnings for').setRequired(true)),
  run: async ({ interaction, client }) => {
    const target = interaction.options.getUser('user');
    if (!(await checkBase(interaction, target))) return;
    const warns = await Warning.find({ guildId: interaction.guild.id, userId: target.id }).sort({ timestamp: -1 });
    if (!warns.length) return interaction.editReply({ content: 'No warnings found.', ephemeral: true });

    await sendModerationLog(client, {
      title: 'Warnings Viewed',
      action: 'Warnings View',
      target,
      moderator: interaction.user,
      reason: 'Viewed warnings list.',
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      extraFields: [
        { name: 'Warnings Found', value: String(warns.length), inline: true }
      ]
    });

    const embed = new EmbedBuilder().setColor(EMBED_COLOR).setTitle(`Warnings for ${target.tag}`);
    warns.forEach((w, i) => {
      embed.addFields({ name: `#${i + 1}`, value: `${w.reason}`, inline: false });
    });
    interaction.followUp({ embeds: [embed], ephemeral: false });
  }
};

