const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const noblox = require('noblox.js');
require('dotenv').config();

module.exports = {
    data: new SlashCommandBuilder()
        .setName('funds')
        .setDescription('Check Roblox group funds and pending revenue.'),

    run: async ({ interaction }) => {
        const groupId = process.env.GROUP_ID;

        await interaction.reply({ content: 'Fetching group funds...', ephemeral: true });

        try {
            await noblox.setCookie(process.env.COOKIE);

            const groupFunds = await noblox.getGroupFunds(groupId);

            let pending = 0;
            try {
                const revenueSummary = await noblox.getGroupRevenueSummary(groupId, 'Month');
                pending = revenueSummary.pendingRobux ?? revenueSummary.pending ?? 0;
            } catch (e) {}

            const total = groupFunds + pending;

            const embed = new EmbedBuilder()
                .setTitle(`Group funds`)
                .setColor('#f6ffa2')
                .addFields(
                    { name: 'Group Revenue', value: `R$${groupFunds}`, inline: false },
                    { name: 'Pending Revenue', value: `R$${pending}`, inline: false },
                    { name: 'Total Income', value: `R$${total}`, inline: false }
                )
                .setTimestamp();

            await interaction.editReply({ content: null, embeds: [embed] });
        } catch (err) {
            if (err.message.includes('Insufficient permissions')) {
                await interaction.editReply({ content: 'Failed: The account used does not have permission to view group funds.', ephemeral: true });
            } else if (err.message.includes('Cookie')) {
                await interaction.editReply({ content: 'Failed: Invalid Roblox cookie. Make sure process.env.ROBLOX_COOKIE is set correctly.', ephemeral: true });
            } else {
                await interaction.editReply({ content: 'Failed to fetch group funds. Check the console for more info.', ephemeral: true });
            }
        }
    },
};

