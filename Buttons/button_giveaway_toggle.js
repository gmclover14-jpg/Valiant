const {
  MessageFlags,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  TextDisplayBuilder,
  ContainerBuilder,
  SectionBuilder,
  SeparatorBuilder,
} = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown.js");
const GiveawaysModel = require("../Database/Models/giveaway-sch.js");

function findExistingText(components) {
  for (const row of components) {
    const found = row.components?.find((comp) => comp.content && (comp.content.includes("Make sure you meet") || comp.content.includes("http")));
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
}

module.exports = {
  customID: "giveaway_toggle",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && (interaction.customId.startsWith("giveawayJoin_") || interaction.customId.startsWith("giveawayLeave_")),
  async execute(interaction) {
    const [action, storedMessageId] = interaction.customId.split("_");
    if (action !== "giveawayJoin" && action !== "giveawayLeave") return;
    const cd = isOnCooldown({ scope: `giveaway:${action}`, id: interaction.user.id, cooldownMs: 5000 });
    if (cd.active) return interaction.reply({ content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`, flags: MessageFlags.Ephemeral });
    if (!interaction.replied && !interaction.deferred) await interaction.deferReply({ ephemeral: true });
    const giveaway = await GiveawaysModel.findOne({ Message: (storedMessageId && storedMessageId !== "button") ? storedMessageId : interaction.message.id });
    if (!giveaway) return interaction.editReply({ content: "**Giveaway info not found!**" });
    if (giveaway.Ended || Date.now() >= giveaway.endDate) return interaction.editReply({ content: "This giveaway **has ended**!" });
    if (!Array.isArray(giveaway.Entries)) giveaway.Entries = [];
    let mainMessage;
    try { const channel = await interaction.client.channels.fetch(giveaway.Channel); mainMessage = await channel.messages.fetch(giveaway.Message);} catch { return interaction.editReply({ content: "Could not find the original giveaway message." }); }
    if (action === "giveawayJoin") {
      if (giveaway.Entries.includes(interaction.user.id)) {
        const leaveRow = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`giveawayLeave_${giveaway.Message}`).setStyle(ButtonStyle.Secondary).setLabel("Leave Giveaway"));
        return interaction.editReply({ content: "You have **already entered** this giveaway.", components: [leaveRow] });
      }
      giveaway.Entries.push(interaction.user.id); await giveaway.save(); await interaction.editReply({ content: "**Successfully** entered the giveaway!" });
    } else {
      if (!giveaway.Entries.includes(interaction.user.id)) return interaction.editReply({ content: "You **are not** in this giveaway!" });
      giveaway.Entries = giveaway.Entries.filter((id) => id !== interaction.user.id); await giveaway.save(); await interaction.editReply({ content: "**Successfully** left the giveaway!" });
    }
    let requirementsText = "Make sure you meet all the requirements";
    const existingContent = findExistingText(mainMessage.components || []);
    if (existingContent) requirementsText = existingContent;
    const textping = new TextDisplayBuilder().setContent("@everyone");
    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(`# ${giveaway.Prize}`),
      new TextDisplayBuilder().setContent("**To remain eligible for the prize, you must be a member of the server at the time the winner is selected.** Please note that this giveaway is independently hosted and is not sponsored, endorsed, or funded by **Bape.**"),
      new TextDisplayBuilder().setContent(`<:bpresent:1472159744704909393> **Prize:** ${giveaway.Prize}\n<:bbot:1472158865461219378> **Winners:** ${giveaway.Winners}\n<:bschedule:1472176312230744085> **Duration:** <t:${Math.floor(giveaway.endDate / 1000)}:R>\n<:bperson:1472252980634976317> **Participants:** ${giveaway.Entries.length}`)
    );
    container.addSeparatorComponents(new SeparatorBuilder());
    const section = new SectionBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent(requirementsText)).setButtonAccessory(new ButtonBuilder().setCustomId(`giveawayJoin_${giveaway.Message}`).setLabel("Enter Giveaway").setStyle(ButtonStyle.Secondary).setEmoji("<:bconfetti:1472251467422502973>"));
    container.addSectionComponents(section);
    await mainMessage.edit({ flags: MessageFlags.IsComponentsV2, components: [textping, container] }).catch((err) => console.error("Giveaway update failed:", err));
  },
};

