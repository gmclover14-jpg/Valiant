const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('group')
        .setDescription('Sends roblox group link.'),

    run: async ({ interaction }) => {
        const button = new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setURL('https://www.roblox.com/communities/13097888/Evolt-Offical-Group#!/about')
            .setLabel('Group Link')
            .setEmoji('<:bape:1459589427226611814>');

        const row = new ActionRowBuilder().addComponents(button);

        await interaction.reply({ components: [row], content: 'The roblox group link has been attached below.' });
    }
};

