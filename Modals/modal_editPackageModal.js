const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");
const {
  fetchDraft,
  saveDraft,
} = require("../Utils/Packages/packageDraftStore");
const {
  sanitizePackageDraft,
  buildPreviewEmbed,
} = require("../Utils/Packages/packageUtils");

module.exports = {
  customID: "editPackageModal",
  async execute(interaction) {
    const { draft: previousDraft } = fetchDraft(interaction.user.id) || {};

    const readText = (customId, fallbackKey) => {
      try {
        return interaction.fields.getTextInputValue(customId) ?? "";
      } catch {
        if (previousDraft?.raw && fallbackKey in previousDraft.raw) {
          return previousDraft.raw[fallbackKey] ?? "";
        }
        if (previousDraft && fallbackKey in previousDraft) {
          return previousDraft[fallbackKey] ?? "";
        }
        return "";
      }
    };

    const readUserSelect = (customId, fallbackKey) => {
      try {
        const selected = interaction.fields.getSelectedUsers(customId);
        if (selected && selected.size > 0) return selected.first().id;
      } catch {}
      if (previousDraft?.raw && fallbackKey in previousDraft.raw) {
        return previousDraft.raw[fallbackKey] ?? "";
      }
      if (previousDraft && fallbackKey in previousDraft) {
        return previousDraft[fallbackKey] ?? "";
      }
      return "";
    };

    const draft = sanitizePackageDraft({
      name: readText("packagename", "name"),
      purchaselink: readText("packagepurchaselink", "purchaselink"),
      packer: readUserSelect("packagepacker", "packer"),
      price: readText("packageprice", "price"),
      items: readText("packageitems", "items"),
    });

    saveDraft(interaction.user.id, draft);

    const previewContainer = buildPreviewEmbed(draft);

    const editButton = new ButtonBuilder()
      .setCustomId("editPackage")
      .setLabel("Edit Details")
      .setStyle(ButtonStyle.Secondary);

    const submitButton = new ButtonBuilder()
      .setCustomId("submitPackage")
      .setLabel("Submit")
      .setStyle(ButtonStyle.Success)
      .setDisabled(draft.issues.length > 0);

    const buttons = new ActionRowBuilder().addComponents(
      editButton,
      submitButton
    );

    try {
      await interaction.update({
        flags: MessageFlags.IsComponentsV2,
        components: [previewContainer, buttons],
      });
    } catch (error) {
      console.error("Error editing package preview:", error);
      if (!interaction.replied && !interaction.deferred) {
        await interaction.reply({
          content:
            "There was an error updating the package preview. Try again in a moment.",
          flags: MessageFlags.Ephemeral,
        });
      }
    }
  },
};


