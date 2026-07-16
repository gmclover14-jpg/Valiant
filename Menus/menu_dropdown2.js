const { ActionRowBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");

module.exports = {
  customID: "dropdown2",
  async execute(interaction) {
    const serviceType = interaction.values[0];

    const tosButton = new ButtonBuilder()
      .setLabel("Terms of Service")
      .setStyle(ButtonStyle.Link)
      .setURL(
        "https://docs.google.com/document/d/1DDmzdtGwt8b7hTUsDhOFq764CvsnGecstuk5u_084NU/edit?usp=sharing"
      );

    const agreeButton = new ButtonBuilder()
      .setCustomId(`agree_tos_${serviceType}`)
      .setLabel("I Agree")
      .setStyle(ButtonStyle.Success);

    const row = new ActionRowBuilder().addComponents(agreeButton, tosButton);
    await interaction.reply({
      content:
        "Before ordering with valiant, our customers must agree with the Terms of Service. **Do you agree?**",
      components: [row],
      ephemeral: true,
    });
  },
};


