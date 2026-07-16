module.exports = {
  customID: "cancel_close_ticket1",
  async execute(interaction) {
    await interaction.message.delete().catch(() => null);
    await interaction.reply({ content: "Ticket closure cancelled.", ephemeral: true });
  },
};


