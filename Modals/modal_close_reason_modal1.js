const {
  ContainerBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
  SeparatorBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const { footerImageUrl } = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "close_reason_modal1",
  async execute(interaction) {
    const reason = interaction.fields.getTextInputValue("close_reason1");
    const closeContainer = new ContainerBuilder();
    closeContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## Has your issue been resolved?\nThis ticket will be closed if the "Confirm" button has been pressed. A transcript will then be uploaded.\n\n**Reason Provided:**\n${reason}`
      )
    );
    closeContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
    );
    closeContainer.addSeparatorComponents(new SeparatorBuilder());
    closeContainer.addActionRowComponents((row) =>
      row.addComponents(
        new ButtonBuilder()
          .setCustomId("confirm_close_ticket1")
          .setLabel("Confirm")
          .setStyle(ButtonStyle.Primary),
        new ButtonBuilder()
          .setCustomId("cancel_close_ticket1")
          .setLabel("Cancel")
          .setStyle(ButtonStyle.Secondary)
      )
    );

    await interaction.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [closeContainer],
    });
  },
};



