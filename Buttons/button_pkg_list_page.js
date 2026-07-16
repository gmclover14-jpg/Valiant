const { sendPackageList } = require("../Commands/package.js");

module.exports = {
  customID: "pkg_list_page",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && interaction.customId.startsWith("pkg_list_page_"),
  async execute(interaction) {
    const page = parseInt(interaction.customId.split("_")[3], 10);
    if (Number.isNaN(page)) return;
    await sendPackageList(interaction, page);
  },
};

