const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
  name: "removetax",
  description: "Remove 30% tax from a number",
  execute(message, client, args) {
    if (!args[0]) return message.reply("Please provide a number.");
    const amount = parseFloat(args[0]);
    if (isNaN(amount)) return message.reply("Please provide a valid number.");

    const finalAmount = Math.round(amount * 0.7);
    const container = new ContainerBuilder();
    const text = new TextDisplayBuilder()
      .setContent(`<:bschedule:1472176312230744085> You entered a price of **${amount}**. After removing **30%**, the final amount is **${finalAmount}**.`);
    container.addTextDisplayComponents(text);
    message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
  }
};
