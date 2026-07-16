const { SlashCommandBuilder, ContainerBuilder, TextDisplayBuilder, MessageFlags } = require('discord.js');

const ALLOWED_ROLE_ID = '1455542224627699835';
const COMPLETE_ROLE_ID = '1455543606550069354';

module.exports = {

    defer: true,

    data: new SlashCommandBuilder()
        .setName('complete')
        .setDescription('Mark a ticket as completed.')
        .addUserOption(option =>
            option
                .setName('user')
                .setDescription('User to give client role.')
                .setRequired(true)
        ),

    run: async ({ interaction }) => {
        if (!interaction.member.roles.cache.has(ALLOWED_ROLE_ID)) {
            return interaction.editReply({ content: 'You do not have permission to use this command.', ephemeral: true });
        }

        const user = interaction.options.getUser('user');
        const member = await interaction.guild.members.fetch(user.id);

        await interaction.channel.setName(`🔵・completed`);

        await member.roles.add(COMPLETE_ROLE_ID);

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `Order marked as completed by **@${interaction.user.tag}**, ${user} you have been given the client role, please leave a review via using /review.`
        )
        container.addTextDisplayComponents(text)

        await interaction.followUp({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
            ephemeral: false
        })
    },
};

