const runtime = require("./marketRuntime");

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
  onClaimPurchaseMarketButton: runButton,
  onLiveQueueMarketButton: runButton,
  onQueuePageButton: runButton,
  onAcceptSpgwButton: runButton,
  onDenySpgwButton: runButton,
  onEditAdButton: runButton,
  onAcceptedEditButton: runButton,
  onConfirmEditButton: runButton,
  onDelayAdButton: runButton,
  onCustomDonationModalButton: runButton,
  onSpgwFinaliseButton: runButton,

  onShopMenu: runMenu,
  onMarketClaimTypeMenu: runMenu,
  onSpgwPingSelectMenu: runMenu,

  onCustomDonationSubmitModal: runModal,
  onDenyModalPrefix: runModal,
  onEditModalPrefix: runModal,
  onConfirmEditModalPrefix: runModal,
  onDelayModalPrefix: runModal,
  onSpgwModalPrefix: runModal,
  onSponsorGrantPrefix: runModal,
};
