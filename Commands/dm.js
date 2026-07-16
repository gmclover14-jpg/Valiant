const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const { safeReply } = require('../Utils/safeInteraction');

const allowedRoles = [
    '1455542224627699835',
    '1455542046289825926',
    '1455542043081441322',
    '1455541712230547486',
    '1455535788413550814'
]

module.exports = {
    data: new SlashCommandBuilder()
        .setName('dm')
        .setDescription('Send a DM to a user, only applicable to staff')
        .addUserOption(opt => opt.setName('user').setDescription('User').setRequired(true))
        .addStringOption(opt => opt.setName('message').setDescription('Message').setRequired(true)),

    run: async ({ interaction, client }) => {
        if (!interaction.member.roles.cache.some(role => allowedRoles.includes(role.id))) {
            return safeReply(interaction, { content: 'You do not have permission to use this command.', ephemeral: true });
        }


        const user = interaction.options.getUser('user');
        const message = interaction.options.getString('message');

        await safeReply(interaction, { content: 'Sending DM..', ephemeral: true });

        try {
            await user.send(message);
            await safeReply(interaction, { content: `DM sent to **@${user.tag}**.`, ephemeral: true });
        } catch (err) {
            if (err.code === 50007) {
                return safeReply(interaction, { content: `Failed to send the DM to **@${user.tag}**. They either have their DMs turned off or blocked the bot.`, ephemeral: true });
            }
            console.error(err);
            return safeReply(interaction, { content: `Failed to send the to **@${user.tag}*. An error has occured, please contact a **server administrator**.`, ephemeral: true });
        }

    }
};
