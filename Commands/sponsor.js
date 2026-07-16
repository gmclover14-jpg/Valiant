const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const SPGW = require('../Database/Models/spgw');

const EMBED_COLOR = 0xf6ffa2;
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png';
const FOOTER_IMAGE_URL = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png';
const LOG_CHANNEL_ID = '1455654757170679808';
const REVIEW_CHANNEL = process.env.REVIEW_CHANNEL_ID;

const PING_TYPE_DISPLAY = {
    noping: 'No Ping',
    here: '@here',
    everyone: '@everyone'
};

const SPGW_ASSETS = {
    noping: 133189853364260,
    here: 126378427849305,
    everyone: 91588804448119
};

async function notifyPositionChange(client, spgwId, oldPosition, newPosition, oldDate, newDate) {
    try {
        const ad = await SPGW.findOne({ spgwId });
        if (!ad) return;

        let serverName = ad.serverInvite;
        try {
            const invite = await client.fetchInvite(ad.serverInvite);
            serverName = invite.guild?.name || serverName;
        } catch {}

        const embed = new EmbedBuilder()
            .setColor(0x006CA5)
            .setTitle('Advertisement Queue Position Updated')
            .setDescription('Due to another advertisement being submitted, your paid advertisement has been moved back in our queue.')
            .addFields(
                { name: 'Previous Position', value: `**${oldPosition}**`, inline: true },
                { name: 'New Position', value: `**${newPosition}**`, inline: true },
                { name: 'Previous Scheduled Date', value: `<t:${oldDate}:f>`, inline: false },
                { name: 'Current Scheduled Date', value: `<t:${newDate}:f>`, inline: false },
                { name: 'Server Information', value: `**Server Name:** [${serverName}](${ad.serverInvite})` }
            )
            .setImage(BANNER_URL)
            .setFooter({ text: 'Your sponsor will be posted later than initially scheduled.' })
            .setTimestamp();

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setEmoji('<:bape:1459589427226611814>')
                .setLabel('Bape Automations')
                .setStyle(ButtonStyle.Secondary)
                .setCustomId('disabled_1')
                .setDisabled(true)
        );

        try {
            const user = await client.users.fetch(ad.discordUserId);
            await user.send({ embeds: [embed], components: [row] });
        } catch (err) {
            console.error(`Could not DM user ${ad.discordUserId}:`, err);
        }
    } catch (err) {
        console.error('Error notifying position change:', err);
    }
}

