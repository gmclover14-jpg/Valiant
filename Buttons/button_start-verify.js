const {
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { getRobloxInfo } = require("../Utils/docksystem");
const { isOnCooldown } = require("../Utils/interactionCooldown");

module.exports = {
  customID: "start-verify",
  async execute(interaction, client) {
    const cd = isOnCooldown({
      scope: "verify:start-verify",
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

    await interaction.deferReply({ ephemeral: true });
    const data = await getRobloxInfo(interaction.user.id, interaction, client);
    if (!data || data.error) {
      await interaction.editReply({
        content:
          "I could not verify your Roblox account. Make sure your Discord is linked in Docksys.",
        ephemeral: true,
      });
      return;
    }

    const { robloxId, username } = data;
    const profileLink = `https://www.roblox.com/users/${robloxId}/profile`;

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent("## Roblox Verification")
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `You already have **[${username}](${profileLink})** linked.\n\nClick **Continue** to use this account or **Change Account** to switch.`
        )
      )
      .addSeparatorComponents(
        new SeparatorBuilder()
          .setDivider(true)
          .setSpacing(SeparatorSpacingSize.Small)
      )
      .addActionRowComponents(
        new ActionRowBuilder().addComponents(
          new ButtonBuilder()
            .setLabel("Change Account")
            .setEmoji("<:refresh:1456476619580375041>")
            .setStyle(ButtonStyle.Link)
            .setURL("https://docksys.xyz/account"),
          new ButtonBuilder()
            .setCustomId("continue-verify")
            .setLabel("Continue")
            .setEmoji("<:rightarrow:1456476621157433355>")
            .setStyle(ButtonStyle.Success)
        )
      );

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      ephemeral: true,
      components: [container],
    });
  },
};



