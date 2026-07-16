const { onApplicationTypeSelectMenu } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "menu_application_type_select",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "application_type_select",
  async execute(interaction, client) {
    await onApplicationTypeSelectMenu(interaction, client);
  },
};
