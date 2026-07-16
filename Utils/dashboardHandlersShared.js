const runtime = require("./dashboardRuntime");

async function runButton(interaction, client) {
  if (typeof runtime.handleButton === "function") return runtime.handleButton(interaction, client);
}
async function runMenu(interaction, client) {
  if (typeof runtime.handleMenu === "function") return runtime.handleMenu(interaction, client);
}
async function runModal(interaction, client) {
  if (typeof runtime.handleModal === "function") return runtime.handleModal(interaction, client);
}

module.exports = {
  onApplicationButton: runButton,
  onHelpButton: runButton,
  onSupportCloseButton: runButton,
  onConfirmCloseTicketButton: runButton,
  onCancelCloseTicketButton: runButton,
  onRobloxConfirmYesButton: runButton,
  onRobloxRecheckButton: runButton,
  onApplicationAcceptButton: runButton,
  onApplicationDenyButton: runButton,
  onSupportApplicationAcceptButton: runButton,
  onSupportApplicationDenyButton: runButton,
  onRobloxConfirmYesSupportButton: runButton,
  onRobloxRecheckSupportButton: runButton,
  onYesApplicationButton: runButton,
  onNoApplicationButton: runButton,
  onYesApplicationSupportButton: runButton,
  onNoApplicationSupportButton: runButton,

  onApplicationTypeSelectMenu: runMenu,
  onViewGuidelineMenu: runMenu,
  onAppDesignerFieldsMenu: runMenu,

  onHelpReasonModal: runModal,
  onCloseReasonModal: runModal,
  onAcceptModal: runModal,
  onDenyModal: runModal,
  onSupportAcceptModal: runModal,
  onSupportDenyModal: runModal,
};
