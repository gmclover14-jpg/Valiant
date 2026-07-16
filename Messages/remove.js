const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

const STAFF_ROLE_ID = [
  '1455542224627699835',
  '1455541712230547486',
  '1455542043081441322',
  '1455542046289825926'
];

module.exports = {
  name: "remove",
  description: "Remove a user from the channel",
  execute: async (message, client, args) => {
    const member = message.member;
    if (!member.roles.cache.some(role => STAFF_ROLE_ID.includes(role.id))) 
      return message.reply("You don't have permission to use this.");

    const userId = args[0]?.replace(/[<@!>]/g, '');
    if (!userId) return message.reply("Please provide a user ID or mention.");

    try {
      await message.channel.permissionOverwrites.edit(userId, {
        ViewChannel: false,
        SendMessages: false,
        ReadMessageHistory: false
      });

      const container = new ContainerBuilder();
      const text = new TextDisplayBuilder().setContent(`<@${userId}> has been denied access to this channel.`);
      container.addTextDisplayComponents(text);
      message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
    } catch {
      message.reply("Failed to remove user. Ensure the ID is valid.");
    }
  }
};
