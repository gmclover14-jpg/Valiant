const { ModalBuilder, MessageFlags } = require("discord.js");
const { fetchDraft } = require("../Utils/Packages/packageDraftStore");

module.exports = {
  customID: "editPackage",
  async execute(interaction) {
    const { draft } = fetchDraft(interaction.user.id) || {};

    const modal = new ModalBuilder()
      .setCustomId("editPackageModal")
      .setTitle("Package Details")
      .addLabelComponents(
        (label) =>
          label.setLabel("Package Name").setTextInputComponent((input) =>
            input
              .setCustomId("packagename")
              .setPlaceholder("Los Angeles Livery Pack")
              .setRequired(false)
              .setStyle(1)
              .setValue(draft?.raw?.name ?? "")
          ),
        (label) =>
          label.setLabel("Roblox Purchase Link").setTextInputComponent((input) =>
            input
              .setCustomId("packagepurchaselink")
              .setPlaceholder("https://www.roblox.com/catalog/1234567890/example")
              .setRequired(false)
              .setStyle(1)
              .setValue(draft?.raw?.purchaselink ?? "")
          ),
        (label) =>
          label.setLabel("Packer").setUserSelectMenuComponent((menu) =>
            menu
              .setCustomId("packagepacker")
              .setPlaceholder("The Packer's User")
              .setRequired(false)
              .setMaxValues(1)
          ),
        (label) =>
          label.setLabel("Price").setTextInputComponent((input) =>
            input
              .setCustomId("packageprice")
              .setPlaceholder("Price of this package")
              .setRequired(false)
              .setStyle(1)
              .setValue(draft?.raw?.price ?? "")
          ),
        (label) =>
          label.setLabel("Included Items").setTextInputComponent((input) =>
            input
              .setCustomId("packageitems")
              .setPlaceholder("Class A Uniform\n2015 Dodge Charger\nEMS Livery")
              .setRequired(false)
              .setStyle(2)
              .setValue(draft?.raw?.items ?? "")
          )
      );

    await interaction.showModal(modal).catch(async () => {
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content: "Failed to open package editor modal.",
          flags: MessageFlags.Ephemeral,
        });
      }
    });
  },
};


