const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { ModAction } = require('../Database/Models/moderation');
const { sendModerationLog, DEFAULT_REASON } = require('../Utils/modlog');

const EMBED_COLOR = 0xf6ffa2;

module.exports = {

  defer: true,
  
  data: new SlashCommandBuilder()
    .setName('case')
    .setDescription('View a specific moderation case')
    .addIntegerOption(o => o.setName('caseid').setDescription('Case ID to view').setRequired(true)),
  run: async ({ interaction, client }) => {
    const caseId = interaction.options.getInteger('caseid');
    const modCase = await ModAction.findOne({ guildId: interaction.guild.id, caseId });
    if (!modCase) return interaction.editReply({ content: 'Case not found.', ephemeral: true });

    const moderator = await client.users.fetch(modCase.moderatorId).catch(() => null);
    const target = await client.users.fetch(modCase.userId).catch(() => null);
    await sendModerationLog(client, {
      title: 'Moderation Case Viewed',
      action: 'Case View',
      target: target || modCase.userId,
      moderator: interaction.user,
      caseId: modCase.caseId,
      reason: modCase.reason || DEFAULT_REASON,
      duration: modCase.duration || null,
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      extraFields: [
        { name: 'Stored Action', value: String(modCase.action || 'unknown').toLowerCase(), inline: true }
      ]
    });

    interaction.followUp({
      embeds: [new EmbedBuilder()
        .setColor(EMBED_COLOR)
        .setTitle(`Case #${caseId} - ${modCase.action}`)
        .addFields(
          { name: 'User', value: target ? target.tag : modCase.userId, inline: true },
          { name: 'Moderator', value: moderator ? moderator.tag : modCase.moderatorId, inline: true },
          { name: 'Reason', value: modCase.reason || DEFAULT_REASON },
          ...(modCase.duration ? [{ name: 'Duration', value: modCase.duration }] : [])
        )
        .setTimestamp()
      ],
      ephemeral: true
    });
  }
};

