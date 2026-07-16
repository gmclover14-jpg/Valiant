const { Client, GatewayIntentBits, Partials, Collection, ActivityType } = require("discord.js");
const config = require("./config");

const Logs = require("./Utils/Logs");
const ComponentLoader = require("./Utils/ComponentLoader");
const EventLoader = require("./Utils/EventLoader");
const RegisterCommands = require("./Utils/RegisterCommands");
const setupDatabase = require("./Database/connect");
const initProcessHandlers = require("./Utils/ProcessHandler");
const CheckIntents = require("./Utils/CheckIntents");
const {
  registerMarketHandlers,
  initializeSPGWSchedules,
} = require("./Events/messageCreate/market");

const noblox = require("noblox.js");
const GiveawaysModel = require("./Database/Models/giveaway-sch.js");
const purchaseLogging = require("./Events/messageCreate/purchaselogs.js");


function startGiveawayWatcher(client) {
  setInterval(async () => {
    try {
      const giveaways = await GiveawaysModel.find({ Ended: false });

      for (const giveaway of giveaways) {
        try {
          if (Date.now() >= giveaway.endDate) {
            if (!Array.isArray(giveaway.Entries)) {
              client.logs.error(
                `Giveaway ${giveaway.Message} has invalid Entries array`
              );
              giveaway.Ended = true;
              await giveaway.save();
              continue;
            }

            const winnersArray = selectWinners(
              [...giveaway.Entries],
              giveaway.Winners
            );

            const winners = winnersArray
              .map((id) => `<@${id}>`)
              .join(", ");

            const channel = await client.channels
              .fetch(giveaway.Channel)
              .catch(async (err) => {
                client.logs.error(
                  `Failed to fetch channel for giveaway ${giveaway.Message}: ${err}`
                );
                await GiveawaysModel.deleteOne({
                  Guild: giveaway.Guild,
                  Message: giveaway.Message,
                });
                return null;
              });

            if (!channel) continue;

            const message = await channel.messages
              .fetch(giveaway.Message)
              .catch(async (err) => {
                client.logs.error(
                  `Failed to fetch message for giveaway ${giveaway.Message}: ${err}`
                );
                await GiveawaysModel.deleteOne({
                  Guild: giveaway.Guild,
                  Message: giveaway.Message,
                });
                return null;
              });

            if (!message) continue;
            let requirementsText = "Make sure you meet all the requirements";
            
            const findExistingText = (components) => {
              for (const row of components) {
                const found = row.components?.find(comp => 
                  comp.content && (comp.content.includes("Make sure you meet") || comp.content.includes("http"))
                );
                if (found) return found.content;
                if (row.components) {
                  for (const subComp of row.components) {
                    if (subComp.components) {
                      const nestedFound = findExistingText([subComp]);
                      if (nestedFound) return nestedFound;
                    }
                  }
                }
              }
              return null;
            };

            const existingContent = findExistingText(message.components || []);
            if (existingContent) requirementsText = existingContent;

            const container = new ContainerBuilder()

            const textping = new TextDisplayBuilder()
                  .setContent(
                    `@everyone`
                  )
            
                  const topText = new TextDisplayBuilder()
                  .setContent(
                    `# ${giveaway.Prize}`
                  )
                  container.addTextDisplayComponents(topText)
            
                  const elg = new TextDisplayBuilder()
                  .setContent(
                    `**To remain eligible for the prize, you must be a member of the server at the time the winner is selected.** Please note that this giveaway is independently hosted and is not sponsored, endorsed, or funded by **Bape.**`
                  )
                  container.addTextDisplayComponents(elg)
                  const mesg = new TextDisplayBuilder()
                  .setContent(
                    `<:bpresent:1472159744704909393> **Prize:** ${giveaway.Prize}\n<:bbot:1472158865461219378> **Winners:** ${winners || 'None'}\n<:bschedule:1472176312230744085> **Duration:** <t:${Math.floor(giveaway.endDate / 1000)}:R>\n<:bperson:1472252980634976317> **Participants:** ${giveaway.Entries.length}`
                  )

                  container.addTextDisplayComponents(mesg)
            
                  container.addSeparatorComponents(new SeparatorBuilder())
            
              const butComp = new ButtonBuilder()
                .setCustomId(`giveawayJoin_${giveaway.Message}`)
                .setLabel('Enter Giveaway')
                .setDisabled(true)
                .setStyle(ButtonStyle.Secondary)
                .setEmoji("<:bconfetti:1472251467422502973>")
                
            const open = new TextDisplayBuilder()
            .setContent(requirementsText)
            
            const section = new SectionBuilder()
            .addTextDisplayComponents(open)
            .setButtonAccessory(butComp)
            
            container.addSectionComponents(section)

      await message.edit({ 
            flags: MessageFlags.IsComponentsV2,
            components: [textping, container] 
          });

            const reply =
              winnersArray.length > 0
                ? `**Congratulations** to ${winners} for winning the **${giveaway.Prize}**!`
                : "No **valid entries**, so a winner could not be determined.";

            let winnerSent = false;

            try {
              await message.reply(reply);
              winnerSent = true;
            } catch {
              try {
                await new Promise((r) => setTimeout(r, 1000));
                await message.reply(reply);
                winnerSent = true;
              } catch (err) {
                client.logs.error(
                  `Failed to send winner message for giveaway ${giveaway.Message}: ${err}`
                );
              }
            }

            if (winnerSent) {
              giveaway.Ended = true;
              await giveaway.save();
            }
          }
        } catch (err) {
          client.logs.error(
            `Error processing giveaway ${giveaway.Message}: ${err}`
          );
        }
      }
    } catch (err) {
      client.logs.error(`Error in giveaway watcher: ${err}`);
    }
  }, 10000);
  setInterval(async () => {
    const endedGiveaways = await GiveawaysModel.find({ Ended: true });

    for (const giveaway of endedGiveaways) {
      if (Date.now() >= giveaway.endDate + 604800000) {
        await GiveawaysModel.deleteOne({
          Guild: giveaway.Guild,
          Message: giveaway.Message,
          Channel: giveaway.Channel,
          Ended: true,
        });
      }
    }
  }, 15 * 60 * 1000);
}


