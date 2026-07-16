const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown");

module.exports = {
  customID: "order_close",
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: "service:order_close",
      id: interaction.user.id,
      cooldownMs: 5000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
      return;
    }

    const modal = new ModalBuilder()
      .setCustomId("close_reason_modal1")
      .setTitle("Close Ticket Submission");
    const reasonInput = new TextInputBuilder()
      .setCustomId("close_reason1")
      .setLabel("Reason To Close")
      .setPlaceholder("Resolved // user has received their product")
      .setStyle(TextInputStyle.Paragraph)
      .setRequired(true);
    modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
    await interaction.showModal(modal);
  },
};



