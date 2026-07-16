const runtime = require("../../Utils/marketRuntime");

module.exports = {
  registerMarketHandlers: (...args) => runtime.registerMarketHandlers(...args),
  handleButton: async (...args) => {
    if (typeof runtime.handleButton === "function") return runtime.handleButton(...args);
  },
  handleMenu: async (...args) => {
    if (typeof runtime.handleMenu === "function") return runtime.handleMenu(...args);
  },
  handleModal: async (...args) => {
    if (typeof runtime.handleModal === "function") return runtime.handleModal(...args);
  },
  initializeSPGWSchedules: (...args) => runtime.initializeSPGWSchedules(...args),
  scheduleSPGWPosting: (...args) => runtime.scheduleSPGWPosting(...args),
  postSPGW: (...args) => runtime.postSPGW(...args),
};


