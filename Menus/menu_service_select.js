const {
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
} = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown");
const { getServiceData } = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "service",
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: "editservice:service",
      id: interaction.user.id,
      cooldownMs: 3000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
      return;
    }

    const serviceDoc = await getServiceData();
    const selectedService = interaction.values[0];
    const currentStatus = serviceDoc[selectedService] || "Unknown";

    const statusEmbed = new EmbedBuilder()
      .setTitle("Service Status Panel")
      .setColor(0xf6ffa2)
      .setImage(
        "https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&"
      )
      .setDescription(
        `Select a status for **${selectedService}**.\n- Current Status: ${currentStatus}`
      );

    const statusMenu = new StringSelectMenuBuilder()
      .setCustomId(`status_select_${selectedService}`)
      .setPlaceholder("Select a Status")
      .addOptions(
        { label: "Open", value: "Open" },
        { label: "Delayed", value: "Delayed" },
        { label: "Closed", value: "Closed" }
      );

    const row = new ActionRowBuilder().addComponents(statusMenu);
    await interaction.reply({ embeds: [statusEmbed], components: [row], ephemeral: true });
  },
};



