const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
  name: "tax",
  description: "Calculate tax on a given number",
  execute(message, client, args) {
    if (!args[0]) return message.reply("Please provide a number.");
    const amount = parseFloat(args[0]);
    if (isNaN(amount)) return message.reply("Please provide a valid number.");

    const taxedAmount = Math.round(amount / 0.7);
    const container = new ContainerBuilder();
    const text = new TextDisplayBuilder()
      .setContent(`<:bschedule:1472176312230744085> You have entered a price of **${amount}**, and after tax, the final price is **${taxedAmount}**.`);
    container.addTextDisplayComponents(text);
    message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
  }
};
