const runtime = require("../../Utils/dashboardRuntime");

function register(client) {
  return runtime(client);
}

register.handleButton = async (...args) => {
  if (typeof runtime.handleButton === "function") return runtime.handleButton(...args);
};
register.handleMenu = async (...args) => {
  if (typeof runtime.handleMenu === "function") return runtime.handleMenu(...args);
};
register.handleModal = async (...args) => {
  if (typeof runtime.handleModal === "function") return runtime.handleModal(...args);
};

module.exports = register;


