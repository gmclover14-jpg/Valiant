const { SlashCommandBuilder, PermissionsBitField, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('add')
        .setDescription('Add a user to this ticket/channel')
        .addUserOption(option =>
            option
                .setName('user')
                .setDescription('User to add to the channel')
                .setRequired(true)
        ),

    run: async ({ interaction }) => {

    const member = interaction.member;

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

        const user = interaction.options.getUser('user');
        const channel = interaction.channel;

        try {
            await channel.permissionOverwrites.edit(user.id, {
                ViewChannel: true,
                SendMessages: true,
                ReadMessageHistory: true
            });

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `<@${user.id}> has been given access to this channel.`
        )
        container.addTextDisplayComponents(text)

        return interaction.reply({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        })

        } catch (err) {
            console.error(err);
            return interaction.reply({
                content: "Failed to update channel permissions.",
                ephemeral: true
            });
        }
    }
};

