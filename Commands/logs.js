const { SlashCommandBuilder, EmbedBuilder, userMention, ActionRowBuilder } = require('discord.js');
const Infraction = require('../Database/Models/infraction');
const Promotion = require('../Database/Models/promotion');

module.exports = {

    defer: true,

    data: new SlashCommandBuilder()
        .setName('logs')
        .setDescription('View logs of a user (Promotions or Infractions).')
        .addUserOption(option => 
            option.setName('user')
                  .setDescription('The user to view logs for.')
                  .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('type')
                  .setDescription('Type of log to view')
                  .setRequired(true)
                  .addChoices(
                      { name: 'Promotions', value: 'promotions' },
                      { name: 'Infractions', value: 'infractions' }
                  )
        ),  

    run: async ({ interaction }) => {
            const allowedRoles = [
   '1455542043081441322',
   '1455541712230547486',
   '1455542046289825926',
   '1455535788413550814',
   '1455536774859329762'
   ]

        if (!interaction.member.roles.cache.some(role => allowedRoles.includes(role.id))) {
            return interaction.editReply({
                content: "You don't have permission to use this command.",
                ephemeral: true
            });
        }

        const user = interaction.options.getUser('user');
        const type = interaction.options.getString('type');

        let logs;
        if (type === 'infractions') {
            logs = await Infraction.find({ userId: user.id }).sort({ date: 1 });
        } else if (type === 'promotions') {
            logs = await Promotion.find({ userId: user.id }).sort({ date: 1 });
        } else {
            return interaction.editReply({ content: "Invalid log type.", ephemeral: true });
        }

        if (!logs.length) {
            return interaction.editReply({ content: `No ${type} found for ${user.username}.`, ephemeral: true });
        }

        const embedBatches = [];
        let currentBatch = [];

        for (let i = 0; i < logs.length; i++) {
            const log = logs[i];

            let embed;
            if (type === 'infractions') {
                embed = new EmbedBuilder()
                    .setTitle(`Infraction Log #${i + 1}`)
                    .addFields(
                        { name: 'User', value: `${userMention(log.userId)}`, inline: true },
                        { name: 'Issuer', value: `<@${log.issuedBy}>`, inline: true },
                        { name: 'Reason', value: log.reason },
                        { name: 'Punishment', value: log.punishment }
                    )
                    .setColor('#f6ffa2');
            } else {
                embed = new EmbedBuilder()
                    .setTitle(`Promotion Log #${i + 1}`)
                    .addFields(
                        { name: 'User', value: `${userMention(log.userId)}`, inline: true },
                        { name: 'Issuer', value: `<@${log.issuedBy}>`, inline: true },
                        { name: 'Reason', value: log.reason },
                        { name: 'New Rank', value: `<@&${log.newRankId}>` }
                    )
                    .setColor('#f6ffa2');
            }

            currentBatch.push(embed);

            if (currentBatch.length === 10 || i === logs.length - 1) {
                embedBatches.push(currentBatch);
                currentBatch = [];
            }
        }

        for (let batch of embedBatches) {
            await interaction.editReply({ embeds: batch, ephemeral: true });
        }

        if (embedBatches.length === 0) {
            await interaction.editReply({ content: `No ${type} found for ${user.username}.`, ephemeral: true });
        } else if (embedBatches.length === 1) {
            await interaction.editReply({ content: `Showing ${logs.length} ${type} for ${user.username}.`, ephemeral: true });
        }
    }
};

