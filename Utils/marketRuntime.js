const { 
    Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, 
    ButtonStyle, PermissionsBitField, StringSelectMenuBuilder, ContainerBuilder, MessageFlags, TextDisplayBuilder, MediaGalleryBuilder, SeparatorBuilder,
    ChannelType, InteractionType, ModalBuilder, TextInputBuilder, TextInputStyle, SectionBuilder, LabelBuilder, StringSelectMenuOptionBuilder 
} = require('discord.js');

require('dotenv').config();

const SPGW = require('../Database/Models/spgw');
const RATE_LIMIT_DELAY = 2000;
const CACHE_TTL_MS = 5 * 60 * 1000;
let requestQueue = [];
let isProcessing = false;
const robloxCache = new Map();
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const PRIORITY_ASSET_ID = '74892823150158';
const ms = require('ms');
const GiveawaysModel = require('../Database/Models/giveaway-sch')
const { isOnCooldown } = require('../Utils/interactionCooldown');
const PING_TYPE_DISPLAY = {
    noping: 'No Ping was Selected',
    here: '@here',
    everyone: '@everyone'
};
const nbl = require('noblox.js');
let marketClient = null;

async function startRoblox() {
    await nbl.setCookie(process.env.COOKIE);
}
startRoblox();

const GROUP_ID = process.env.GROUP_ID;

async function getRecentGroupTransactions() {
    try {
        return await nbl.getGroupTransactions(GROUP_ID, 'Sale', 100);
    } catch (err) {
        console.error('Error fetching group transactions:', err);
        return [];
    }
}

function findTransactionInList(transactions, robloxId, assetId) {
    const purchase = transactions.find(t => 
        t.agent.id === parseInt(robloxId) && 
        t.details.id === parseInt(assetId)
    );
    if (!purchase) return null;
    return {
        purchaseId: purchase.id,
        boughtAt: new Date(purchase.created).getTime()
    };
}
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
            .setColor(0xFFA500)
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
                .setEmoji('<:Valiant:1517417783648845936>')
                .setLabel('Bape Automations')
                .setStyle(ButtonStyle.Secondary)
                .setCustomId('disabled_notify')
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
        const currentAd = await SPGW.findOne({ spgwId: ad.spgwId });
        if (!currentAd) continue;
        
        const newPosition = queue.findIndex(item => item.spgwId === ad.spgwId) + 1;
        const newDate = currentAd.postAtUnix;

        if (oldPosition !== newPosition || oldDate !== newDate) {
            await notifyPositionChange(client, ad.spgwId, oldPosition, newPosition, oldDate, newDate);
        }
    }
}


async function processQueue() {
    if (isProcessing || requestQueue.length === 0) return;
    isProcessing = true;
    const { discordId, guildId, key, resolve } = requestQueue.shift();

    try {
        const cached = robloxCache.get(discordId);
        const now = Date.now();
        if (cached && cached.expiresAt > now) {
            resolve(cached.robloxId);
            isProcessing = false;
            processQueue();
            return;
        }

        const response = await fetch(`https://api.docksys.xyz/api/v1/public/discord-to-roblox?discordId=${discordId}&guildId=${guildId}`, {
            method: "GET",
            headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" }
        });

        if (!response.ok) {
            console.error('Docksys API Error:', await response.text());
            resolve(null);
        } else {
            const data = await response.json();
            if (!data.data || !data.data.robloxId) {
                resolve(null);
            } else {
                robloxCache.set(discordId, { robloxId: data.data.robloxId, expiresAt: now + CACHE_TTL_MS });
                resolve(data.data.robloxId);
            }
        }
    } catch (err) {
        console.error('Error fetching Roblox ID:', err);
        resolve(null);
    }

    await delay(RATE_LIMIT_DELAY);
    isProcessing = false;
    processQueue();
}

async function getRobloxId(discordId, guildId, key) {
    return new Promise((resolve) => {
        requestQueue.push({ discordId, guildId, key, resolve });
        processQueue();
    });
}

async function userHasAsset(robloxId, assetId) {
    try {
        const res = await fetch(`https://inventory.roblox.com/v1/users/${robloxId}/items/0/${assetId}/is-owned`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        return data === true;
    } catch (err) {
        console.error("Error checking Roblox inventory:", err);
        return false;
    }
}

async function getRobloxUserInfo(robloxId) {
    try {
        const res = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();

        return {
            username: data.name,
            createdUnix: Math.floor(new Date(data.created).getTime() / 1000)
        };
    } catch (err) {
        console.error('Error fetching Roblox user info:', err);
        return {
            username: 'Unknown',
            createdUnix: null
        };
    }
}


const axios = require('axios');

async function getCsrfToken() {
    try {
        await axios.post(
            'https://auth.roblox.com/v2/login',
            {},
            { headers: { Cookie: `.ROBLOSECURITY=${process.env.COOKIE}` } }
        );
    } catch (error) {
        if (error.response?.headers['x-csrf-token']) {
            return error.response.headers['x-csrf-token'];
        }
        console.error('Failed to retrieve CSRF token:', error);
        return null;
    }
}

async function updateGamepass(price, collectibleId) {
    const url = `https://itemconfiguration.roblox.com/v1/collectibles/${collectibleId}`;
    const csrfToken = await getCsrfToken();
    if (!csrfToken) return false;

    try {
        const response = await axios.patch(
            url,
            {
                saleLocationConfiguration: { saleLocationType: 1, places: [] },
                saleStatus: 0,
                quantityLimitPerUser: 0,
                resaleRestriction: 2,
                priceInRobux: price,
                priceOffset: 0,
                isFree: false,
            },
            {
                headers: {
                    Cookie: `.ROBLOSECURITY=${process.env.COOKIE}`,
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': csrfToken,
                }
            }
        );

        return response.status === 200;
    } catch (error) {
        console.error('Error updating gamepass price:', error.response?.data || error.message);
        return false;
    }
}


async function sendQueueEmbed(interaction, page = 1) {
    const queue = await SPGW.find({
        status: { $nin: ['posted', 'denied', 'ended'] }
    }).sort('postAtUnix');

    if (!queue.length) {
        return interaction.reply({
            ephemeral: true,
            content: 'There are currently no sponsor giveaways in queue.'
        });
    }

    const ITEMS_PER_PAGE = 5;
    const totalPages = Math.ceil(queue.length / ITEMS_PER_PAGE);
    const start = (page - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = queue.slice(start, end);

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `# Live Sponsor Giveaway Queue`
    ));
    let description = '';
    for (let i = 0; i < pageItems.length; i++) {    
        const item = pageItems[i];
        let serverName = 'Unknown Server';

        try {
            const invite = await interaction.client.fetchInvite(item.serverInvite);
            serverName = invite.guild?.name || serverName;
        } catch {}

        description +=
`${start + i + 1}. **[${serverName}](${item.serverInvite})**
**Username:** <@${item.discordUserId}>
**Scheduled Date:** <t:${item.postAtUnix}:f>\n\n`;
    }

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));

    container.addSeparatorComponents(new SeparatorBuilder());
    const leftBtn = new ButtonBuilder()
        .setCustomId(`queue_page_${page - 1}`)
        .setEmoji('<:ArrowRight2:1480740476108935168>')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(page <= 1);

    const counterBtn = new ButtonBuilder()
        .setCustomId('queue_counter')
        .setLabel(`${page}/${totalPages}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true);

    const rightBtn = new ButtonBuilder()
        .setCustomId(`queue_page_${page + 1}`)
        .setEmoji('<:ArrowRight2:1480740476108935168>')
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(page >= totalPages);

    container.addActionRowComponents(row => row.addComponents(leftBtn, counterBtn, rightBtn));

    const payload = {
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        ephemeral: true
    };

    if (interaction.replied || interaction.deferred) {
        await interaction.editReply(payload);
    } else {
        await interaction.reply(payload);
    }
}




const DOCKS_KEY = process.env.DOCK_API;
const REVIEW_CHANNEL = process.env.REVIEW_CHANNEL_ID;
const GIVEAWAY_CHANNEL = "1475596336345649153";

const SPGW_ASSETS = {
    noping: 133189853364260,
    here: 126378427849305,
    everyone: 91588804448119
};

const BAPE_ASSET = 92197330629112;
const DONATION_ASSETS = [85031935468519,128660111788693,73842178763232,134820697255898,135239944992125];
const BAPE_ROLE = '1455543604129824798';
const DONATION_ROLE = '1455543569753444529';

const TOKEN = process.env.BOT_TOKEN;
const CATEGORY_ID = '1337547392249102372';
const big = `https://cdn.discordapp.com/attachments/1506112098797617152/1522739003802124338/1e3fc639-13ab-478d-852d-db1d352af173.png?ex=6a4990b5&is=6a483f35&hm=3fbba5e2403bf98e5cb1601bd8944f83d053ae7b67a0dd9b99602bfd3f2962f8&`
const small = `https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a495247&is=6a4800c7&hm=7fd99a4f554bbab4a60b7801e26ff10f9c4edc219874967e7f7aaa5228395068&`
const EMBED_COLOR = 0xf6ffa2;
const BANNER_URL = 'https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a495247&is=6a4800c7&hm=7fd99a4f554bbab4a60b7801e26ff10f9c4edc219874967e7f7aaa5228395068&';
const FOOTER_IMAGE_URL = 'https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a495247&is=6a4800c7&hm=7fd99a4f554bbab4a60b7801e26ff10f9c4edc219874967e7f7aaa5228395068&';

function registerMarketHandlers(client) {
    marketClient = client;

const container = new ContainerBuilder()


const large = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: big
            }
        }
    ]);

