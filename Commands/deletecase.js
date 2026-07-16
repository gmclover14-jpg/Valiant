const { SlashCommandBuilder } = require('discord.js');
const { ModAction } = require('../Database/Models/moderation');
const { sendModerationLog, DEFAULT_REASON } = require('../Utils/modlog');

module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName('deletecase')
    .setDescription('Delete a moderation case')
    .addIntegerOption(o => o.setName('caseid').setDescription('Case ID to delete').setRequired(true)),
  run: async ({ interaction, client }) => {
    const caseId = interaction.options.getInteger('caseid');

    const modCase = await ModAction.findOne({ guildId: interaction.guild.id, caseId });
    if (!modCase) return interaction.editReply({ content: 'Case not found.', ephemeral: true });

    await ModAction.deleteOne({ guildId: interaction.guild.id, caseId });
    await sendModerationLog(client, {
      title: 'Moderation Case Deleted',
      action: 'Case Deletion',
      target: modCase.userId,
      moderator: interaction.user,
      caseId: modCase.caseId,
      reason: modCase.reason || DEFAULT_REASON,
      duration: modCase.duration || null,
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      extraFields: [
        { name: 'Stored Action', value: String(modCase.action || 'unknown').toLowerCase(), inline: true },
        { name: 'Stored Duration', value: modCase.duration || 'N/A', inline: true }
      ]
    });

    interaction.followUp({ content: `Case #${caseId} deleted.`, ephemeral: false });
  }
};

