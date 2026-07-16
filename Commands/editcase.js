const { SlashCommandBuilder } = require('discord.js');
const { ModAction } = require('../Database/Models/moderation');
const { sendModerationLog, DEFAULT_REASON } = require('../Utils/modlog');

module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName('editcase')
    .setDescription('Edit the reason of a moderation case')
    .addIntegerOption(o => o.setName('caseid').setDescription('Case ID to edit').setRequired(true))
    .addStringOption(o => o.setName('reason').setDescription('New reason for this case').setRequired(true)),
  run: async ({ interaction, client }) => {
    const caseId = interaction.options.getInteger('caseid');
    const reason = interaction.options.getString('reason');

    const modCase = await ModAction.findOne({ guildId: interaction.guild.id, caseId });
    if (!modCase) return interaction.editReply({ content: 'Case not found.', ephemeral: true });
    const oldReason = modCase.reason || DEFAULT_REASON;
    modCase.reason = reason;
    await modCase.save();

    await sendModerationLog(client, {
      title: 'Moderation Case Edited',
      action: 'Case Edit',
      target: modCase.userId,
      moderator: interaction.user,
      caseId: modCase.caseId,
      reason,
      duration: modCase.duration || null,
      guildName: interaction.guild.name,
      channelId: interaction.channelId,
      extraFields: [
        { name: 'Previous Reason', value: oldReason, inline: false }
      ]
    });

    interaction.followUp({ content: `Case #${caseId} reason updated.`, ephemeral: false });
  }
};