container.addMediaGalleryComponents(large)

container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
    `## Official Marketplace\n\nExplore our range of products at your own pace, when you find something that fits your needs. For a complete and organised overview of everything we offer, be sure to check the dropdown menu below. You can then **open** a support ticket through our dashboard to claim any purchases.`
))

container.addSeparatorComponents(new SeparatorBuilder())

const servershop = new StringSelectMenuBuilder()
    .setCustomId('shop')
    .setPlaceholder('View our Marketplace')
    .addOptions(
        { label: 'Sponsored Advertisements', value: 'ads', emoji: '<:Partypopper:1489051757622595624>' },
        { label: 'Donations', value: 'donos', emoji: '<:Wallet:1481024128659099862>' },
        { label: 'Valiant+ Perks', value: 'bape', emoji: '<:Valiant:1517417783648845936>' },
        { label: 'Booster Perks', value: 'booster', emoji: '<:CircleStar:1480741029891276931>' }
    );
    const row1 = new ActionRowBuilder().addComponents(servershop);
container.addActionRowComponents(row1)

container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
    {
        media: {
            url: small
        }
    }
]))

    container.addSeparatorComponents(new SeparatorBuilder())

    container.addActionRowComponents(row => 
        row.addComponents(
            new ButtonBuilder()
            .setCustomId('claim_purchase_market')
            .setLabel('Claim')
            .setEmoji('<:Cart:1480740870574837903>')
            .setStyle(ButtonStyle.Primary),

            new ButtonBuilder()
            .setCustomId('live_queue_market')
            .setLabel('Sponsor Queue')
            .setStyle(ButtonStyle.Secondary)
            .setEmoji('<:Analytics:1480740038932303882>')
        )
    )

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.content === '-sendmarket') {
        if (!message.member || !message.member.permissions?.has(PermissionsBitField.Flags.ManageGuild)) return;
        const channel = await client.channels.fetch('1475596214367027240');
        if (channel) {
            await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });
            console.log('Shop Embed Sent.');
        } else {
            console.log('Channel for shop not found.');
        }
    }
});

