const { ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

const STAFF_ROLE_ID = [
  '1455542224627699835',
  '1455541712230547486',
  '1455542043081441322',
  '1455542046289825926'
];

module.exports = {
  name: "rename",
  description: "Rename the current channel",
  execute: async (message, client, args) => {
    const member = message.member;
    if (!member.roles.cache.some(role => STAFF_ROLE_ID.includes(role.id))) 
      return message.reply("You don't have permission to use this.");

    const newName = args.join('-');
    if (!newName) return message.reply("Please provide a new name.");

    try {
      await message.channel.setName(newName);
      const container = new ContainerBuilder();
      const text = new TextDisplayBuilder().setContent(`Renamed channel to \`${newName}\`.`);
      container.addTextDisplayComponents(text);
      message.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
    } catch {
      message.reply("Failed to rename channel. Check my permissions.");
    }
  }
};
