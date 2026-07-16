const { MessageFlags, TextDisplayBuilder } = require("discord.js");
const {
  fetchDraft,
  deleteDraft,
} = require("../Utils/Packages/packageDraftStore");
const {
  sanitizePackageDraft,
  buildPublicPackageEmbed,
} = require("../Utils/Packages/packageUtils");
const Package = require("../Database/Models/Staff/package.js");

function formatItemsForDisplay(items) {
  if (!items || !items.trim()) return "None";
  return items
    .split(/\r?\n/)
    .map((line) => `- ${line.trim()}`)
    .join("\n");
}

module.exports = {
  customID: "submitPackage",
  async execute(interaction) {
    const { draft: cachedDraft, expired } = fetchDraft(interaction.user.id);

    if (!cachedDraft) {
      await interaction.reply({
        content: expired
          ? "Your package draft expired after 10 minutes of inactivity."
          : "No package draft was found. Tap **Edit** to start again.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const draft = sanitizePackageDraft(cachedDraft.raw ?? cachedDraft);
    draft.items = cachedDraft.raw?.items ?? cachedDraft.items ?? "";
    const formattedItems = formatItemsForDisplay(draft.items);

    try {
      const created = await Package.create({
        name: draft.name,
        purchaselink: draft.purchaselink,
        assetId: draft.assetId,
        packerId: draft.packerId,
        price: draft.price,
        items: formattedItems,
      });

      deleteDraft(interaction.user.id);

      const savedContainer = buildPublicPackageEmbed({
        ...created.toObject(),
        items: formattedItems,
      });

      const successText = new TextDisplayBuilder().setContent(
        `**${created.name} Saved**\nThe package is ready to send. Run \`/package send\` to publish it.`
      );
      savedContainer.components.unshift(successText);

      await interaction.reply({
        flags: MessageFlags.IsComponentsV2,
        components: [savedContainer],
        ephemeral: true,
      });
    } catch (err) {
      console.error("Error submitting package:", err);
      await interaction.reply({
        content: "Saving the package failed unexpectedly.",
        flags: MessageFlags.Ephemeral,
      });
    }
  },
};


