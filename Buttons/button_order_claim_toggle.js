const {
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const Order = require("../Database/Models/Order");
const { isOnCooldown } = require("../Utils/interactionCooldown");
const { bannerUrl, footerImageUrl, isStaff } = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "order_claim_toggle",
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: "service:order_claim_toggle",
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

    const channel = interaction.channel;
    const user = interaction.user;
    await interaction.deferUpdate({ ephemeral: true });

    if (!isStaff(interaction.member)) {
      await interaction.followUp({
        content: "You do not have permission to click this button.",
        ephemeral: true,
      });
      return;
    }

    const orderData = await Order.findOne({ channelId: channel.id });
    if (!orderData) {
      await interaction.followUp({ content: "Order data not found in database.", ephemeral: true });
      return;
    }

    let newLabel;
    let colour;
    if (!orderData.claimedBy) {
      orderData.claimedBy = user.id;
      await orderData.save();
      newLabel = "Unclaim";
      colour = ButtonStyle.Danger;
      await channel.setName(`ðŸŸ¢á²¼Â·á²¼${user.username.toLowerCase().replace(/[^a-z0-9]/g, "-")}`);
      const container = new ContainerBuilder();
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `This order has been claimed by <@${user.id}>, please read the **customer's** screening form carefully.`
        )
      );
      await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });
      await interaction.followUp({ content: "You have claimed this order.", ephemeral: true });
    } else {
      if (orderData.claimedBy !== user.id) {
        await interaction.followUp({
          content: `This order is currently claimed by <@${orderData.claimedBy}>, you cannot unclaim it.`,
          ephemeral: true,
        });
        return;
      }
      orderData.claimedBy = null;
      await orderData.save();
      newLabel = "Claim";
      colour = ButtonStyle.Success;
      await channel.setName("ðŸ”´á²¼Â·á²¼unclaimed");
      const container = new ContainerBuilder();
      const ping = new TextDisplayBuilder().setContent("<@&1455542224627699835>");
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `This order has been unclaimed by <@${user.id}>, this order is now free to be claimed.`
        )
      );
      await channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [ping, container],
      });
      await interaction.followUp({ content: "You have unclaimed this order.", ephemeral: true });
    }

    const claimContainer = new ContainerBuilder();
    claimContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }])
    );
    claimContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "## Order Welcome\n\nWe're excited to start working on your design! Please complete the order form and wait for a designer to claim your request. Thank you for choosing valiant â€” we appreciate your trust and are thrilled to have you with us.\n\n**No refunds** will be issued once you have paid and your order has been confirmed."
      )
    );
    claimContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
    );
    claimContainer.addSeparatorComponents(new SeparatorBuilder());
    claimContainer.addActionRowComponents((row) =>
      row.addComponents(
        new ButtonBuilder()
          .setCustomId("order_claim_toggle")
          .setLabel(newLabel)
          .setStyle(colour),
        new ButtonBuilder()
          .setCustomId("order_close")
          .setLabel("Close")
          .setStyle(ButtonStyle.Secondary)
      )
    );

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [claimContainer],
    });
  },
};



