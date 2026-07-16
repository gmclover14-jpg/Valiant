const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

const STAFF_ROLE_ID = [
  '1455542224627699835',
  '1455541712230547486',
  '1455542043081441322',
  '1455542046289825926'
];

module.exports = {
  name: "add",
  description: "Add a user to the channel",
  execute: async (message, client, args) => {
    const member = message.member;
    if (!member.roles.cache.some(role => STAFF_ROLE_ID.includes(role.id))) 
      return message.reply("You don't have permission to use this.");

    const userId = args[0]?.replace(/[<@!>]/g, '');
    if (!userId) return message.reply("Please provide a user ID or mention.");

    try {
      const target = await message.guild.members.fetch(userId).catch(() => null);
      if (!target) return message.reply("Could not find that user in this server.");

      await message.channel.permissionOverwrites.edit(target.id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
      });

      const container = new ContainerBuilder();
      const text = new TextDisplayBuilder().setContent(`<@${target.id}> has been given access to this channel.`);
      container.addTextDisplayComponents(text);
      message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
    } catch {
      message.reply("An error occurred while adding the user. Ensure the ID is valid.");
    }
  }
};