const handleMarketInteraction = async (interaction) => {

    if (interaction.isButton() || interaction.isStringSelectMenu()) {
        const cd = isOnCooldown({ scope: `market:${interaction.customId}`, id: interaction.user.id, cooldownMs: 3000 });
        if (cd.active) {
            return interaction.reply({ content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`, ephemeral: true });
        }
    }

    
    if (interaction.isStringSelectMenu()) {

        if (interaction.customId === 'spgw_ping_select') {

            await interaction.deferReply(({ ephemeral: true }))
            
            try {
                const robloxId = await getRobloxId(interaction.user.id, interaction.guild.id, DOCKS_KEY);
                const robloxInfo = await getRobloxUserInfo(robloxId);
                const pingType = interaction.values[0];
                const assetId = SPGW_ASSETS[pingType];

                const allTransactions = await getRecentGroupTransactions();
                const transaction = findTransactionInList(allTransactions, robloxId, assetId);

                if (!transaction) {
                    return interaction.editReply({ 
                        content: `We could not find a valid purchase for this advertisement type. Please make sure you bought it on the account **${robloxInfo.username}** and wait a few seconds.` 
                    , ephemeral: true
                    });
                }

                const alreadyRedeemed = await SPGW.findOne({ purchaseDate: transaction.boughtAt });
                if (alreadyRedeemed) {
                    return interaction.editReply({
                        content: 'You have already requested an advertisement using this specific purchase. Please wait for it to be processed.'
                    , ephemeral: true
                    });
                }

                const hasPriority = !!findTransactionInList(allTransactions, robloxId, PRIORITY_ASSET_ID);
                const priorityMessage = hasPriority
                    ? 'You own **priority**; *priority* will be applied to your advertisement.'
                    : 'You do not appear to own **priority**; *priority* will not be applied to your advertisement.';

                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder()
                        .setCustomId(`spgw_finalise_${pingType}`)
                        .setLabel('Finalise')
                        .setStyle(ButtonStyle.Primary)
                );

                return interaction.editReply({ content: priorityMessage, components: [row] });
            } catch (err) {
                console.error(err);
                if (interaction.deferred) return interaction.editReply({ content: 'Error verifying ping selection.' });
            }
        }

        if (interaction.customId === 'shop') {
            const value = interaction.values[0];

if (value === 'ads') {
    const container = new ContainerBuilder();
    container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([{
        media: { url: big }
    }]));
    container.addSeparatorComponents(new SeparatorBuilder());
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Sponsored Advertisment\n\nWelcome to our **Sponsored Giveaway and Paid Advertisement** section! Are you looking for effective methods to promote your server? Sponsoring a giveaway or running a paid advertisement could be just what you need. To sponsor a giveaway, the prize must have a minimum value of R$100 or any equivalent/additional items and will need to be funded by you. Please be aware that there is a queue for giveaways and advertisements.`
    ));
    container.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Instant Post**\n-# [R$449](https://www.roblox.com/catalog/134065728211307/Valiant-Instant-Post)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/134065728211307/Valiant-Instant-Post'))
    );
    const container1 = new ContainerBuilder();
    container1.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Queue Bypass**\n-# [R$300](https://www.roblox.com/catalog/84203622787078/Prority)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/84203622787078/Prority'))
    );
    const container2 = new ContainerBuilder();
    container2.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Everyone Ping**\n-# [R$275](https://www.roblox.com/catalog/130770286515021/Everyone-Ping)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/130770286515021/Everyone-Ping'))
    );
    const container3 = new ContainerBuilder();
    container3.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Here Ping**\n-# [R$200](https://www.roblox.com/catalog/126378427849305)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/126378427849305'))
    );
    const container4 = new ContainerBuilder();
    container4.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**No Ping**\n-# [R$150](https://www.roblox.com/catalog/133189853364260)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/133189853364260'))
    );

    await interaction.reply({ 
        flags: MessageFlags.IsComponentsV2, 
        components: [container, container1, container2, container3, container4], 
        ephemeral: true 
    });
}
 else if (value === 'donos') {
    const container = new ContainerBuilder();

    const media = new MediaGalleryBuilder()
        .addItems([
            {
                media: {
                    url: big
                }
            }
        ]);
    container.addMediaGalleryComponents(media);

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Member Donations\n\nWe sincerely appreciate your support for Bape, and every contribution **no matter the size** makes a meaningful difference in helping us continue to grow and provide quality services. Your generosity enables us to improve, expand, and bring new experiences to our community. Choose a donation below.\n\n- *Exclusive <@&1470041857512702216> role*\n- *Image Permissions*\n- *Special Chat Access*\n- *Contributing to Bape*\n- *Supports and funds us for giveaways, events.*`
    ));
    const container1 = new ContainerBuilder();
    container1.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Large**\n-# [R$700](https://www.roblox.com/catalog/134820697255898)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/134820697255898'))
    );

    const container2 = new ContainerBuilder();
    container2.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Medium**\n-# [R$450](https://www.roblox.com/catalog/73842178763232)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/73842178763232'))
    );

    const container3 = new ContainerBuilder();
    container3.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Small**\n-# [R$200](https://www.roblox.com/catalog/128660111788693)`))
        .setButtonAccessory(new ButtonBuilder().setLabel('Purchase').setStyle(ButtonStyle.Link).setURL('https://www.roblox.com/catalog/128660111788693'))
    );
    const container4 = new ContainerBuilder();
    container4.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Custom Robux Amount**\n-# Choose any R$ amount to donate.`))
        .setButtonAccessory(new ButtonBuilder()
            .setLabel('Purchase')
            .setStyle(ButtonStyle.Secondary)
            .setCustomId('custom_donation_modal')
        )
    );

    await interaction.reply({ 
        flags: MessageFlags.IsComponentsV2, 
        components: [container, container1, container2, container3, container4], 
        ephemeral: true 
    });

} else if (value === 'bape') {

const container = new ContainerBuilder()

    const media = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: big
            }
        }
    ])
    container.addMediaGalleryComponents(media)

    container.addSeparatorComponents(new SeparatorBuilder())

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `Browse the benefits that are given with our valiant+ perks. We only currently have an option to buy our membership below with Robux.\n\n- *Exclusive <@&1455543604129824798> role*\n- *Image permissions*\n- *Special chat access*\n- *10% discount on all orders*\n- *Priority order placing*`
    ))

    const container1 = new ContainerBuilder()
    const text = new TextDisplayBuilder()
    .setContent(
        `**Bape+ Membership**\n-# [R$349](https://www.roblox.com/catalog/92197330629112)`
    )

    const button = new ButtonBuilder()
    .setStyle(ButtonStyle.Link)
    .setLabel('Purchase')
    .setURL('https://www.roblox.com/catalog/92197330629112')

    const section = new SectionBuilder()
    .setButtonAccessory(button)
    .addTextDisplayComponents(text)

    container1.addSectionComponents(section)

    await interaction.reply({ flags: MessageFlags.IsComponentsV2, components: [container, container1], ephemeral: true })

            } else if (value === 'booster') {

                const container = new ContainerBuilder()

    const media = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: big
            }
        }
    ])
    container.addMediaGalleryComponents(media)

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `Your support helps us grow and improve the community for everyone. As a Server Booster, you'll automatically receive the perks listed below through Discordâ€™s boosting system.\n\n- *Exclusive <@&1464638546685071595> role*\n- *Image Permissions*\n- *10% Discount per Active Boost*\n- Access to Special Chats`
    ))

    container.addSeparatorComponents(new SeparatorBuilder())

    const media1 = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: small
            }
        }
    ])
    container.addMediaGalleryComponents(media1)

    await interaction.reply({ flags: MessageFlags.IsComponentsV2, components: [container], ephemeral: true })

            } 

        } if (interaction.customId === 'market_claim_type') {

            await interaction.deferReply({ ephemeral: true })
            const value = interaction.values[0];

            try {
                const robloxId = await getRobloxId(interaction.user.id, interaction.guild.id, DOCKS_KEY);
                if (!robloxId) return interaction.editReply({ content: 'Could not fetch Roblox ID. Link your account via Docks.' });
                if (value === 'spgw') {
                    const allTransactions = await getRecentGroupTransactions();
                    const options = [];
                    
                    if (findTransactionInList(allTransactions, robloxId, SPGW_ASSETS.noping)) {
                        options.push({ label: 'No Ping', value: 'noping', description: 'Claim your No-Ping Advertisement' });
                    }
                    if (findTransactionInList(allTransactions, robloxId, SPGW_ASSETS.here)) {
                        options.push({ label: 'Here Ping Advertisement', value: 'here', description: 'Claim your @here Advertisement' });
                    }
                    if (findTransactionInList(allTransactions, robloxId, SPGW_ASSETS.everyone)) {
                        options.push({ label: 'Everyone Ping Advertisement', value: 'everyone', description: 'Claim your @everyone Advertisement' });
                    }

                    if (options.length === 0) {
                        const robloxInfo = await getRobloxUserInfo(robloxId);
                        return interaction.editReply({ 
                            content: `We could not find a valid advertisement purchase for **${robloxInfo.username}**. Please allow up to **10 seconds** for our system to process the purchase. If the issue still happens, make sure you bought this asset, **check** it was on the account **${robloxInfo.username}**. If it still persists, contact the support team.` 
                          , ephemeral: true
                        });
                    }

                    const pingMenu = new StringSelectMenuBuilder()
                        .setCustomId('spgw_ping_select')
                        .setPlaceholder('Your Current Advertisements')
                        .addOptions(options);

                    return interaction.editReply({ 
                        content: 'Select your advertisement.', 
                        components: [new ActionRowBuilder().addComponents(pingMenu)]
                        , ephemeral: true
                    });
                }
                if (value === 'bape') {

                    const owns = await userHasAsset(robloxId, BAPE_ASSET);
                    if (owns) {
                        await interaction.member.roles.add(BAPE_ROLE);
                        return interaction.editReply({ content: 'You have redeemed your **exclusive perks**, thank you for buying our **Membership** at Bape.', ephemeral: true });
                    } else {
                        return interaction.editReply({ content: `We could not find a valid membership purchase for your roblox account. Please allow up to **10 seconds** for our system to process the purchase. If the issue still happens, make sure you bought this asset, **check** it was on the correct **Roblox Account**. Ensure your inventory is public. If it still persists, contact the support team.`, ephemeral: true });
                    }
                }
                if (value === 'donation') {

                    const results = await Promise.all(DONATION_ASSETS.map(id => userHasAsset(robloxId, id)));
                    if (results.some(r => r === true)) {
                        await interaction.member.roles.add(DONATION_ROLE);
                        return interaction.editReply({ content: 'You have redeemed your **donation perks**, thank you for **donating** to Bape.', ephemeral: true });
                    } else {
                        return interaction.editReply({ content: `We could not find a valid donatiob purchase for your roblox account. Please allow up to **10 seconds** for our system to process the purchase. If the issue still happens, make sure you bought this asset, **check** it was on the correct **Roblox Account**. Ensure your inventory is public. If it still persists, contact the support team.`, ephemeral: true });
                    }
                }

            } catch (err) {
                console.error(err);
                if (interaction.deferred) return interaction.editReply({ content: 'An error occurred while processing your claim.', ephemeral: true });
            }
        }
    } 
        if (interaction.isButton()) {
if (interaction.isButton() && interaction.customId === 'custom_donation_modal') {
    const modal = new ModalBuilder()
        .setCustomId('custom_donation_submit')
        .setTitle('Purchase Custom Donation');
    const amountInput = new TextInputBuilder()
        .setCustomId('donation_amount')
        .setStyle(TextInputStyle.Short)
        .setPlaceholder('Enter amount in Robux (e.g. 150)')
        .setRequired(true);

    const amountLabel = new LabelBuilder()
        .setLabel('Custom Amount (R$)')
        .setTextInputComponent(amountInput);
    const paymentTypeSelect = new StringSelectMenuBuilder()
        .setCustomId('payment_type')
        .setPlaceholder('Select Payment Type')
        .setRequired(true)
        .addOptions(
            new StringSelectMenuOptionBuilder()
                .setLabel('Robux')
                .setDescription('Can take up to a minute to change price')
                .setValue('robux')
        );

    const paymentTypeLabel = new LabelBuilder()
        .setLabel('Payment Type')
        .setStringSelectMenuComponent(paymentTypeSelect);
    modal.addLabelComponents(amountLabel, paymentTypeLabel);

    return interaction.showModal(modal);
}
        if (interaction.customId === 'claim_purchase_market') {
            const menu = new StringSelectMenuBuilder()
                .setCustomId('market_claim_type')
                .setPlaceholder('📦 Select An Item To Claim')
                .addOptions(
                    { label: 'Sponsored Advertisement', value: 'spgw', emoji: `<:Partypopper:1489051757622595624>`, description: 'Claim an SPW to advertise your server.' },
                    { label: 'Bape Membership', value: 'bape', emoji: `<:Valiant:1517417783648845936>`, description: 'Claim your exclusive perks and role from our Membership.' },
                    { label: 'Donation', value: 'donation', emoji: `<:Wallet:1481024128659099862>`, description: 'Claim your donation perks and roles.' }
                );
            return interaction.reply({ ephemeral: true, components: [new ActionRowBuilder().addComponents(menu)] });
        }

    if (interaction.customId.startsWith('live_queue_market') || interaction.customId.startsWith('queue_page_')) {
        let page = 1;
        if (interaction.customId.startsWith('queue_page_')) {
            page = parseInt(interaction.customId.replace('queue_page_', ''), 10);
        }

        await sendQueueEmbed(interaction, page);
    }
if (interaction.customId.startsWith('accept_spgw_')) {
    await interaction.deferUpdate();
    
    const id = interaction.customId.replace('accept_spgw_', '');
    const ad = await SPGW.findOne({ spgwId: id });
    if (!ad) return interaction.editReply({ content: 'Advertisement not found.', components: [] });

    ad.status = 'approved';
    await ad.save();
    scheduleSPGWPosting(ad);

    const queue = await SPGW.find({ status: 'approved' }).sort('postAtUnix');
    const position = queue.findIndex(a => a.spgwId === id) + 1;

    let serverName = ad.serverInvite;
    try {
        const invite = await client.fetchInvite(ad.serverInvite);
        serverName = invite.guild.name;
    } catch {}

    const embed = new EmbedBuilder()
        .setColor(0xACE1AF)
        .setTitle('Your Advertisement Has Been Accepted')
        .setDescription(
            `Congratulations! Your **${ad.pingType}** advertisement has been accepted by our Executive Board.\n\n` +
            `- **Scheduled Date:** <t:${ad.postAtUnix}:f>\n` +
            `- **Position in Queue:** ${position}\n` +
            `- **Server Name:** [${serverName}](${ad.serverInvite})`
        )
        .setImage(BANNER_URL)
        .setFooter({ text: 'Bape Automations' });

    const dis = new ButtonBuilder()
        .setEmoji('<:Valiant:1517417783648845936>')
        .setLabel('Bape Automations')
        .setStyle(ButtonStyle.Secondary)
        .setCustomId('disabled_1')
        .setDisabled(true);

    const edit = new ButtonBuilder()
        .setEmoji('<:Document:1480890159154204732>')
        .setLabel('Edit')
        .setStyle(ButtonStyle.Primary)
        .setCustomId(`accepted_edit_${id}`);

    try {
        const dmUser = await client.users.fetch(ad.discordUserId);
        await dmUser.send({
            embeds: [embed],
            components: [new ActionRowBuilder().addComponents(dis, edit)]
        });
    } catch (err) {
        console.error(`Could not DM user ${ad.discordUserId}:`, err);
    }

    const disabledComponents = interaction.message.components.map(row =>
        ActionRowBuilder.from(row).setComponents(
            row.components.map(button => ButtonBuilder.from(button).setDisabled(true))
        )
    );

    return interaction.editReply({
        content: `Advertisement approved by **${interaction.user.tag}**.`,
        components: disabledComponents
    });
}
if (interaction.customId.startsWith('deny_spgw_')) {
    const id = interaction.customId.replace('deny_spgw_', '');

    const modal = new ModalBuilder()
        .setCustomId(`deny_modal_${id}`)
        .setTitle('Deny Advertisement')
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('deny_reason')
                    .setLabel('Reason for denial')
                    .setStyle(TextInputStyle.Paragraph)
                    .setRequired(true)
            )
        );

    return interaction.showModal(modal);
}
if (interaction.customId.startsWith('edit_ad_')) {
    const id = interaction.customId.replace('edit_ad_', '');
    
    const modal = new ModalBuilder()
        .setCustomId(`edit_modal_${id}`)
        .setTitle('Edit Advertisement')
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('invite')
                    .setLabel('Discord Invite')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            ),
                new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('winners')
                    .setLabel('Number of Winners')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            ),
                new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('prize')
                    .setLabel('Prize')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            )
            
        );

    return interaction.showModal(modal);
}
if (interaction.customId.startsWith('accepted_edit_')) {
    const id = interaction.customId.replace('accepted_edit_', '');

    const embed = new EmbedBuilder()
        .setColor(0xF6FFA2)
        .setTitle('Advertisement Detail Changing')
        .setDescription(
            `Press the **Confirm Edit** button to make changes to your advertisement.\n` +
            `To delay your advertisement, press the **Delay Advertisement** button.`
        )
        .setImage(BANNER_URL)
        .setFooter({ text: 'Bape Automations' });

    const confirm = new ButtonBuilder()
        .setEmoji('<:CircleCheck:1480740967329038376>')
        .setLabel('Confirm Edit')
        .setStyle(ButtonStyle.Success)
        .setCustomId(`confirm_edit_${id}`);

    const delay = new ButtonBuilder()
        .setEmoji('<:Clock1:1480741113756389598>')
        .setLabel('Delay Advertisement')
        .setStyle(ButtonStyle.Secondary)
        .setCustomId(`delay_ad_${id}`);

    return interaction.reply({
        ephemeral: true,
        embeds: [embed],
        components: [new ActionRowBuilder().addComponents(confirm, delay)]
    });
}
if (interaction.customId.startsWith('confirm_edit_')) {
    const id = interaction.customId.replace('confirm_edit_', '');
    
    const modal = new ModalBuilder()
        .setCustomId(`confirm_edit_modal_${id}`)
        .setTitle('Edit Advertisement')
        .addComponents(
                new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('invite')
                    .setLabel('Discord Invite')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            ),
                new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('winners')
                    .setLabel('Number of Winners')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            ),
                new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('prize')
                    .setLabel('Prize')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            )
        );

    return interaction.showModal(modal);
}
if (interaction.customId.startsWith('delay_ad_')) {
    const id = interaction.customId.replace('delay_ad_', '');

    const modal = new ModalBuilder()
        .setCustomId(`delay_modal_${id}`)
        .setTitle('Delay Advertisement')
        .addComponents(
            new ActionRowBuilder().addComponents(
                new TextInputBuilder()
                    .setCustomId('days')
                    .setLabel('Days to delay (1â€“21)')
                    .setPlaceholder('3')
                    .setStyle(TextInputStyle.Short)
                    .setRequired(true)
            )
        );

    return interaction.showModal(modal);
}
    
    }
