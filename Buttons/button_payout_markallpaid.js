const {
  MessageFlags,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const OrderStatus = require("../Database/Models/orderlog.js");
const PackageLog = require("../Database/Models/packagelog.js");
const payoutCommand = require("../Commands/payout.js");
const { getRobloxInfo } = require("../Utils/Roblox");
const noblox = require("noblox.js");

module.exports = {
  customID: "payout_markallpaid",
  match: (interaction) => interaction.isButton() && interaction.customId === "payout_markallpaid",
  async execute(interaction, client) {
    if (!interaction.member.roles.cache.has("1455541712230547486")) {
      return interaction.reply({ content: "You do not have permission to use this button.", flags: MessageFlags.Ephemeral });
    }

    await interaction.deferReply({ ephemeral: false });
    try {
      const eligibleUserIds = payoutCommand.getEligibleUsers?.(interaction.message.id) || [];
      if (!eligibleUserIds.length) {
        return interaction.editReply({ content: "No eligible users found for this payout message. Please rerun `/payouts list`.", ephemeral: true });
      }
      await interaction.editReply({ content: `Processing payouts for ${eligibleUserIds.length} eligible user(s)...` });

      const results = { success: [], failed: [] };
      for (const userId of eligibleUserIds) {
        try {
          const unpaidOrders = await OrderStatus.find({ user_id: userId, paid: "Not Paid" });
          const unpaidPackages = await PackageLog.find({ packerId: userId, paid: "Not Paid" });
          const orderTotal = unpaidOrders.reduce((sum, o) => sum + Number(o.payAmount || 0), 0);
          const packageTotal = unpaidPackages.reduce((sum, p) => sum + Number(p.packerEarning || 0), 0);
          const grandTotal = orderTotal + packageTotal;
          if (grandTotal <= 0) { results.failed.push({ userId, reason: "No amount to pay" }); continue; }
          const robloxId = await getRobloxInfo(userId, interaction, process.env.DOCK_API);
          if (!robloxId) { results.failed.push({ userId, reason: "Roblox account not linked" }); continue; }
          const robloxUsername = await noblox.getUsernameFromId(robloxId);
          const profileLink = `https://www.roblox.com/users/${robloxId}/profile`;

          await OrderStatus.updateMany({ user_id: userId, paid: "Not Paid" }, { $set: { paid: "Paid" } });
          await PackageLog.updateMany({ packerId: userId, paid: "Not Paid" }, { $set: { paid: "Paid" } });

          try {
            const discordUser = await client.users.fetch(userId);
            const receiptEmbed = new EmbedBuilder().setTitle("Payout Receipt Confirmed").setDescription("Your payout has been processed.").setColor(0x00ff00)
              .addFields(
                { name: "Total Paid", value: `R$${grandTotal.toLocaleString()}`, inline: true },
                { name: "Orders Earnings", value: `R$${orderTotal.toLocaleString()}`, inline: true },
                { name: "Packages Earnings", value: `R$${packageTotal.toLocaleString()}`, inline: true },
                { name: "Roblox Account", value: `**[${robloxUsername}](${profileLink})**`, inline: false }
              ).setTimestamp();
            await discordUser.send({ embeds: [receiptEmbed] });
            results.success.push({ userId, robloxUsername, amount: grandTotal, dmSent: true });
          } catch {
            results.success.push({ userId, robloxUsername, amount: grandTotal, dmSent: false });
          }
        } catch (userError) {
          results.failed.push({ userId, reason: userError.message || "Unknown error" });
        }
      }

      const summaryEmbed = new EmbedBuilder().setTitle("Payout Processing Complete").setColor(results.failed.length > 0 ? 0xffa500 : 0x00ff00).setTimestamp();
      if (results.success.length > 0) {
        summaryEmbed.addFields({ name: `Successful Payouts (${results.success.length})`, value: results.success.map((u) => `<@${u.userId}> - ${u.robloxUsername} - R$${u.amount.toLocaleString()} ${u.dmSent ? "Success" : "(DM failed)"}`).join("\n") || "None", inline: false });
      }
      if (results.failed.length > 0) {
        summaryEmbed.addFields({ name: `Failed Payouts (${results.failed.length})`, value: results.failed.map((u) => `<@${u.userId}> - ${u.reason}`).join("\n") || "None", inline: false });
      }

      const msg = await interaction.message.fetch();
      const updatedComponents = msg.components.map((row) => {
        const newRow = new ActionRowBuilder();
        row.components.forEach((component) => {
          if (component.customId === "payout_markallpaid") {
            newRow.addComponents(ButtonBuilder.from(component).setLabel("Paid All").setStyle(ButtonStyle.Success).setDisabled(true));
          } else {
            newRow.addComponents(ButtonBuilder.from(component));
          }
        });
        return newRow;
      });
      await msg.edit({ components: updatedComponents });
      await interaction.editReply({ content: null, embeds: [summaryEmbed] });
    } catch (err) {
      console.error("Error marking all paid:", err);
      await interaction.editReply({ content: "An error occurred while processing payouts. Please check logs.", ephemeral: true });
    }
  },
};

