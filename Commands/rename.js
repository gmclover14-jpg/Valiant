const { SlashCommandBuilder, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('rename')
        .setDescription('Rename the current channel')
        .addStringOption(option =>
            option
                .setName('new_name')
                .setDescription('New channel name')
                .setRequired(true)
        ),

    run: async ({ interaction }) => {
        
    const STAFF_ROLE_ID = [
    '1455542224627699835',
    '1455541712230547486',
    '1455542043081441322',
    '1455542046289825926'
    ]

    const isStaff = member.roles.cache.some(role => STAFF_ROLE_ID.includes(role.id));

    if (!isStaff) {
        return interaction.reply({
            content: "You don't have permission to use this command.",
            ephemeral: true
        });
    }

        const newName = interaction.options.getString('new_name');
        const channel = interaction.channel;

        try {
            await channel.setName(newName);

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `Renamed channel to \`${newName}\`.`
        )
        container.addTextDisplayComponents(text)

        return interaction.reply({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        })

        } catch (err) {
            console.error('Rename failed:', err);

            return interaction.reply({
                content: 'Failed to rename the channel. I may be missing permissions.',
                ephemeral: true
            });
        }
    }
};

