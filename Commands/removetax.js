const { SlashCommandBuilder, ContainerBuilder, SeparatorBuilder, MediaGalleryBuilder, MessageFlags, TextDisplayBuilder, Message } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('remove-tax')
        .setDescription('Remove 30% from an amount.')
        .addNumberOption(option =>
            option
                .setName('amount')
                .setDescription('The amount to remove 30% from.')
                .setRequired(true)
        ),

    run: async ({ interaction }) => {
        const amount = interaction.options.getNumber('amount');

        const finalAmount = Math.round(amount * 0.7);

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `<:bschedule:1472176312230744085> You entered a price of **${amount}**. After removing **30%**, the final amount is **${finalAmount}**.`
        )
        container.addTextDisplayComponents(text)

        await interaction.reply({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        })
    },
};

