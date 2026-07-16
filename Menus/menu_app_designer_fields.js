const { onAppDesignerFieldsMenu } = require("../Utils/dashboardHandlersShared");

module.exports = {
  customID: "menu_app_designer_fields",
  match: (interaction) => (interaction?.isStringSelectMenu?.() || interaction?.isAnySelectMenu?.()) && interaction.customId === "app_designer_fields",
  async execute(interaction, client) {
    await onAppDesignerFieldsMenu(interaction, client);
  },
};
