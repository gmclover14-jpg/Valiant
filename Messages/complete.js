const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

const STAFF_ROLE_ID = [
  '1455542224627699835',
  '1455541712230547486',
  '1455542043081441322',
  '1455542046289825926'
];
const CLIENT_ROLE_ID = '1455543606550069354';

module.exports = {
  name: "completed",
  description: "Mark an order as completed",
  execute: async (message, client, args) => {
    const member = message.member;
    if (!member.roles.cache.some(role => STAFF_ROLE_ID.includes(role.id))) 
      return message.reply("You don't have permission to use this.");

    const userId = args[0]?.replace(/[<@!>]/g, '');
    if (!userId) return message.reply("Please provide a user ID or mention.");

    try {
      const target = await message.guild.members.fetch(userId);
      await message.channel.setName(`ðŸ”µãƒ»completed`);
      await target.roles.add(CLIENT_ROLE_ID);

      const container = new ContainerBuilder();
      const text = new TextDisplayBuilder()
        .setContent(`Order marked as completed by **@${message.author.tag}**, <@${userId}> you have been given the client role, please leave a review using /review.`);
      container.addTextDisplayComponents(text);
      message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
    } catch {
      message.reply("Could not find that member or update their roles.");
    }
  }
};
