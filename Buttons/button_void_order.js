const { MessageFlags, EmbedBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OrderStatus = require("../Database/Models/orderlog.js");
const { replaceAllActionRows } = require("../Utils/componentTraversal");

module.exports = {
  customID: "void_order",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && interaction.customId.startsWith("void_"),
  async execute(interaction) {
    const id = Number(interaction.customId.split("_")[1]);
    if (Number.isNaN(id)) return;
    let member = interaction.member;
    if (!member) member = await interaction.guild.members.fetch(interaction.user.id).catch(() => null);
    if (!member) return interaction.reply({ content: "Cannot find member.", flags: MessageFlags.Ephemeral });
    if (!member.roles.cache.has("1455541712230547486")) {
      return interaction.reply({ content: "You are not allowed to use this button.", flags: MessageFlags.Ephemeral });
    }
    const msg = await interaction.message.fetch();
    const embeds = msg.embeds.map((e, i) => (i === 1 ? EmbedBuilder.from(e) : e));
    await OrderStatus.deleteOne({ order_id: id });
    await msg.edit({ embeds, components: replaceAllActionRows(msg, [new ButtonBuilder().setCustomId(`unvoid_${id}`).setLabel("Unvoid").setStyle(ButtonStyle.Secondary).setEmoji("<:bxmark:1472161319653216288>")]) });
    await interaction.deferUpdate();
  },
};