if (interaction.isModalSubmit() && interaction.customId.startsWith('deny_modal_')) {
    await interaction.deferReply({ ephemeral: true });
    
    const id = interaction.customId.replace('deny_modal_', '');
    const ad = await SPGW.findOne({ spgwId: id });
    if (!ad) return interaction.editReply({ content: 'Advertisement not found.' });

    const reason = interaction.fields.getTextInputValue('deny_reason');
    ad.status = 'denied';
    await ad.save();

    let serverName = ad.serverInvite;
    try {
        const invite = await client.fetchInvite(ad.serverInvite);
        serverName = invite.guild.name;
    } catch {}

    const embed = new EmbedBuilder()
        .setColor(0xFF8BA0)
        .setTitle('Your Advertisement Has Been Denied')
        .setDescription(
            `Unfortunately, your **${ad.pingType}** submission was denied by our Executive Board. ` +
            `Use the button below to edit your advertisement so it is suitable to all users. ` +
            `A reason on the denial is attached below.\n\n` +
            `- **Server Name:** [${serverName}](${ad.serverInvite})\n` +
            `- **Denial Reason:** ${reason}`
        )
        .setImage(BANNER_URL)
        .setFooter({ text: 'Bape Automations' });

    const dis = new ButtonBuilder()
        .setEmoji('<:BapeDzn:1472158371955343440>')
        .setLabel('Bape Automations')
        .setStyle(ButtonStyle.Secondary)
        .setCustomId('disabled_1')
        .setDisabled(true);

    const edit = new ButtonBuilder()
        .setEmoji('<:Document:1480890159154204732>')
        .setLabel('Edit')
        .setStyle(ButtonStyle.Primary)
        .setCustomId(`edit_ad_${id}`);

    try {
        const user = await client.users.fetch(ad.discordUserId);
        await user.send({ embeds: [embed], components: [new ActionRowBuilder().addComponents(dis, edit)] });
    } catch (err) {
        console.error(`Could not DM user ${ad.discordUserId}:`, err);
    }

    if (interaction.message) {
        const disabledComponents = interaction.message.components.map(row =>
            ActionRowBuilder.from(row).setComponents(
                row.components.map(button => ButtonBuilder.from(button).setDisabled(true))
            )
        );

        await interaction.message.edit({
            content: `Advertisement denied by **${interaction.user.tag}**.`,
            components: disabledComponents
        });
    }

    return interaction.editReply({
        content: `Advertisement denied and DM sent to <@${ad.discordUserId}>.`
    });
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('edit_modal_')) {
    await interaction.deferUpdate();
    
    const id = interaction.customId.replace('edit_modal_', '');
    const ad = await SPGW.findOne({ spgwId: id });
    if (!ad) return interaction.editReply({ content: 'Advertisement not found.', components: [] });
    const winnersInput = interaction.fields.getTextInputValue('winners');
    const winnersNum = parseInt(winnersInput, 10);
    
    if (isNaN(winnersNum) || winnersNum < 1) {
        return interaction.editReply({ 
            content: 'Invalid number of winners. Please enter a valid number (1 or greater).', 
            components: [] 
        });
    }

    ad.prize = interaction.fields.getTextInputValue('prize');
    ad.winners = winnersNum;
    ad.serverInvite = interaction.fields.getTextInputValue('invite');
    ad.status = 'pending';
    let serverName = ad.serverInvite;
    try {
        const invite = await client.fetchInvite(ad.serverInvite);
        serverName = invite.guild.name;
    } catch {}
    await ad.save();

    const robloxInfo = await getRobloxUserInfo(ad.robloxUserId);
    const reviewEmbed = new EmbedBuilder()
        .setTitle('Sponsored Advertisement Pending Review (Resubmitted)')
        .setColor(EMBED_COLOR)
        .setDescription('A denied advertisement has been edited and resubmitted for review.')
        .addFields(
            {
                name: 'Roblox Information',
                value: `Roblox Username: **${robloxInfo.username}**\nRoblox ID: \`${ad.robloxUserId}\`\nAccount Created: ${robloxInfo.createdUnix ? `<t:${robloxInfo.createdUnix}:D>` : 'Unknown'}`,
                inline: true
            },
            {
                name: 'Discord Information',
                value: `Discord Username: **${interaction.user.tag}**\nDiscord ID: \`${ad.discordUserId}\`\nAccount Created: <t:${Math.floor(interaction.user.createdTimestamp / 1000)}:D>`,
                inline: true
            },
            {
                name: 'Advertisement Details',
                value: `Prize: **${ad.prize}**\nWinners: **${ad.winners}**\nPing Type: \`${PING_TYPE_DISPLAY[ad.pingType]}\`\nScheduled Post Time: <t:${ad.postAtUnix}:f>\nDiscord Invite: **[${serverName}](${ad.serverInvite})**`
            }
        )
        .setImage(BANNER_URL)
        .setTimestamp();

    const reviewRow = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder().setCustomId(`accept_spgw_${ad.spgwId}`).setLabel('Accept').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId(`deny_spgw_${ad.spgwId}`).setLabel('Deny').setStyle(ButtonStyle.Danger)
        );

    const reviewChannel = await client.channels.fetch(REVIEW_CHANNEL);
    await reviewChannel.send({ embeds: [reviewEmbed], components: [reviewRow] });

    const row = interaction.message.components[0];
    const submitted = new ButtonBuilder()
        .setEmoji('<:CircleCheck:1480740967329038376>')
        .setLabel('Resubmitted')
        .setStyle(ButtonStyle.Success)
        .setDisabled(true)
        .setCustomId('submitted');

    return interaction.editReply({
        components: [
            new ActionRowBuilder().addComponents(
                row.components[0],
                submitted
            )
        ]
    });
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('confirm_edit_modal_')) {
    await interaction.deferReply({ ephemeral: true });
    
    const id = interaction.customId.replace('confirm_edit_modal_', '');
    const ad = await SPGW.findOne({ spgwId: id });
    if (!ad) return interaction.editReply({ content: 'Advertisement not found.' });

    ad.prize = interaction.fields.getTextInputValue('prize');
    ad.winners = parseInt(interaction.fields.getTextInputValue('winners'), 10);
    ad.serverInvite = interaction.fields.getTextInputValue('invite');
    await ad.save();

    return interaction.editReply({
        content: 'Advertisement details have successfully been updated.'
    });
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('delay_modal_')) {
    await interaction.deferReply({ ephemeral: true });
    
    const id = interaction.customId.replace('delay_modal_', '');
    const days = Number(interaction.fields.getTextInputValue('days'));

    if (days < 1 || days > 21) {
        return interaction.editReply({ content: 'You cannot delay for this amount of days. Please enter between 1-21 days.' });
    }

    const ad = await SPGW.findOne({ spgwId: id });
    if (!ad) return interaction.editReply({ content: 'Advertisement not found.' });

    ad.postAtUnix += days * 86400;

    let collided;
    let collisionCount = 0;
    do {
        collided = await SPGW.findOne({ postAtUnix: ad.postAtUnix, spgwId: { $ne: id } });
        if (collided) {
            ad.postAtUnix += 86400;
            collisionCount++;
        }
    } while (collided);

    await ad.save();

    let replyMsg = `Advertisement delayed successfully by ${days} day(s).`;
    if (collisionCount > 0) {
        replyMsg += ` Moved forward ${collisionCount} additional day(s) to avoid collision with another scheduled ad.`;
    }
    replyMsg += `\n\n**New scheduled date:** <t:${ad.postAtUnix}:f>`;

    return interaction.editReply({ content: replyMsg });
}
if (interaction.isModalSubmit() && interaction.customId.startsWith('spgw_modal_')) {
    await interaction.deferReply({ ephemeral: true });

    const pingType = interaction.customId.replace('spgw_modal_', '');
    const assetId = SPGW_ASSETS[pingType];
    
    try {
        const robloxId = await getRobloxId(interaction.user.id, interaction.guild.id, DOCKS_KEY);
        if (!robloxId) return interaction.editReply({ content: 'Could not fetch Roblox ID. Link your account via Docks.' });

        const robloxInfo = await getRobloxUserInfo(robloxId);
        const prize = interaction.fields.getTextInputValue('prize');
        const invite = interaction.fields.getTextInputValue('invite');
        const winnersInput = interaction.fields.getTextInputValue('winners');
        const winners = parseInt(winnersInput, 10);

        if (isNaN(winners) || winners < 1) {
            return interaction.editReply({ content: 'Invalid number of winners. Please enter a valid number.' });
        }
        const allTransactions = await getRecentGroupTransactions();
        const transaction = findTransactionInList(allTransactions, robloxId, assetId)
        const priorityTransaction = findTransactionInList(allTransactions, robloxId, PRIORITY_ASSET_ID);
        const hasPriority = !!priorityTransaction; 

const THREE_DAYS = 3 * 86400;
const nowUnix = Math.floor(Date.now() / 1000);
let postAtUnix;

if (hasPriority) {
    const lastPriority = await SPGW.findOne({ 
        hasPriority: true, 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    }).sort('-postAtUnix');
    
    if (lastPriority) {
        postAtUnix = lastPriority.postAtUnix + THREE_DAYS;
    } else {
        const firstAny = await SPGW.findOne({ 
            status: { $nin: ['posted', 'denied', 'ended'] } 
        }).sort('postAtUnix');
        
        if (firstAny) {
            postAtUnix = firstAny.postAtUnix;
        } else {
            postAtUnix = nowUnix + THREE_DAYS;
        }
    }
    if (postAtUnix < nowUnix) {
        postAtUnix = nowUnix + THREE_DAYS;
    }
    const affectedAds = await SPGW.find({
        postAtUnix: { $gte: postAtUnix },
        hasPriority: false,
        status: { $nin: ['posted', 'denied', 'ended'] }
    }).sort('postAtUnix');

    if (affectedAds.length > 0) {
        const oldQueue = await SPGW.find({ 
            status: { $nin: ['posted', 'denied', 'ended'] } 
        }).sort('postAtUnix');
        
        const adsWithOldPositions = affectedAds.map(ad => ({
            spgwId: ad.spgwId,
            oldPosition: oldQueue.findIndex(item => item.spgwId === ad.spgwId) + 1,
            oldDate: ad.postAtUnix
        }));
        let nextAvailableDate = postAtUnix + THREE_DAYS;

        for (const ad of affectedAds) {
            await SPGW.updateOne(
                { spgwId: ad.spgwId },
                { postAtUnix: nextAvailableDate }
            );
            nextAvailableDate += THREE_DAYS;
        }
        await recalculateQueuePositions(client, adsWithOldPositions);
    }
} else {
    const latest = await SPGW.findOne({ 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    }).sort('-postAtUnix');
    
    if (latest) {
        postAtUnix = latest.postAtUnix + THREE_DAYS;
    } else {
        postAtUnix = nowUnix + THREE_DAYS;
    }
    if (postAtUnix < nowUnix) {
        postAtUnix = nowUnix + THREE_DAYS;
    }
}
let collisionCount = 0;
let collided;
do {
    collided = await SPGW.findOne({ 
        postAtUnix, 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    });
    if (collided) {
        postAtUnix += THREE_DAYS;
        collisionCount++;
    }
} while (collided);

        const spgw = await SPGW.create({
            spgwId: `${interaction.user.id}_${Date.now()}`,
            discordUserId: interaction.user.id,
            discordUsername: interaction.user.username,
            robloxUserId: robloxId,
            assetId,
            pingType,
            prize,
            serverInvite: invite,
            winners,
            postAtUnix,
            status: 'pending',
            hasPriority,
            purchaseDate: transaction.boughtAt
        });

        const queue = await SPGW.find({ status: 'pending' }).sort('postAtUnix');
        const position = queue.findIndex(item => item.spgwId === spgw.spgwId) + 1;
        
        let serverName = spgw.serverInvite;
        try {
            const inviteObj = await client.fetchInvite(spgw.serverInvite);
            serverName = inviteObj.guild.name;
        } catch {}
        const receiptEmbed = new EmbedBuilder()
            .setTitle('Sponsored Advertisement Receipt')
            .setColor(EMBED_COLOR)
            .setDescription('Your advertisement has been successfully submitted and is currently **pending review** by our Executive Board.')
            .addFields(
                { name: 'Prize', value: prize, inline: true },
                { name: 'Winners', value: winners.toString(), inline: true },
                { name: 'Ping Type', value: `\`${PING_TYPE_DISPLAY[pingType]}\``, inline: true }
            )
            .setImage(BANNER_URL)
            .setTimestamp();

        try {
            const user = await client.users.fetch(interaction.user.id);
            await user.send({ 
                embeds: [receiptEmbed], 
                components: [new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setLabel("Bape Automations").setStyle(ButtonStyle.Secondary).setCustomId('disabled_logo').setDisabled(true).setEmoji('<:Valiant:1517417783648845936>')
                )] 
            });
        } catch (err) {
            console.error(`Could not DM user ${interaction.user.id}:`, err);
        }
        const reviewEmbed = new EmbedBuilder()
            .setTitle('Sponsored Advertisement Pending Review')
            .setColor(EMBED_COLOR)
            .setDescription('A new Sponsored Giveaway has been submitted and requires review.')
            .addFields(
                {
                    name: 'Roblox Information',
                    value: `Roblox Username: **${robloxInfo.username}**\nRoblox ID: \`${robloxId}\`\nAccount Created: ${robloxInfo.createdUnix ? `<t:${robloxInfo.createdUnix}:D>` : 'Unknown'}`,
                    inline: true
                },
                {
                    name: 'Discord Information',
                    value: `Discord Username: **${interaction.user.tag}**\nDiscord ID: \`${interaction.user.id}\`\nAccount Created: <t:${Math.floor(interaction.user.createdTimestamp / 1000)}:D>`,
                    inline: true
                },
                {
                    name: 'Advertisement Details',
                    value: `Prize: **${prize}**\nWinners: **${winners}**\nPing Type: \`${PING_TYPE_DISPLAY[pingType]}\`\nScheduled Post Time: <t:${postAtUnix}:f>\nDiscord Invite: **[${serverName}](https://discord.gg/${invite})**\nQueue Position: **${position}**`
                }
            )
            .setImage(BANNER_URL)
            .setTimestamp();

        const reviewRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId(`accept_spgw_${spgw.spgwId}`).setLabel('Accept').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId(`deny_spgw_${spgw.spgwId}`).setLabel('Decline').setStyle(ButtonStyle.Danger)
            );

        const reviewChannel = await client.channels.fetch(REVIEW_CHANNEL);
        await reviewChannel.send({ embeds: [reviewEmbed], components: [reviewRow] });

        return interaction.editReply({
            content: `Your advertisement has been sent and is pending review.\n\n- **Position in Line:** ${position}\n- **Scheduled Date:** <t:${postAtUnix}:f>`
        });

    } catch (err) {
        console.error("Modal Submit Error:", err);
        return interaction.editReply({ content: 'An unexpected error occurred while submitting your advertisement.' });
    }  

    
} 