async function recalculateQueuePositions(client, affectedAds) {
    const queue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
    
    for (const ad of affectedAds) {
        const oldPosition = ad.oldPosition;
        const oldDate = ad.oldDate;
        const newPosition = queue.findIndex(item => item.spgwId === ad.spgwId) + 1;
        const newDate = ad.postAtUnix;

        if (oldPosition !== newPosition || oldDate !== newDate) {
            await notifyPositionChange(client, ad.spgwId, oldPosition, newPosition, oldDate, newDate);
        }
    }
}
async function sendLog(client, {
    title,
    action,
    serverName,
    ownerId,
    moderator,
    extraFields = [],
    color = EMBED_COLOR
}) {
    const logChannel = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
    if (!logChannel) return;

    const timestampText = new Date().toLocaleString('en-US');
    const embed = new EmbedBuilder()
        .setTitle(title || 'Sponsor Action Logged')
        .setColor(color)
        .addFields(
            { name: 'Action', value: action || 'N/A', inline: true },
            { name: 'Moderator', value: moderator?.tag ? `${moderator.tag} (${moderator.id})` : `Unknown (${moderator?.id || 'N/A'})`, inline: true },
            { name: 'Server', value: serverName || 'Unknown Server', inline: true },
            { name: 'Server Owner', value: ownerId ? `<@${ownerId}> (${ownerId})` : 'N/A', inline: true },
            ...extraFields
        )
        .setImage(FOOTER_IMAGE_URL)
        .setFooter({ text: `User ID: ${ownerId || moderator?.id || 'N/A'} | ${timestampText}` })
        .setTimestamp();

    await logChannel.send({ embeds: [embed] }).catch(() => null);
}
async function handleAutocomplete({ interaction }) {
    const focusedOption = interaction.options.getFocused(true);
    
    if (focusedOption.name === 'ad') {
        try {
            let ads;
            const subcommand = interaction.options.getSubcommand();

            if ((subcommand === 'priority' || subcommand === 'revoke') && interaction.options.get('user')) {
                const user = interaction.options.getUser('user');
                ads = await SPGW.find({ 
                    discordUserId: user.id,
                    status: { $nin: ['posted', 'denied', 'ended'] } 
                }).sort('postAtUnix').limit(25);
            } else {
                ads = await SPGW.find({ 
                    status: { $nin: ['posted', 'denied', 'ended'] } 
                }).sort('postAtUnix').limit(25);
            }

            const choices = await Promise.all(ads.map(async (ad) => {
                let serverName = 'Unknown Server';
                try {
                    const invite = await interaction.client.fetchInvite(ad.serverInvite);
                    serverName = invite.guild?.name || serverName;
                } catch {}

                const date = new Date(ad.postAtUnix * 1000);
                const formattedDate = `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
                
                return {
                    name: `${serverName} - ${formattedDate}`,
                    value: ad.spgwId
                };
            }));

            await interaction.respond(
                choices.filter(choice => 
                    choice.name.toLowerCase().includes(focusedOption.value.toLowerCase())
                )
            );
        } catch (err) {
            console.error('Autocomplete error:', err);
            await interaction.respond([]);
        }
    }
}

module.exports = {

    data: new SlashCommandBuilder()
        .setName('sponsor')
        .setDescription('Manage sponsored advertisements')
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
        .addSubcommand(subcommand =>
            subcommand
                .setName('grant')
                .setDescription('Grant a sponsored advertisement to a user')
                .addUserOption(option =>
                    option
                        .setName('user')
                        .setDescription('The user to grant the sponsor to')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('type')
                        .setDescription('Type of ping for the advertisement')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Everyone Ping', value: 'everyone' },
                            { name: 'Here Ping', value: 'here' },
                            { name: 'No Ping', value: 'noping' }
                        )
                )
                .addBooleanOption(option =>
                    option
                        .setName('priority')
                        .setDescription('Grant priority to this advertisement')
                        .setRequired(false)
                )
                .addBooleanOption(option =>
                    option
                        .setName('instant_post')
                        .setDescription('Post this advertisement instantly')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('remove')
                .setDescription('Remove a sponsored advertisement')
                .addStringOption(option =>
                    option
                        .setName('ad')
                        .setDescription('The advertisement to remove')
                        .setRequired(true)
                        .setAutocomplete(true)
                )
                .addStringOption(option =>
                    option
                        .setName('reason')
                        .setDescription('Reason for removal')
                        .setRequired(false)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('delay')
                .setDescription('Delay a sponsored advertisement')
                .addStringOption(option =>
                    option
                        .setName('ad')
                        .setDescription('The advertisement to delay')
                        .setRequired(true)
                        .setAutocomplete(true)
                )
                .addIntegerOption(option =>
                    option
                        .setName('days')
                        .setDescription('Number of days to delay (1-21)')
                        .setRequired(true)
                        .setMinValue(1)
                        .setMaxValue(21)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('priority')
                .setDescription('Grant priority to a user\'s advertisement')
                .addUserOption(option =>
                    option
                        .setName('user')
                        .setDescription('The user whose ad should get priority')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('ad')
                        .setDescription('Specific advertisement to prioritize')
                        .setRequired(false)
                        .setAutocomplete(true)
                )
        )
        .addSubcommand(subcommand =>
            subcommand
                .setName('revoke')
                .setDescription('Revoke priority from a user\'s advertisement')
                .addUserOption(option =>
                    option
                        .setName('user')
                        .setDescription('The user whose priority should be revoked')
                        .setRequired(true)
                )
                .addStringOption(option =>
                    option
                        .setName('ad')
                        .setDescription('Specific advertisement to revoke priority from')
                        .setRequired(false)
                        .setAutocomplete(true)
                )
        ),

    autocomplete: handleAutocomplete,

    run: async ({ interaction, client }) => {
        const subcommand = interaction.options.getSubcommand();

    const ALLOWED_ROLE_IDS = [
    '1455541712230547486',
    '1455535788413550814',
    '1455536774859329762'
    ];

    const member = await interaction.guild.members.fetch(interaction.user.id);

    const hasPermission = member.roles.cache.some(role =>
    ALLOWED_ROLE_IDS.includes(role.id)
    );

    if (!hasPermission) {
    return interaction.editReply({
        content: "You do not have permission to use this command.",
        ephemeral: true
    });
    }

        if (subcommand === 'grant') {
            const user = interaction.options.getUser('user');
            const pingType = interaction.options.getString('type');
            const hasPriority = interaction.options.getBoolean('priority') || false;
            const instantPost = interaction.options.getBoolean('instant_post') || false;

            const modal = new ModalBuilder()
                .setCustomId(`sponsor_grant_${user.id}_${pingType}_${hasPriority}_${instantPost}`)
                .setTitle('Sponsored Advertisement Details')
                .addComponents(
                    new ActionRowBuilder().addComponents(
                        new TextInputBuilder()
                            .setCustomId('invite')
                            .setLabel('Discord Invite')
                            .setPlaceholder('Enter a valid discord invite')
                            .setStyle(TextInputStyle.Short)
                            .setRequired(true)
                    ),
                    new ActionRowBuilder().addComponents(
                        new TextInputBuilder()
                            .setCustomId('prize')
                            .setLabel('Prize')
                            .setPlaceholder('Enter the prize for the giveaway')
                            .setStyle(TextInputStyle.Short)
                            .setRequired(true)
                    ),
                    new ActionRowBuilder().addComponents(
                        new TextInputBuilder()
                            .setCustomId('winners')
                            .setLabel('Number of Winners')
                            .setPlaceholder('Enter number of giveaway winners (e.g. 1, 2, 3)')
                            .setStyle(TextInputStyle.Short)
                            .setRequired(true)
                    )
                );

            await interaction.showModal(modal);
        }

        if (!['grant'].includes(subcommand)) {
    await interaction.deferReply({ ephemeral: true });
}

        else if (subcommand === 'remove') {

            const adId = interaction.options.getString('ad');
            const reason = interaction.options.getString('reason') || 'No reason provided.';

            const ad = await SPGW.findOne({ spgwId: adId });
            if (!ad) {
                return interaction.editReply({ content: 'Advertisement not found.', ephemeral: true });
            }

            let serverName = 'Unknown Server';
            try {
                const invite = await client.fetchInvite(ad.serverInvite);
                serverName = invite.guild?.name || serverName;
            } catch {}

            const affectedAds = await SPGW.find({ 
                postAtUnix: { $gt: ad.postAtUnix },
                status: { $nin: ['posted', 'denied', 'ended'] }
            });

            const queue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const adsWithOldPositions = affectedAds.map(a => ({
                ...a.toObject(),
                oldPosition: queue.findIndex(item => item.spgwId === a.spgwId) + 1,
                oldDate: a.postAtUnix
            }));

            ad.status = 'posted';
            await ad.save();

            const userEmbed = new EmbedBuilder()
                .setColor(0xFA003F)
                .setTitle('Advertisement Removed')
                .setDescription(`Your sponsored advertisement has been removed by a staff member.`)
                .addFields(
                    { name: 'Server Name', value: `[${serverName}](${ad.serverInvite})` },
                    { name: 'Reason', value: reason }
                )
                .setImage(BANNER_URL)
                .setTimestamp();

            try {
                const user = await client.users.fetch(ad.discordUserId);
                await user.send({ embeds: [userEmbed] });
            } catch (err) {
                console.error(`Could not DM user ${ad.discordUserId}:`, err);
            }

            await recalculateQueuePositions(client, adsWithOldPositions);

            await interaction.editReply({ content: `Advertisement removed successfully.\n**Server:** ${serverName}\n**Reason:** ${reason}`, ephemeral: true });

            await sendLog(client, {
                title: 'Sponsor Removed',
                action: 'Remove',
                serverName,
                ownerId: ad.discordUserId,
                moderator: interaction.user,
                extraFields: [{ name: 'Reason', value: reason }],
                color: 0xED4245
            });
        }

        else if (subcommand === 'delay') {

            const adId = interaction.options.getString('ad');
            const days = interaction.options.getInteger('days');

            const ad = await SPGW.findOne({ spgwId: adId });
            if (!ad) {
                return interaction.editReply({ content: 'Advertisement not found.', ephemeral: true });
            }

            let serverName = 'Unknown Server';
            try {
                const invite = await client.fetchInvite(ad.serverInvite);
                serverName = invite.guild?.name || serverName;
            } catch {}

            const oldDate = ad.postAtUnix;
            const oldQueue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const oldPosition = oldQueue.findIndex(item => item.spgwId === ad.spgwId) + 1;

            ad.postAtUnix += days * 86400;
            let collided;
            let collisionCount = 0;
            do {
                collided = await SPGW.findOne({ 
                    postAtUnix: ad.postAtUnix, 
                    spgwId: { $ne: adId },
                    status: { $nin: ['posted', 'denied', 'ended'] }
                });
                if (collided) {
                    ad.postAtUnix += 86400;
                    collisionCount++;
                }
            } while (collided);

            await ad.save();

            const affectedAds = await SPGW.find({ 
                postAtUnix: { $gte: oldDate, $lt: ad.postAtUnix },
                spgwId: { $ne: adId },
                status: { $nin: ['posted', 'denied', 'ended'] }
            });

            const adsWithOldPositions = affectedAds.map(a => {
                const pos = oldQueue.findIndex(item => item.spgwId === a.spgwId) + 1;
                return {
                    ...a.toObject(),
                    oldPosition: pos,
                    oldDate: a.postAtUnix
                };
            });

            await recalculateQueuePositions(client, adsWithOldPositions);

            let replyMsg = `Advertisement delayed successfully by **${days}** day(s).`;
            if (collisionCount > 0) {
                replyMsg += `\nMoved forward **${collisionCount}** additional day(s) to avoid collision.`;
            }
            replyMsg += `\n\n**Server:** ${serverName}\n**New scheduled date:** <t:${ad.postAtUnix}:f>`;

            await interaction.editReply({ content: replyMsg, ephemeral: true });

            await sendLog(client, {
                title: 'Sponsor Delayed',
                action: 'delay',
                serverName,
                ownerId: ad.discordUserId,
                moderator: interaction.user,
                extraFields: [
                    { name: 'Days Delayed', value: `${days}`, inline: true },
                    { name: 'New Date', value: `<t:${ad.postAtUnix}:f>`, inline: true }
                ],
                color: 0xFEE75C
            });
        }

        else if (subcommand === 'priority') {

            const user = interaction.options.getUser('user');
            const adId = interaction.options.getString('ad');

            let ad;
            if (adId) {
                ad = await SPGW.findOne({ spgwId: adId });
            } else {
                ad = await SPGW.findOne({ 
                    discordUserId: user.id,
                    status: { $nin: ['posted', 'denied', 'ended'] }
                }).sort('postAtUnix');
            }

            if (!ad) {
                return interaction.editReply({ content: 'No advertisement found for this user.', ephemeral: true });
            }

            if (ad.hasPriority) {
                return interaction.editReply({ content: 'This advertisement already has priority.', ephemeral: true });
            }

            let serverName = 'Unknown Server';
            try {
                const invite = await client.fetchInvite(ad.serverInvite);
                serverName = invite.guild?.name || serverName;
            } catch {}

            const day = 86400;
            const oldDate = ad.postAtUnix;
            const oldQueue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const oldPosition = oldQueue.findIndex(item => item.spgwId === ad.spgwId) + 1;

            const lastPriority = await SPGW.findOne({ 
                hasPriority: true, 
                status: { $nin: ['posted', 'denied', 'ended'] } 
            }).sort('-postAtUnix');

            let newPostAtUnix;
            if (lastPriority) {
                newPostAtUnix = lastPriority.postAtUnix + day;
            } else {
                const firstAny = await SPGW.findOne({ 
                    status: { $nin: ['posted', 'denied', 'ended'] } 
                }).sort('postAtUnix');
                newPostAtUnix = firstAny ? firstAny.postAtUnix : Math.floor(Date.now() / 1000) + day;
            }

            const adsToShift = await SPGW.find({
                postAtUnix: { $gte: newPostAtUnix },
                hasPriority: false,
                spgwId: { $ne: ad.spgwId },
                status: { $nin: ['posted', 'denied', 'ended'] }
            });

            const adsWithOldPositions = adsToShift.map(a => {
                const pos = oldQueue.findIndex(item => item.spgwId === a.spgwId) + 1;
                return {
                    ...a.toObject(),
                    oldPosition: pos,
                    oldDate: a.postAtUnix
                };
            });

            await SPGW.updateMany(
                { 
                    postAtUnix: { $gte: newPostAtUnix },
                    hasPriority: false,
                    spgwId: { $ne: ad.spgwId },
                    status: { $nin: ['posted', 'denied', 'ended'] }
                },
                { $inc: { postAtUnix: day } }
            );

            ad.postAtUnix = newPostAtUnix;
            ad.hasPriority = true;
            await ad.save();

            let collided;
            do {
                collided = await SPGW.findOne({ 
                    postAtUnix: ad.postAtUnix,
                    spgwId: { $ne: ad.spgwId },
                    status: { $nin: ['posted', 'denied', 'ended'] }
                });
                if (collided) {
                    ad.postAtUnix += day;
                    await ad.save();
                }
            } while (collided);

            await recalculateQueuePositions(client, adsWithOldPositions);

            const newQueue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const newPosition = newQueue.findIndex(item => item.spgwId === ad.spgwId) + 1;

            await interaction.editReply({ 
                content: `Priority granted successfully!\n**Server:** ${serverName}\n**Server Owner:** <@${ad.discordUserId}>\n**New Position:** ${newPosition}\n**New Date:** <t:${ad.postAtUnix}:f>` 
              , ephemeral: true
            });

            await sendLog(client, {
                title: 'Sponsor Priority Granted',
                action: 'Priority Grant',
                serverName,
                ownerId: ad.discordUserId,
                moderator: interaction.user,
                extraFields: [{ name: 'New Position', value: `${newPosition}`, inline: true }],
                color: 0x57F287
            });
        }

        else if (subcommand === 'revoke') {

            const user = interaction.options.getUser('user');
            const adId = interaction.options.getString('ad');

            let ad;
            if (adId) {
                ad = await SPGW.findOne({ spgwId: adId });
            } else {
                ad = await SPGW.findOne({ 
                    discordUserId: user.id,
                    hasPriority: true,
                    status: { $nin: ['posted', 'denied', 'ended'] }
                }).sort('postAtUnix');
            }

            if (!ad) {
                return interaction.editReply({ content: 'No advertisement with priority found for this user.', ephemeral: true });
            }

            if (!ad.hasPriority) {
                return interaction.editReply({ content: 'This advertisement does not have priority.', ephemeral: true });
            }

            let serverName = 'Unknown Server';
            try {
                const invite = await client.fetchInvite(ad.serverInvite);
                serverName = invite.guild?.name || serverName;
            } catch {}

            const day = 86400;
            const oldDate = ad.postAtUnix;
            const oldQueue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const oldPosition = oldQueue.findIndex(item => item.spgwId === ad.spgwId) + 1;

            ad.hasPriority = false;

            const lastNonPriority = await SPGW.findOne({ 
                hasPriority: false,
                status: { $nin: ['posted', 'denied', 'ended'] }
            }).sort('-postAtUnix');

            const newPostAtUnix = lastNonPriority 
                ? lastNonPriority.postAtUnix + day 
                : Math.floor(Date.now() / 1000) + (3 * day);

            const affectedAds = await SPGW.find({
                postAtUnix: { $gt: oldDate, $lte: newPostAtUnix },
                spgwId: { $ne: ad.spgwId },
                status: { $nin: ['posted', 'denied', 'ended'] }
            });

            const adsWithOldPositions = affectedAds.map(a => {
                const pos = oldQueue.findIndex(item => item.spgwId === a.spgwId) + 1;
                return {
                    ...a.toObject(),
                    oldPosition: pos,
                    oldDate: a.postAtUnix
                };
            });

            await SPGW.updateMany(
                {
                    postAtUnix: { $gt: oldDate },
                    spgwId: { $ne: ad.spgwId },
                    status: { $nin: ['posted', 'denied', 'ended'] }
                },
                { $inc: { postAtUnix: -day } }
            );

            ad.postAtUnix = newPostAtUnix;
            await ad.save();

            let collided;
            do {
                collided = await SPGW.findOne({ 
                    postAtUnix: ad.postAtUnix,
                    spgwId: { $ne: ad.spgwId },
                    status: { $nin: ['posted', 'denied', 'ended'] }
                });
                if (collided) {
                    ad.postAtUnix += day;
                    await ad.save();
                }
            } while (collided);

            await recalculateQueuePositions(client, adsWithOldPositions);

            const newQueue = await SPGW.find({ status: { $nin: ['posted', 'denied', 'ended'] } }).sort('postAtUnix');
            const newPosition = newQueue.findIndex(item => item.spgwId === ad.spgwId) + 1;

            await interaction.editReply({ 
                content: `Priority revoked successfully!\n**Server:** ${serverName}\n**Server Owner:** <@${ad.discordUserId}>\n**New Position:** ${newPosition}\n**New Date:** <t:${ad.postAtUnix}:f>` 
            , ephemeral: true
            });

            await sendLog(client, {
                title: 'Sponsor Priority Revoked',
                action: 'Priority Revoke',
                serverName,
                ownerId: ad.discordUserId,
                moderator: interaction.user,
                extraFields: [{ name: 'New Position', value: `${newPosition}`, inline: true }],
                color: 0xED4245
            });
        }
    }
};



