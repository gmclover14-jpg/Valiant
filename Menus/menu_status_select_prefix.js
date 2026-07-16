const { isOnCooldown } = require("../Utils/interactionCooldown");
const { getServiceData, open, delayed, closed } = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "status_select_prefix",
  match: (interaction) =>
    (interaction.isStringSelectMenu?.() || interaction.isAnySelectMenu?.()) &&
    typeof interaction.customId === "string" &&
    interaction.customId.startsWith("status_select_"),

  async execute(interaction) {
    const cd = isOnCooldown({
      scope: `editservice:${interaction.customId}`,
      id: interaction.user.id,
      cooldownMs: 3000,
    });

    if (cd.active) {
      return interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
    }

    // Required before editReply()
    await interaction.deferReply({ ephemeral: true });

    try {
      const serviceDoc = await getServiceData();
      const selectedService = interaction.customId.replace("status_select_", "");
      const newStatus = interaction.values[0];

      const setService =
        newStatus === "Open"
          ? open
          : newStatus === "Delayed"
          ? delayed
          : closed;

      serviceDoc[selectedService] = setService;

      await serviceDoc.save();

      await interaction.editReply({
        content: `**${selectedService}** updated to **${newStatus}**.`,
      });
    } catch (err) {
      console.error(err);

      await interaction.editReply({
        content: "Failed to update service status.",
      });
    }
  },
};