if (interaction.isModalSubmit() && interaction.customId.startsWith('sponsor_grant_')) {
    await interaction.deferReply({ ephemeral: true });

    const parts = interaction.customId.split('_');
    const userId = parts[2];
    const pingType = parts[3];
    const hasPriority = parts[4] === 'true';
    const instantPost = parts[5] === 'true';

    const prize = interaction.fields.getTextInputValue('prize');
    const invite = interaction.fields.getTextInputValue('invite');
    const winnersInput = interaction.fields.getTextInputValue('winners');
    const winners = parseInt(winnersInput, 10);

    if (isNaN(winners) || winners < 1) {
        return interaction.editReply({ content: 'Invalid number of winners. Please enter a valid number.' });
    }

    try {
        const day = 86400;
        const assetId = SPGW_ASSETS[pingType];
        let postAtUnix;

        const THREE_DAYS = 3 * 86400;
        const nowUnix = Math.floor(Date.now() / 1000);

if (instantPost) {
    postAtUnix = nowUnix + 60;
} else if (hasPriority) {
    const lastPriority = await SPGW.findOne({ 
        hasPriority: true, 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    }).sort('-postAtUnix');

    if (lastPriority) {
        postAtUnix = lastPriority.postAtUnix + THREE_DAYS;
    } else {
        const firstAny = await SPGW.findOne({ 
            status: { $nin: ['posted', 'denied', 'ended'] } 
        }).sort('postAtUnix');
        postAtUnix = firstAny ? firstAny.postAtUnix : nowUnix + THREE_DAYS;
    }

    if (postAtUnix < nowUnix) {
        postAtUnix = nowUnix + THREE_DAYS;
    }
    const affectedAds = await SPGW.find({
        postAtUnix: { $gte: postAtUnix },
        hasPriority: false,
        status: { $nin: ['posted', 'denied', 'ended'] }
    }).sort('postAtUnix');

    if (affectedAds.length > 0) {
        const oldQueue = await SPGW.find({ 
            status: { $nin: ['posted', 'denied', 'ended'] } 
        }).sort('postAtUnix');
        
        const adsWithOldPositions = affectedAds.map(ad => ({
            spgwId: ad.spgwId,
            oldPosition: oldQueue.findIndex(item => item.spgwId === ad.spgwId) + 1,
            oldDate: ad.postAtUnix
        }));
        let nextAvailableDate = postAtUnix + THREE_DAYS;

        for (const ad of affectedAds) {
            await SPGW.updateOne(
                { spgwId: ad.spgwId },
                { postAtUnix: nextAvailableDate }
            );
            nextAvailableDate += THREE_DAYS;
        }

        await recalculateQueuePositions(client, adsWithOldPositions);
    }
} else {
    const latest = await SPGW.findOne({ 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    }).sort('-postAtUnix');
    
    postAtUnix = latest ? latest.postAtUnix + THREE_DAYS : nowUnix + THREE_DAYS;

    if (postAtUnix < nowUnix) {
        postAtUnix = nowUnix + THREE_DAYS;
    }
}
let collided;
do {
    collided = await SPGW.findOne({ 
        postAtUnix, 
        status: { $nin: ['posted', 'denied', 'ended'] } 
    });
    if (collided) postAtUnix += THREE_DAYS;
} while (collided);

        const spgw = await SPGW.create({
            spgwId: `${userId}_${Date.now()}_granted`,
            discordUserId: userId,
            discordUsername: (await client.users.fetch(userId)).username,
            robloxUserId: 'N/A',
            assetId,
            pingType,
            prize,
            serverInvite: invite,
            winners,
            postAtUnix,
            status: 'pending',
            hasPriority,
            purchaseDate: Date.now(),
            grantedBy: interaction.user.id
        });

        let serverName = spgw.serverInvite;
        try {
            const inviteObj = await client.fetchInvite(spgw.serverInvite);
            serverName = inviteObj.guild?.name || serverName;
        } catch {}

        const queue = await SPGW.find({ status: 'pending' }).sort('postAtUnix');
        const position = queue.findIndex(item => item.spgwId === spgw.spgwId) + 1;
        const robloxInfo = { username: 'N/A (Granted)', createdUnix: null };
        const reviewEmbed = new EmbedBuilder()
            .setTitle('Sponsored Advertisement Pending Review (Staff Granted)')
            .setColor(EMBED_COLOR)
            .setDescription('A new sponsor has been granted by staff and requires review.')
            .addFields(
                {
                    name: 'Roblox Information',
                    value: `Roblox Username: **${robloxInfo.username}**\nGranted By: <@${interaction.user.id}>`,
                    inline: true
                },
                {
                    name: 'Discord Information',
                    value: `Discord User: <@${userId}>\nGranted At: <t:${Math.floor(Date.now() / 1000)}:f>`,
                    inline: true
                },
                {
                    name: 'Advertisement Details',
                    value: `Prize: **${prize}**\nWinners: **${winners}**\nPing Type: \`${PING_TYPE_DISPLAY[pingType]}\`\nScheduled Post Time: <t:${postAtUnix}:f>\nDiscord Invite: **[${serverName}](${invite})**\nQueue Position: **${position}**\nPriority: **${hasPriority ? 'Yes' : 'No'}**\nInstant Post: **${instantPost ? 'Yes' : 'No'}**`
                }
            )
            .setImage(BANNER_URL)
            .setTimestamp();

        const reviewRow = new ActionRowBuilder()
            .addComponents(
                new ButtonBuilder().setCustomId(`accept_spgw_${spgw.spgwId}`).setLabel('Accept').setStyle(ButtonStyle.Success),
                new ButtonBuilder().setCustomId(`deny_spgw_${spgw.spgwId}`).setLabel('Decline').setStyle(ButtonStyle.Danger)
            );

        const reviewChannel = await client.channels.fetch(REVIEW_CHANNEL);
        await reviewChannel.send({ embeds: [reviewEmbed], components: [reviewRow] });
        const logChannel = await client.channels.fetch('1455654757170679808').catch(() => null);
        if (logChannel) {
            const timestampText = new Date().toLocaleString('en-US');
            const logEmbed = new EmbedBuilder()
                .setTitle('Sponsor Granted')
                .setColor(0x57F287)
                .addFields(
                    { name: 'Action', value: 'grant', inline: true },
                    { name: 'Moderator', value: `${interaction.user.tag} (${interaction.user.id})`, inline: true },
                    { name: 'Recipient', value: `<@${userId}> (${userId})`, inline: true },
                    { name: 'Server', value: serverName, inline: true },
                    { name: 'Type', value: PING_TYPE_DISPLAY[pingType], inline: true },
                    { name: 'Priority', value: hasPriority ? 'Yes' : 'No', inline: true },
                    { name: 'Instant Post', value: instantPost ? 'Yes' : 'No', inline: true },
                    { name: 'Queue Position', value: `${position}`, inline: true },
                    { name: 'Scheduled Date', value: `<t:${postAtUnix}:f>`, inline: true }
                )
                .setImage(FOOTER_IMAGE_URL)
                .setFooter({ text: `User ID: ${userId} | ${timestampText}` })
                .setTimestamp();
            await logChannel.send({ embeds: [logEmbed] }).catch(() => null);
        }

        return interaction.editReply({
            content: `Sponsor granted successfully! Sponsor has been sent and is awaiting approval.\n\n- **Server:** ${serverName}\n- **Recipient:** <@${userId}>\n- **Position:** ${position}\n- **Scheduled Date:** <t:${postAtUnix}:f>`
        });

    } catch (err) {
        console.error('Error granting sponsor:', err);
        return interaction.editReply({ content: 'An unexpected error occurred while granting the sponsor.' });
    }
}

