const {
  ContainerBuilder,
  MediaGalleryBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const { getServiceData, bannerUrl, footerImageUrl } = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "status",
  match: (interaction) =>
    interaction.isButton() && interaction.customId === "status_button",
  async execute(interaction) {
    await interaction.deferReply({ ephemeral: true });
    const data = await getServiceData();

    const statusContainer = new ContainerBuilder();
    statusContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }])
    );
    statusContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        "## Order Status\n\nBelow is the current availability of all Valiant services. Each service is updated in real time to reflect our teams workload and availability, ensuring transparency and efficient order handling. Please review the status indicators carefully before placing an order, as services marked as delayed or closed may have limited availability or extended turnaround times."
      )
    );
    statusContainer.addSeparatorComponents(new SeparatorBuilder());
    statusContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<:ClothingService2:1480741257511698563> **Clothing:** ${data.Clothing}\n` +
          `<:LiveryService:1517411749567922276> **Liveries:** ${data.Liveries}\n` +
          `<:Palette:1517411854367064074> **Graphics:** ${data.Graphics}\n`   +
          `<:PhotographyService2:1517411933962240020> **Photography:** ${data.Photography}\n` +
          `<:CodingService1:1480741284292329586> **Discord Services:** ${data.Discord}\n`
      )
    );
    statusContainer.addSeparatorComponents(new SeparatorBuilder());
    statusContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
    );

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [statusContainer],
      ephemeral: true,
    });
  },
};

