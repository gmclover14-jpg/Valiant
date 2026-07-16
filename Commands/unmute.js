const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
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

async function notifyUser(user, guild, action, reason) {
  try {
    const embed = new EmbedBuilder()
      .setColor(EMBED_COLOR)
      .setTitle(`You were ${action} in ${guild.name}`)
      .addFields({ name: 'Reason', value: reason })
      .setTimestamp();
    await user.send({ embeds: [embed] });
  } catch {}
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
    .setName('unmute')
    .setDescription('Unmute a user')
    .addUserOption(o => o.setName('user').setDescription('User to unmute').setRequired(true)),
  run: async ({ interaction, client }) => {
    const target = interaction.options.getUser('user');
    if (!(await checkBase(interaction, target))) return;

    const member = await interaction.guild.members.fetch(target.id).catch(() => null);
    if (!member) return interaction.editReply({ content: 'User not found.', ephemeral: true });

    await member.timeout(null, DEFAULT_REASON);
    await notifyUser(target, interaction.guild, 'unmuted', DEFAULT_REASON);

    const caseId = await createCaseAndLog(client, {
      guildId: interaction.guild.id,
      action: 'Unmuted',
      target,
      moderator: interaction.user,
      reason: DEFAULT_REASON,
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      title: 'Moderation Action Logged'
    });

    interaction.followUp({
      embeds: [new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle(`User Unmuted - Case #${caseId}`)
        .addFields(
          { name: 'Username', value: target.tag, inline: true },
          { name: 'Moderator', value: interaction.user.tag, inline: true },
          { name: 'Action', value: 'unmute', inline: true },
          { name: 'Reason', value: DEFAULT_REASON, inline: false }
        )
        .setTimestamp()
      ],
      ephemeral: false
    });
  }
};