if (interaction.isModalSubmit() && interaction.customId === 'custom_donation_submit') {
    await interaction.deferReply({ ephemeral: true });

    let amountInput = interaction.fields.getTextInputValue('donation_amount');
    const price = parseInt(amountInput.replace(/[^0-9]/g, ''));

    if (isNaN(price) || price <= 0) {
        return interaction.editReply({
            content: 'Please enter a valid Robux amount.'
        });
    }

    const productId = '88864222755959';
    const collectibleId = '67d3f97c-e587-4d03-92b8-aeef06ea77b7';

    console.log(`Attempting to update gamepass price to ${price}...`);

    const success = await updateGamepass(price, collectibleId);

    console.log(`Update result: ${success}`);

    if (!success) {
        return interaction.editReply({
            content: 'Failed to update the donation price. Please try again later.'
        });
    }
    await new Promise(resolve => setTimeout(resolve, 2000));

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Custom Donation Ready\n\nYour custom donation of **R$${price}** has been set up successfully!\n\n*Please allow up to a minute to change the donation price.*`
    ));

    container.addSectionComponents(new SectionBuilder()
        .addTextDisplayComponents(new TextDisplayBuilder().setContent(`**Amount: R$${price}**\n-# Click below to complete your donation`))
        .setButtonAccessory(new ButtonBuilder()
            .setLabel('Purchase')
            .setStyle(ButtonStyle.Link)
            .setURL(`https://www.roblox.com/catalog/${productId}`)
        )
    );

    return interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [container]
    });
}

