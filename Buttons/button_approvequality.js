const {
  MessageFlags,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
} = require("discord.js");
const { traverseAndReplace } = require("../Utils/componentTraversal");

module.exports = {
  customID: "approvequality",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && interaction.customId.startsWith("approvequality-"),
  async execute(interaction) {
    const [, targetId] = interaction.customId.split("-");
    if (!interaction.member.roles.cache.has("1455542415502086237")) {
      await interaction.reply({ content: "You do not have permission to use this button.", flags: MessageFlags.Ephemeral });
      return;
    }
    if (targetId !== interaction.user.id) {
      await interaction.deferUpdate();
      return;
    }

    const msg = await interaction.message.fetch();
    const embeds = msg.embeds.map((e) => EmbedBuilder.from(e));
    const qcEmbed = embeds[1];
    qcEmbed.setDescription("This work has been reviewed and approved.");

    const fields = qcEmbed.data.fields.map((f) => (f.name === "QC Status" ? { name: f.name, value: "*Marked Approved*", inline: f.inline } : f));
    qcEmbed.setFields(fields);

    const updatedComponents = msg.components.map((root) =>
      traverseAndReplace(root, (node) => {
        if (node?.data?.type === 1) {
          return new ActionRowBuilder().addComponents([
            ButtonBuilder.from(interaction.component)
              .setLabel("Marked As Approved")
              .setEmoji("<:bcheckmark:1472161388192596110>")
              .setDisabled(true),
          ]);
        }
        return node;
      })
    );

    await msg.edit({ embeds, components: updatedComponents });
    const thread = await interaction.guild.channels.fetch(msg.thread?.id).catch(() => null);
    if (thread) await thread.send(`${interaction.user}, this work has been approved.`);
    await interaction.deferUpdate();
  },
};

