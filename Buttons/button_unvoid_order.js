const { MessageFlags, EmbedBuilder, ButtonBuilder, ButtonStyle } = require("discord.js");
const OrderStatus = require("../Database/Models/orderlog.js");
const OrderCounter = require("../Database/Models/orderCounter.js");
const { replaceAllActionRows } = require("../Utils/componentTraversal");

module.exports = {
  customID: "unvoid_order",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && interaction.customId.startsWith("unvoid_"),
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
    const latest = await OrderStatus.findOne().sort({ order_id: -1 }).lean();
    const highestExisting = latest ? latest.order_id : 0;
    let restoredId = id;
    if (highestExisting > id) {
      let counterDoc = await OrderCounter.findById("orderId");
      if (!counterDoc) counterDoc = await OrderCounter.create({ _id: "orderId", value: 1 });
      restoredId = counterDoc.value;
      counterDoc.value += 1;
      await counterDoc.save();
    }
    await OrderStatus.create({ order_id: restoredId, paid: "Not Paid" });
    await msg.edit({ embeds, components: replaceAllActionRows(msg, [new ButtonBuilder().setCustomId(`void_${restoredId}`).setLabel("Void").setStyle(ButtonStyle.Danger).setEmoji("<:bxmark:1472161319653216288>")]) });
    await interaction.deferUpdate();
  },
};