if (interaction.customId && interaction.customId.startsWith('spgw_finalise_')) {
    const pingType = interaction.customId.replace('spgw_finalise_', '');

    const modal = new ModalBuilder()
        .setCustomId(`spgw_modal_${pingType}`)
        .setTitle('Sponsored Advertisement Submission');

    modal.addComponents(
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

    return interaction.showModal(modal);
}

    
    };

    module.exports.handleButton = async (interaction) => {
        if (!interaction.isButton()) return;
        await handleMarketInteraction(interaction);
    };
    module.exports.handleMenu = async (interaction) => {
        if (!(interaction.isStringSelectMenu?.() || interaction.isAnySelectMenu?.())) return;
        await handleMarketInteraction(interaction);
    };
    module.exports.handleModal = async (interaction) => {
        if (!interaction.isModalSubmit()) return;
        await handleMarketInteraction(interaction);
    };
}

async function scheduleSPGWPosting(spgw, testing = false) {
    const delayMs = testing ? 30 * 1000 : (spgw.postAtUnix * 1000 - Date.now());

    if (delayMs <= 0) {
        await postSPGW(spgw);
        return;
    }

    setTimeout(async () => {
        try {
            await postSPGW(spgw);
        } catch (err) {
            console.error(`Failed to post SPGW ${spgw.spgwId}:`, err);
        }
    }, delayMs);
}

