const { SlashCommandBuilder, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('tax')
        .setDescription('Calculate the amount after tax.')
        .addNumberOption(option =>
            option
                .setName('amount')
                .setDescription('The amount you want to calculate tax for.')
                .setRequired(true)
        ),

    run: async ({ interaction }) => {
        const amount = interaction.options.getNumber('amount');

        const taxedAmount = Math.round(amount / 0.7);

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `<:bschedule:1472176312230744085> You have entered a price of **${amount}**, and after tax, the final price is **${taxedAmount}**.`
        )
        container.addTextDisplayComponents(text)

        await interaction.reply({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        })
    },
};

