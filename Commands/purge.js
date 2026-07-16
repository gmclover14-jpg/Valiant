const { SlashCommandBuilder, PermissionFlagsBits, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('purge')
        .setDescription('Delete a number of messages from this channel.')
        .addIntegerOption(option =>
            option
                .setName('amount')
                .setDescription('Number of messages to delete (1â€“100)')
                .setRequired(true)
        )
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),

    run: async ({ interaction }) => {

const MANAGER_ROLE = '1455541712230547486';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.reply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

        const amount = interaction.options.getInteger('amount');

        if (amount < 1 || amount > 100) {
            return interaction.reply({ content: 'You can only delete between 1 and 100 messages.', ephemeral: true });
        }

        await interaction.channel.bulkDelete(amount, true);

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `Successfully deleted **${amount}** message(s) from this channel.`
        )
        container.addTextDisplayComponents(text)

        return interaction.reply({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
            ephemeral: true
        })
    },
};