async function postSPGW(spgw, testing = false) {
  try {
    if (!marketClient) return;
    const giveawayChannel = await marketClient.channels.fetch(GIVEAWAY_CHANNEL);
    if (!giveawayChannel) return console.error('Giveaway channel not found.');
    const durationMs = testing ? ms('30s') : ms('7d');
    const endDate = Date.now() + durationMs;

    const container = new ContainerBuilder()
    
          const textping = new TextDisplayBuilder()
          .setContent(
            spgw.pingType === "everyone" ? "@everyone" : spgw.pingType === "here" ? "@here" : spgw.pingType === 'noping' ? "." : null
          )
    
          const topText = new TextDisplayBuilder()
          .setContent(
            `# ${spgw.prize}`
          )
          container.addTextDisplayComponents(topText)
    
          const elg = new TextDisplayBuilder()
          .setContent(
            `**To remain eligible for the prize, you must be a member of the server at the time the winner is selected.** Please note that this giveaway is independently hosted and is not sponsored, endorsed, or funded by **Bape.**`
          )
          container.addTextDisplayComponents(elg)
          const mesg = new TextDisplayBuilder()
          .setContent(
            `<:bpresent:1472159744704909393> **Prize:** ${spgw.prize}\n<:bbot:1472158865461219378> **Winners:** ${spgw.winners}\n<:bschedule:1472176312230744085> **Duration:** <t:${Math.floor(endDate / 1000)}:R>\n<:bperson:1472252980634976317> **Participants:** 0 `
          )
          container.addTextDisplayComponents(mesg)
          container.addSeparatorComponents(new SeparatorBuilder())
    
      const butComp = new ButtonBuilder()
        .setCustomId(`giveawayJoin_button`)
        .setLabel('Enter Giveaway')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji("<:Partypopper:1489051757622595624>RSR")
    
    const open = new TextDisplayBuilder()
    .setContent(
      spgw.serverInvite.startsWith('http') ? spgw.serverInvite : `https://discord.gg/${spgw.serverInvite}`
    )
    
    const section = new SectionBuilder()
    .addTextDisplayComponents(open)
    .setButtonAccessory(butComp)
    
    container.addSectionComponents(section)

    const sentMsg = await giveawayChannel.send({
      flags: MessageFlags.IsComponentsV2,
      components: [textping, container]
    });


    if (!sentMsg) return console.error("Failed to send giveaway message.");
    spgw.messageId = sentMsg.id;
    spgw.channelId = giveawayChannel.id;
    spgw.status = 'posted';
    spgw.endDate = endDate; 
    await spgw.save();

        await new GiveawaysModel({
        Guild: giveawayChannel.guild.id,
        Message: sentMsg.id,
        Channel: giveawayChannel.id,
        Prize: spgw.prize,
        endDate,
        HostedBy: spgw.discordUserId,
        Winners: spgw.winners,
        Entries: [],
        Ended: false,
      }).save();

    console.log(`SPGW ${spgw.spgwId} posted successfully.`);
  } catch (err) {
    console.error('Error posting SPGW:', err);
  }
}

let spgwInitialized = false;

 async function initializeSPGWSchedules() {

  console.log('[SPGW] Started Advertisement searching..')

  if (spgwInitialized) return;
  spgwInitialized = true;

    try {
        const approvedAds = await SPGW.find({ status: 'approved' });
        console.log('[SPGW] Started Advertisement searching..')

        for (const ad of approvedAds) {
            await scheduleSPGWPosting(ad);
        }
    } catch (err) {
        console.error('[SPGW] Error initializing SPGW schedules:', err);
    }
}
module.exports = { 
    registerMarketHandlers,
    handleButton: module.exports.handleButton,
    handleMenu: module.exports.handleMenu,
    handleModal: module.exports.handleModal,
    initializeSPGWSchedules, 
    scheduleSPGWPosting,
    postSPGW
};





module.exports.customID = "internal_market_runtime";
module.exports.match = () => false;
module.exports.execute = async () => {};
