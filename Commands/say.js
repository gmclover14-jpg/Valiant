 const { SlashCommandBuilder } = require("discord.js");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("say")
    .setDescription("Says a message.")
    .addStringOption((option) =>
      option
        .setName("message")
        .setDescription("The message to say")
        .setRequired(true)
    ),
  run: async ({ interaction }) => {

const MANAGER_ROLE = '1476293854712954882';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.reply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

    const rawMessage = interaction.options.getString("message");
    const message = rawMessage.replace(/\\n/g, "\n");
    const channel = interaction.channel;

    await channel.send({ content: message, allowedMentions: { parse: [] } });
    await interaction.reply({ content: "Message sent.", ephemeral: true });
  },
};

