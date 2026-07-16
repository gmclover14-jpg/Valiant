const fs = require("node:fs");
const { Events } = require("discord.js");
const ReadFolder = require("./ReadFolder");
const Logs = require("./Logs");

const { CHECK_EVENT_NAMES } = require("../config.js");

const IGNORED_EVENTS = [];

module.exports = function (client, folderPath) {
  if (!fs.existsSync(`${__dirname}/../${folderPath}`)) {
    Logs.warn("Events folder not found, skipping...");
    return;
  }

  const filePaths = ReadFolder(`${__dirname}/../${folderPath}`);

  for (let i = 0; i < filePaths.length; i++) {
    const path = filePaths[i];
    if (!path.endsWith(".js")) continue;

    const data = require(path);

    // Backward compatibility for legacy exports:
    // 1) Bootstrap style: module.exports = (client) => { client.on(...); }
    // 2) Raw messageCreate style: module.exports = async (message, client) => {}
    if (typeof data === "function") {
      try {
        const fnArity = data.length;
        if (path.includes("\\messageCreate\\") || path.includes("/messageCreate/")) {
          if (fnArity >= 2) {
            client.on("messageCreate", (message) => data(message, client));
            Logs.info(`Loaded legacy messageCreate handler ${path}`);
          } else {
            data(client);
            Logs.info(`Loaded legacy event bootstrap ${path}`);
          }
        } else {
          data(client);
          Logs.info(`Loaded legacy event bootstrap ${path}`);
        }
      } catch (error) {
        Logs.error(`Failed to run legacy event bootstrap ${path}`);
        Logs.error(error);
      }
      continue;
    }

    try {
      // Legacy helper module from Bape migration, initialized in index.js.
      if (
        path.endsWith("messageCreate\\market.js") ||
        path.endsWith("messageCreate/market.js")
      ) {
        continue;
      }

      if (!data.name) throw `Event is missing a name!`;
      if (typeof data.name !== "string") throw `Event name must be a string!`;

      const eventRegex_v13 = /^[A-Z_]+$/;
      if (eventRegex_v13.test(data.name)) {
        data.name = String(data.name)
          .toLowerCase()
          .replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
      }

      if (data.name === "ready") data.name = Events.ClientReady;

      if (Events[data.name]) data.name = Events[data.name];

      if (
        CHECK_EVENT_NAMES &&
        !IGNORED_EVENTS.includes(data.name) &&
        !Object.values(Events).includes(data.name)
      ) {
        Logs.warn(
          `Possibly invalid event name "${data.name}" - Unless it is a custom event this will never be called!`
        );
      }

      if (typeof data.execute !== "function")
        throw `Event is missing an execute function!`;

      const callback = data.execute.bind(null, client);
      if (data.once) client.once(data.name, callback);
      else client.on(data.name, callback);
    } catch (error) {
      Logs.error(`Failed to load event ${path}`);
      Logs.error(error);
    }
  }
};