let nobloxReady = false;
async function ensureNobloxAuth() {
  if (nobloxReady || !config.COOKIE) return;
  try {
    await noblox.setCookie(config.COOKIE);
    const me = await noblox.getCurrentUser();
    console.log(`Noblox authenticated as ${me?.UserName || me?.Username || 'unknown'}`);
    nobloxReady = true;
  } catch (err) {
    console.error('noblox setCookie failed:', err?.message || err);
  }
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessageReactions,
    GatewayIntentBits.GuildEmojisAndStickers,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Message, Partials.Channel, Partials.Reaction, Partials.GuildMember],
});

client.config = config;
client.logs = Logs;

client.commands = new Collection();
client.context = new Collection();
client.buttons = new Collection();
client.menus = new Collection();
client.modals = new Collection();
client.messages = new Collection();

ComponentLoader("Commands", client.commands);
ComponentLoader("Context", client.context);
ComponentLoader("Buttons", client.buttons);
ComponentLoader("Menus", client.menus);
ComponentLoader("Modals", client.modals);
ComponentLoader("Messages", client.messages);

EventLoader(client, "Events");
registerMarketHandlers(client);
CheckIntents(client);

setupDatabase(client).catch((err) => Logs.error(`[DB] setup failed: ${err?.stack || err}`));
initProcessHandlers(client);

client.once("ready", async () => {
  Logs.success(`Logged in as ${client.user.tag}`);
  try {
    await RegisterCommands(client);
  } catch (err) {
    Logs.error(`[REGISTER] ${err?.stack || err}`);
  }
  try {
    await initializeSPGWSchedules();
  } catch (err) {
    Logs.error(`[SPGW INIT] ${err?.stack || err}`);
  }
  
  await ensureNobloxAuth();
  
  try {
    await purchaseLogging.execute(client);
    Logs.success('Purchase logging module started successfully.');
  } catch (err) {
    Logs.error(`[PURCHASE LOGGING] ${err?.stack || err}`);
  }

  client.user.setPresence({
    activities: [{ name: '💫 Powering Valiant.', type: ActivityType.Watching }],
  });

  startGiveawayWatcher(client);
});

if (!config.TOKEN) {
  Logs.error("Missing TOKEN in .env/config");
  process.exit(1);
}

client.login(config.TOKEN).catch((err) => {
  Logs.error(`[LOGIN] ${err?.stack || err}`);
  process.exit(1);
});
