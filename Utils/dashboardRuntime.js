    require('dotenv').config();

const RATE_LIMIT_DELAY = 2000; 
const CACHE_TTL_MS = 5 * 60 * 1000; 
let requestQueue = [];
let isProcessing = false;
const robloxCache = new Map();

const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function processQueue() {
    if (isProcessing || requestQueue.length === 0) return;
    isProcessing = true;
    
    const { discordId, guildId, key, resolve, reject } = requestQueue.shift();

    try {
        const cached = robloxCache.get(discordId);
        const now = Date.now();
        if (cached && cached.expiresAt > now) {
            resolve(cached.robloxId);
            isProcessing = false;
            processQueue();
            return;
        }

        const response = await fetch(`https://api.docksys.xyz/api/v1/public/discord-to-roblox?discordId=${discordId}&guildId=1475592701897609419`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${key}`,
                "Content-Type": "application/json"
            }
        });

        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            console.error('Docksys API Error:', data);
            resolve(null);
        } else {
            const data = await response.json();
            if (!data.data || !data.data.robloxId) {
                resolve(null);
            } else {
                robloxCache.set(discordId, {
                    robloxId: data.data.robloxId,
                    expiresAt: now + CACHE_TTL_MS
                });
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

async function getRobloxIds(discordId, guildId, key) {
    return new Promise((resolve, reject) => {
        requestQueue.push({ discordId, guildId, key, resolve, reject });
        processQueue();
    });
}

async function getRobloxInfoFromId(robloxId) {
    try {
        const response = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
        if (!response.ok) return null;
        const data = await response.json();

        const groupId = 563052013;
        const groupResp = await fetch(`https://groups.roblox.com/v1/users/${robloxId}/groups/roles`);
        const groupData = await groupResp.json();
        const inGroup = groupData.data?.some(g => g.group.id === groupId) || false;

        return {
            id: data.id,
            username: data.name,
            displayName: data.displayName,
            createdAt: data.created ? new Date(data.created).toDateString() : 'Unknown',
            profile: `https://www.roblox.com/users/${data.id}/profile`,
            inGroup
        };
    } catch (err) {
        console.error('Error fetching Roblox info:', err);
        return null;
    }
}

    const {
        Client,
        GatewayIntentBits,
        EmbedBuilder,
        ActionRowBuilder,
        ButtonBuilder,
        ButtonStyle,
        StringSelectMenuBuilder,
        StringSelectMenuOptionBuilder,
        PermissionsBitField,
        ChannelType,
        ModalBuilder,
        TextInputBuilder,
        TextInputStyle,
        TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder,
        Message
    } = require('discord.js');

    const fs = require('fs');
    const path = require('path');   

    const TOKEN = process.env.BOT_TOKEN;

    const PANEL_CHANNEL_ID = '1475594301261217863';
    const TICKET_CATEGORY_ID = '1506145174617591988';
    const TRANSCRIPT_CHANNEL_ID = '1506145322076864612';

    const bannerUrl = "https://cdn.discordapp.com/attachments/1465770700328534102/1509214447204302908/Valiant_Designs_Dashbaord.png?ex=6a185cfc&is=6a170b7c&hm=80b42c5edee02222124d42d209cf48be36a78bfaed18260f284aa8808b4ce896&";
    const footerImageUrl = "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&";

    const STAFF_ROLE_IDS = [
        '1476293350842830979',
        '1476293216775966832'
    ];

    module.exports = (client) => {

    client.once('ready', () => {
        console.log(`logged in as ${client.user.tag}`);
    });

    function isStaff(member) {
        return member.roles.cache.some(role => STAFF_ROLE_IDS.includes(role.id));
    }

    const mongoose = require('mongoose');
    const { isOnCooldown } = require('../Utils/interactionCooldown');
const { DesignerApplication, SupportApplication } = require('../Database/Models/application');

    client.on('messageCreate', async (message) => {
        if (message.author.bot) return;
        if (message.content !== '-senddashboard') return;
        if (!message.member || !isStaff(message.member)) return;

        const channel = await client.channels.fetch(PANEL_CHANNEL_ID).catch(() => null);
        if (!channel) return;

    const container = new ContainerBuilder()

        const mainImage = new MediaGalleryBuilder()
        .addItems([
            {
                media: {
                    url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
                }
            }
        ])
container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
            }
        }
    ])
);
        container.addSeparatorComponents(new SeparatorBuilder())

const text = new TextDisplayBuilder().setContent(
    '## Our Dashboard\n\nWelcome to **Valiant Design`s**. You are now viewing our **Dashboard.** To apply as a designer, click the "Apply" button. If you`d like to contact support, click the "Support" button. We hope you have a **Great** experience here at Valiant.'
);

container
.addTextDisplayComponents(text);
container.addSeparatorComponents(new SeparatorBuilder())

menu = new StringSelectMenuBuilder()
    .setCustomId('view_the_guideline')
    .setPlaceholder('Index..')
    .addOptions(
        new StringSelectMenuOptionBuilder()
            .setLabel('Our Mission')
            .setDescription('Learn about Valiant\'s mission and past.')
            .setValue('mission')
            .setEmoji('<:Valiant:1517417783648845936>'),

        new StringSelectMenuOptionBuilder()
            .setLabel('Guidelines')
            .setDescription('View our guidelines & agreements.')
            .setValue('guidelines')
            .setEmoji('<:Book:1480740520232878081>')
    );

    const menuRow = new ActionRowBuilder().addComponents(menu);
container.addActionRowComponents(menuRow);

const secondaryImage = new MediaGalleryBuilder().addItems([
  {
    media: {
      url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&"
    }
  }
]);

container.addMediaGalleryComponents(secondaryImage);

const separator = new SeparatorBuilder();
container.addSeparatorComponents(separator);

const buttonRow = new ActionRowBuilder().addComponents(
  new ButtonBuilder()
    .setStyle(ButtonStyle.Primary)
    .setCustomId('help_button')
    .setLabel('Help')
    .setEmoji('<:Plane:1452693627573899275>'),

  new ButtonBuilder()
    .setStyle(ButtonStyle.Link)
    .setURL('https://www.roblox.com/communities/13097888/Bape-DZN#!/about')
    .setLabel('Roblox Group'),

  new ButtonBuilder()
    .setStyle(ButtonStyle.Secondary)
    .setCustomId('website')
    .setDisabled(true)
    .setLabel('Website'),

  new ButtonBuilder()
    .setStyle(ButtonStyle.Secondary)
    .setCustomId('application_button')
    .setLabel('Apply')
    .setEmoji('<:MemberSupport:1481024048728248573>')
);

container.addActionRowComponents(buttonRow);

for (const component of container.components) {
    try {
        component.toJSON();
        console.log("OK:", component.constructor.name);
    } catch (err) {
        console.error("FAILED:", component.constructor.name);
        console.error(component);
        console.error(err);
    }
}
for (const component of container.components) {
    try {
        console.log("Testing:", component.constructor.name);
        console.dir(component.toJSON(), { depth: null });
        console.log("OK:", component.constructor.name);
    } catch (err) {
        console.error("FAILED:", component.constructor.name);
        console.dir(component, { depth: null });
        console.error(err);
        break;
    }
}
await channel.send({
  flags: MessageFlags.IsComponentsV2,
  components: [container]
});
    const handleDashboardInteractionPrimary = async (interaction) => {

        if (interaction.isButton()) {
            const cd = isOnCooldown({ scope: `dashboard:${interaction.customId}`, id: interaction.user.id, cooldownMs: 3000 });
            if (cd.active) {
                return interaction.reply({ content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`, ephemeral: true });
            }
        }

        console.log('=== INTERACTION RECEIVED ===');
    console.log('Type:', interaction.type);
    console.log('CustomId:', interaction.customId);
    console.log('Is Button:', interaction.isButton());
    console.log('===========================');

if (interaction.isButton() && interaction.customId === 'application_button') {
    try {
        const menu = new StringSelectMenuBuilder()
            .setCustomId('application_type_select')
            .setPlaceholder('Select Application')
            .addOptions(
                { label: 'Creative Team Application', value: 'designer', emoji: `<:Pallete:1489429227358130276>`, description: 'Apply to be apart of our Creative Team!' },
                { label: 'Support Team Application', value: 'support', emoji: `<:MemberSupport:1481024048728248573>`, description: 'Apply to be apart of our Support Team!' }
            );

        await interaction.reply({
            content: `Either apply to be a __Designer__ **or** a member of __our Support Team__.`,
            ephemeral: true,
            components: [new ActionRowBuilder().addComponents(menu)]
        });
        
        return; 
        
    } catch (error) {
        console.error('Error in application_button handler:', error);
        return; 
    }
}

    if (interaction.isStringSelectMenu() && interaction.customId === 'application_type_select') {

        try {
            console.log('APPLICATION TYPE SELECT TRIGGERED');
            const user = interaction.user;
            const type = interaction.values[0];

            console.log(`Application type selected: ${type} by ${user.tag}`);
            const { isOnCooldown } = require('../Utils/interactionCooldown');
            const cd = isOnCooldown({ scope: 'application_submit', id: user.id, cooldownMs: 60 * 60 * 1000 });
            if (cd.active) {
                const minutesLeft = Math.ceil(cd.remainingMs / 60000);
                return interaction.reply({
                    content: `You can only submit one application per hour. Please try again in **${minutesLeft} minute(s)**.`,
                    ephemeral: true
                });
            }

            if (type === 'designer') {
                await sendDesignerApplication(user);
            } else if (type === 'support') {
                await sendSupportFields(user);
            }

            await interaction.reply({
                content: `You have selected the **${type === 'designer' ? 'Designer' : 'Support Team'}** application - check your DMs.`,
                ephemeral: true
            });

            return;
        } catch (error) {
            console.error('Error in application_type_select handler:', error);
            console.error('Error stack:', error.stack);
            
            if (interaction.deferred && !interaction.replied) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your application. Please try again or contact staff.' 
                }).catch(err => console.error('Failed to send error message:', err));
            } else if (!interaction.replied && !interaction.deferred) {
                await interaction.reply({ 
                    content: 'An error occurred while processing your application. Please try again or contact staff.', 
                    ephemeral: true 
                }).catch(err => console.error('Failed to send error message:', err));
            }
        }
    }

    if (
    interaction.isStringSelectMenu() &&
    interaction.customId === 'view_the_guideline'
     ) {
    const value = interaction.values[0];

        if (value === 'guidelines') {

            const container1 = new ContainerBuilder()

            const other = new MediaGalleryBuilder()
            .addItems([
                {
                    media: {
                        url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214447204302908/Valiant_Designs_Dashbaord.png?ex=6a185cfc&is=6a170b7c&hm=80b42c5edee02222124d42d209cf48be36a78bfaed18260f284aa8808b4ce896&"
                    }
                }
            ])
            container1.addMediaGalleryComponents(other)

            container1.addSeparatorComponents(new SeparatorBuilder())

            const text1 = new TextDisplayBuilder()
            .setContent(
                `## Rules and Regulations\n\n<:bbot:1472158865461219378> **Respect**\n*Always treat other community members with respect. Interact as you would want to be treated yourself.*\n\n<:bbell:1472176284644671591> **Language**\n*Avoid excessive profanity, including racial slurs. Offensive language may result in penalties.*\n\n<:bclipboard:1472161248706695188> **Terms of Services**\n*Adherance to Discord's [terms](https://discord.com/terms) & [guidelines](https://discord.com/guidelines) is necessary to avoid punishment. Mandatory rule.*\n\n<:binfocircle:1472160500937789620> **Common Sense**\n*Even if a rule may not be listed, it doesn't mean you can just go and break any rule not listed. Common sense applies.*`
            )
            container1.addTextDisplayComponents(text1)

            const separator1 = new SeparatorBuilder()
            container1.addSeparatorComponents(separator1)

            const footing = new MediaGalleryBuilder()
            .addItems([
                {
                    media: {
                        url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&"
                    }
                }
            ])
            container1.addMediaGalleryComponents(footing)


            return interaction.reply({ flags: MessageFlags.IsComponentsV2, components: [container1], ephemeral: true });
        } 

        else if (value === 'mission') {

            const container1 = new ContainerBuilder()

            const other = new MediaGalleryBuilder()
            .addItems([
                {
                    media: {
                        url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214447204302908/Valiant_Designs_Dashbaord.png?ex=6a185cfc&is=6a170b7c&hm=80b42c5edee02222124d42d209cf48be36a78bfaed18260f284aa8808b4ce896&"
                    }
                }
            ])
            container1.addMediaGalleryComponents(other)

            container1.addSeparatorComponents(new SeparatorBuilder())

            const text1 = new TextDisplayBuilder()
            .setContent(
                `Welcome to .valiant! This dashboard helps you navigate the server and explore our fast, high-quality packages and premium designs for all your projects. Inspired by its original success in design communities, where it reached over 1,000 members 1-2 years ago, .valiant continues the legacy of creativity and excellence, delivering immersive, professional-quality resources for every member.\n\n` +
                `<:bschedule:1472176312230744085> **What is the history of Valiant?**\n` +
                `Valiant was founded by dexi222 back in 2023/2024. They gained their popularity quite fast in the upcoming weeks and months of Valiant being made. It had its tops at ~1,000 members when Valiant was shutdown for unknown reasons.\n\n` +
                `Since it's shutdown, Valiant has been re-founded by <@1186624965924102195> and is gaining popularity as fast as it had later on gained popularity. Valiant is now primarily focused on, better ownership, better staff teams, higher quality packages, more advanced systems and more designers are forthcoming.`
            )
            container1.addTextDisplayComponents(text1)

            const separator1 = new SeparatorBuilder()
            container1.addSeparatorComponents(separator1)

            const footing = new MediaGalleryBuilder()
            .addItems([
                {
                    media: {
                        url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&"
                    }
                }
            ])
            container1.addMediaGalleryComponents(footing)


            return interaction.reply({ flags: MessageFlags.IsComponentsV2, components: [container1], ephemeral: true });
        } 
    } if (interaction.customId === 'app_designer_fields') {

    const app = await DesignerApplication.findOne({ 
        discordUserId: interaction.user.id,
        status: 'in_progress'
    }); 
    
    if (!app) {
        return interaction.reply({ content: 'Application not found. Please restart.', ephemeral: true });
    }
    app.designerFields = interaction.values;
    await app.save();

    const DOCKSYS_KEY = process.env.DOCK_API;
    const guildId = '1475592701897609419';
    const discordId = interaction.user.id;

    await interaction.deferReply({ ephemeral: true });

    const robloxId = await getRobloxIds(discordId, guildId, DOCKSYS_KEY);
    if (!robloxId) {
        return interaction.editReply({
            content: "You must link your Roblox account to Discord first, please verify in .valiant, in the #verification channel.",
            ephemeral: true
        });
    }

    const robloxInfo = await getRobloxInfoFromId(robloxId);
    if (!robloxInfo) return interaction.editReply({ content: 'Failed to fetch Roblox info.' });
    app.robloxUserId = robloxInfo.id.toString();
    app.robloxUsername = robloxInfo.username;
    app.robloxProfileUrl = robloxInfo.profile;
    app.robloxAccountCreated = robloxInfo.createdAt;
    app.inValiantGroup = robloxInfo.inGroup;
    await app.save();

    const embed = new EmbedBuilder()
        .setTitle('Roblox Username Group Confirmation')
        .setColor(0xf6ffa2)
        .setDescription('Your Roblox account information is listed below. You can only continue if you are in the Valiant group.')
        .addFields(
            { name: 'Roblox Username', value: `[${robloxInfo.username}](${robloxInfo.profile})` },
            { name: 'Username ID', value: `${robloxInfo.id}` },
            { name: 'Account Created At', value: robloxInfo.createdAt },
            { name: 'Group Status', value: robloxInfo.inGroup ? 'Member is apart of Valiant' : 'Member is not apart of Valiant' }
        )
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&");

    const row = new ActionRowBuilder().addComponents(
        robloxInfo.inGroup
            ? new ButtonBuilder()
                .setCustomId('roblox_confirm_yes')
                .setLabel('Yes, this information is correct')
                .setStyle(ButtonStyle.Success)
            : new ButtonBuilder()
                .setCustomId('roblox_recheck')
                .setLabel('Recheck')
                .setStyle(ButtonStyle.Primary),
        
        new ButtonBuilder()
            .setLabel('Roblox Group')
            .setStyle(ButtonStyle.Link)
            .setURL('https://www.roblox.com/communities/563052013/Valiant-Design#!/about')
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
    return;
    
}

    if (interaction.isButton() && interaction.customId === 'help_button') {
    const modal = new ModalBuilder()
        .setCustomId('help_reason_modal')
        .setTitle('Create Support Ticket');

    const reasonInput = new TextInputBuilder()
        .setCustomId('ticket_reason')
        .setLabel('Reason')
        .setPlaceholder('Describe your issue or request')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    const row = new ActionRowBuilder().addComponents(reasonInput);
    modal.addComponents(row);

    return interaction.showModal(modal);
    } if (interaction.isModalSubmit() && interaction.customId === 'help_reason_modal') {

    await interaction.deferReply({ ephemeral: true });

    const container2 = new ContainerBuilder()

    container2.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `<a:loading:1466908934618091561> Please wait while we create your support ticket..`
    ))

    container2.addSeparatorComponents(new SeparatorBuilder())
    container2.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
            }
        }
    ]))

    await interaction.editReply({ flags: MessageFlags.IsComponentsV2, components: [container2] });

    const guild = interaction.guild;
    const user = interaction.user;
    const reason = interaction.fields.getTextInputValue('ticket_reason');

    const channelName = `help-${user.username}`.toLowerCase();
    const channel = await guild.channels.create({
        name: channelName,
        type: ChannelType.GuildText,
        parent: TICKET_CATEGORY_ID,
        topic: `REASON:${reason}`,
    });

    await channel.lockPermissions();
    await channel.permissionOverwrites.create(user.id, {
        ViewChannel: true,
        SendMessages: true
    });
    const DOCKSYS_KEY = process.env.DOCK_API;
    const robloxId = await getRobloxIds(user.id, guild.id, DOCKSYS_KEY);
    const robloxInfo = robloxId ? await getRobloxInfoFromId(robloxId) : null;

    const robloxDisplay = robloxInfo 
        ? `[${robloxInfo.username}](${robloxInfo.profile})` 
        : "Not Linked / Not Found";
    const robloxCreated = robloxInfo ? robloxInfo.createdAt : "Unknown";

    const container = new ContainerBuilder();
    const pping = new TextDisplayBuilder()
        .setContent(`<@${user.id}> | <@&1455538269474521150>`);
    container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214447204302908/Valiant_Designs_Dashbaord.png?ex=6a185cfc&is=6a170b7c&hm=80b42c5edee02222124d42d209cf48be36a78bfaed18260f284aa8808b4ce896&" } }])
    );
    const text = new TextDisplayBuilder()
        .setContent(
            `## Thank you for contacting Valiant\n\nA member of our team will be with you shortly. In the meantime, please provide as much detail as possible about your issue. We kindly ask that you remain patient and avoid pinging staff members while you wait.\n## User Information\n<:barrow:1472193688297017385> **Roblox Profile:** ${robloxDisplay}\n<:barrow:1472193688297017385> **Account Created:** ${robloxCreated}\n\n**Inquiry:**\n${reason}`
        );
    container.addTextDisplayComponents(text);

    container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a363487&is=6a34e307&hm=9cb94347505bb1f83a7a86fd3ba5373907424a4607abcae89c4901c590a7821b&"
            }
        }
    ])
); 
    container.addSeparatorComponents(new SeparatorBuilder());
    container.addActionRowComponents(row =>
        row.addComponents(
            new ButtonBuilder()
                .setCustomId('support_close')
                .setLabel('Close')
                .setStyle(ButtonStyle.Secondary)
        )
    );

    await channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [pping, container]
    });

    const container1 = new ContainerBuilder()

    container1.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `Your support ticket has successfully been created: ${channel}`
    ))

    container1.addSeparatorComponents(new SeparatorBuilder())

    container1.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
            }
        }
    ]))
    return interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [container1]
    });
}



    function parseTopic(topic = "") {
        const obj = {};

        for (const part of topic.split("|")) {
            const [key, ...rest] = part.split(":");
            obj[key] = rest.join(":");
        }

        return obj;
    }

   if (interaction.isButton() && interaction.customId === 'support_close') {
    const modal = new ModalBuilder()
        .setCustomId('close_reason_modal')
        .setTitle('Close Ticket Submission');

    const reasonInput = new TextInputBuilder()
        .setCustomId('close_reason')
        .setLabel('Reason To Close')
        .setPlaceholder('Resolved')
        .setStyle(TextInputStyle.Paragraph)
        .setRequired(true);

    modal.addComponents(new ActionRowBuilder().addComponents(reasonInput));
    return interaction.showModal(modal);
}

if (interaction.isModalSubmit() && interaction.customId === 'close_reason_modal') {
    const reason = interaction.fields.getTextInputValue('close_reason');
    const channel = interaction.channel;

    const container = new ContainerBuilder();
    container.addTextDisplayComponents(
        new TextDisplayBuilder()
            .setContent(`## Has your issue been resolved?\nThis ticket will be closed if the "Confirm" button has been pressed. A transcript will then be uploaded.\n\n**Reason Provided:**\n${reason}`)
    );
    container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([
            {
                media: {
                    url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
                }
            }
        ])
    );
    container.addSeparatorComponents(new SeparatorBuilder());
    container.addActionRowComponents(row =>
        row.addComponents(
            new ButtonBuilder()
                .setCustomId('confirm_close_ticket')
                .setLabel('Confirm')
                .setStyle(ButtonStyle.Primary),
            new ButtonBuilder()
                .setCustomId('cancel_close_ticket')
                .setLabel('Cancel')
                .setStyle(ButtonStyle.Secondary)
        )
    );

    await interaction.reply({
        flags: MessageFlags.IsComponentsV2,
        components: [container]
    });
}
if (interaction.isButton()) {
    if (interaction.customId === 'confirm_close_ticket') {
        await interaction.reply({ content: 'Closing ticket and generating transcript...', ephemeral: true });
        const messages = await interaction.channel.messages.fetch({ limit: 100 });
        const formattedMessages = messages
            .reverse()
            .map(m => {
                const time = new Date(m.createdTimestamp).toLocaleString();
                const content = m.content || '[No text content]';
                return `<div class="message"><span class="time">[${time}]</span> <span class="author">${m.author.tag}</span>: <span class="content">${content}</span></div>`;
            })
            .join('');

        const html = `<!DOCTYPE html><html><head><style>body { background: #2c2f33; color: #dcddde; font-family: Arial; padding: 20px; } .author { color: #57f287; font-weight: bold; }</style></head><body><h1>Transcript for #${interaction.channel.name}</h1>${formattedMessages}</body></html>`;
        
        const fileName = `transcript-${interaction.channel.id}.html`;
        const filePath = path.join(__dirname, fileName);
        fs.writeFileSync(filePath, html);

        const logChannel = await client.channels.fetch(TRANSCRIPT_CHANNEL_ID).catch(() => null);
        if (logChannel) {
            await logChannel.send({ content: `Transcript for ${interaction.channel.name}`, files: [filePath] });
        }
        fs.unlinkSync(filePath);
        await interaction.channel.delete().catch(() => null);
    }

    if (interaction.customId === 'cancel_close_ticket') {
        await interaction.message.delete().catch(() => null);
        await interaction.reply({ content: 'Ticket closure cancelled.', ephemeral: true });
    }
}

     if (interaction.isButton() && interaction.customId === 'roblox_confirm_yes') {
    const app = await DesignerApplication.findOne({ 
        discordUserId: interaction.user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return interaction.reply({ content: 'Application not found. Please restart.', ephemeral: true });
    }

    await interaction.deferUpdate();

    const confirmedEmbed = new EmbedBuilder()
        .setColor(0xf6ffa2)
        .setTitle('Roblox Account Confirmed')
        .setDescription('Your Roblox account has been verified! Let\'s continue with your application process.')
        .setThumbnail(app.robloxProfileUrl)
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    await interaction.editReply({ embeds: [confirmedEmbed], components: [] });
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    await askNextQuestions(interaction.user);
    return;
    
} else if (interaction.isButton() && interaction.customId === 'roblox_recheck') {
    const app = await DesignerApplication.findOne({ 
        discordUserId: interaction.user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return interaction.reply({ content: 'Application not found. Please restart.', ephemeral: true });
    }

    const DOCKSYS_KEY = process.env.DOCK_API;
    const guildId = '1475592701897609419';
    const discordId = interaction.user.id;

    await interaction.deferUpdate();

    const robloxId = await getRobloxIds(discordId, guildId, DOCKSYS_KEY);
    if (!robloxId) {
        return interaction.followUp({ content: 'Failed to recheck. Make sure your Roblox account is linked.', ephemeral: false });
    }

    const robloxInfo = await getRobloxInfoFromId(robloxId);
    if (!robloxInfo) return interaction.followUp({ content: 'Failed to fetch Roblox info after recheck.', ephemeral: false });
    app.robloxUserId = robloxInfo.id.toString();
    app.robloxUsername = robloxInfo.username;
    app.robloxProfileUrl = robloxInfo.profile;
    app.robloxAccountCreated = robloxInfo.createdAt;
    app.inValiantGroup = robloxInfo.inGroup;
    await app.save();

    const embed = new EmbedBuilder()
        .setTitle('Roblox Username Group Confirmation')
        .setColor(0xf6ffa2)
        .setDescription('Your Roblox account information is listed below. You can only continue if you are in the Valiant group.')
        .addFields(
            { name: 'Roblox Username', value: `[${robloxInfo.username}](${robloxInfo.profile})` },
            { name: 'Username ID', value: `${robloxInfo.id}` },
            { name: 'Account Created At', value: robloxInfo.createdAt },
            { name: 'Group Status', value: robloxInfo.inGroup ? 'Member is apart of Valiant' : 'Member is not apart of Valiant' }
        )
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    const row = new ActionRowBuilder().addComponents(
        robloxInfo.inGroup
            ? new ButtonBuilder()
                .setCustomId('roblox_confirm_yes')
                .setLabel('Yes, this information is correct')
                .setStyle(ButtonStyle.Success)
            : new ButtonBuilder()
                .setCustomId('roblox_recheck')
                .setLabel('Recheck')
                .setStyle(ButtonStyle.Primary)
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
    return;
}

    if (!interaction.isButton() && !interaction.isModalSubmit()) return;

    const staffMember = interaction.user;
    const container = interaction.message.components[0]; 
    const thread = interaction.message.thread;

    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }

    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;

    if (interaction.isButton() && interaction.customId === 'application_accept') {
        const modal = new ModalBuilder()
            .setCustomId('accept_modal')
            .setTitle('Application Accepted - Staff Notes (Optional)')
            .addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder()
                        .setCustomId('accept_notes')
                        .setLabel('Staff Notes')
                        .setStyle(TextInputStyle.Paragraph)
                        .setPlaceholder('Optional notes for the applicant.')
                        .setRequired(false)
                )
            );
        return interaction.showModal(modal);
    }

if (interaction.isModalSubmit() && interaction.customId === 'accept_modal') {
 
    await interaction.deferUpdate();

    const staffMember = interaction.user;
    const thread = interaction.message?.thread;
    
    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }
    
    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;
    const app = await DesignerApplication.findOne({ 
        discordUserId: userId,
        status: 'pending'
    });
    
    if (!member || !app) {
        return interaction.followUp({ 
            content: 'User or application data not found.', 
            ephemeral: true 
        });
    }

    const notes = interaction.fields.getTextInputValue('accept_notes');
    app.status = 'accepted';
    app.reviewedBy = staffMember.id;
    app.reviewNotes = notes;
    app.reviewedAt = new Date();
    await app.save();

    await member.roles.add([
        '1455542612621791447',
        '1455542224627699835',
        '1455542223180533761',
        '1455537033849344142'
    ]);

    const fieldRoleMap = {
        Clothing: '1455543100939305193',
        Livery: '1476296842336538826',
        Graphics: '1487971968484507758',
        Discord: '1476296810023747584',
        "Bot Development": '1509217500280127660',
        Photography: '1476296893666426890'
    };
    const rolesToAdd = app.designerFields.map(f => fieldRoleMap[f]).filter(Boolean);
    await member.roles.add(rolesToAdd);

    const con = new ContainerBuilder();
     
    con.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        '## Creative Team Application has been Accepted\n\nCongratulations! Your creative team application has been accepted! You will start a 1.5 week trial where your activity will be monitored. If you have any questions, you may ask a High Ranking Member!\n\n' + (notes ? `**Staff Notes:** ${notes}` : '')
    ));

    con.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
            }
        }
    ]));

    await member.send({
        flags: MessageFlags.IsComponentsV2,
        components: [con]
    }).catch(() => null);

    const updatedComponents = interaction.message.components.map(root =>
        traverseAndReplace(root, node => {
            if (node?.data?.type === 1) {
                return new ActionRowBuilder().addComponents(
                    node.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
                );
            }
            return node;
        })
    );

    function traverseAndReplace(node, replacer) {
        const replaced = replacer(node);
        if (replaced !== node) return replaced;
        if (Array.isArray(node?.components)) node.components = node.components.map(c => traverseAndReplace(c, replacer));
        return node;
    }

    await interaction.message.edit({
        components: updatedComponents,
        flags: MessageFlags.IsComponentsV2
    });

    if (thread) {
        await thread.send(`**<@${member.id}>**'s application has been **accepted** by **${staffMember.tag}**.`);
        await thread.setLocked(true, 'Application reviewed');
    }
}

if (interaction.isModalSubmit() && interaction.customId === 'deny_modal') {
    const staffMember = interaction.user;
    const thread = interaction.message?.thread;
    
    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }
    
    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;
    const app = await DesignerApplication.findOne({ 
        discordUserId: userId,
        status: 'pending'
    });
    
    if (!member || !app) {
        return interaction.reply({ content: 'User or application data not found.', ephemeral: true });
    }
    
    const denyReason = interaction.fields.getTextInputValue('deny_reason');
    app.status = 'denied';
    app.reviewedBy = staffMember.id;
    app.denialReason = denyReason;
    app.reviewedAt = new Date();
    await app.save();

    const con = new ContainerBuilder()
     
     con.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Creative Team Application has been Denied\n\nUnfortunately, your application has been denied. We look forward to you trying again in the future.\n\n**Reason:** \`\`\`txt\n${denyReason}\n\`\`\``
     ))

     con.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
            }
        }
     ]))

    await member.send({
        flags: MessageFlags.IsComponentsV2,
        components: [con]
    }).catch(() => null);

    const updatedComponents = interaction.message.components.map(root =>
        traverseAndReplace(root, node => {
            if (node?.data?.type === 1) {
                return new ActionRowBuilder().addComponents(
                    node.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
                );
            }
            return node;
        })
    );

    function traverseAndReplace(node, replacer) {
        const replaced = replacer(node);
        if (replaced !== node) return replaced;
        if (Array.isArray(node?.components)) node.components = node.components.map(c => traverseAndReplace(c, replacer));
        return node;
    }

    await interaction.update({ components: updatedComponents });

    if (thread) {
        await thread.send(`**<@${member.id}>**'s application has been **denied** by **${staffMember.tag}** for the reason: *${denyReason}*`);
        await thread.setLocked(true, 'Application reviewed');
    }
}

    };

    const handleDashboardInteractionSecondary = async (interaction) => {
        if (!interaction.isButton() && !interaction.isModalSubmit()) return;

    const staffMember = interaction.user;
    const thread = interaction.message.thread;

    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }

    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;

    if (interaction.isButton() && interaction.customId === 'support_application_accept') {

        const modal = new ModalBuilder()
            .setCustomId('support_accept_modal')
            .setTitle('Staff Notes')
            .addComponents(
                new ActionRowBuilder().addComponents(
                    new TextInputBuilder()
                        .setCustomId('support_accept_notes')
                        .setLabel('Staff Notes')
                        .setStyle(TextInputStyle.Paragraph)
                        .setPlaceholder('Optional notes for the applicant.')
                        .setRequired(false)
                )
            );
        return interaction.showModal(modal);
    }

if (interaction.isModalSubmit() && interaction.customId === 'support_accept_modal') {
    await interaction.deferUpdate({ ephemeral: true });
    
    const staffMember = interaction.user;
    const thread = interaction.message?.thread;
    
    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }
    
    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;
    
    const app = await SupportApplication.findOne({ 
        discordUserId: userId,
        status: 'pending'
    });
    
    if (!member || !app) {
        return interaction.followUp({ 
            content: 'User or application data not found.', 
            ephemeral: true 
        });
    }

    const updatedComponents = interaction.message.components.map(root =>
        traverseAndReplace(root, node => {
            if (node?.data?.type === 1) {
                return new ActionRowBuilder().addComponents(
                    node.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
                );
            }
            return node;
        })
    );

    function traverseAndReplace(node, replacer) {
        const replaced = replacer(node);
        if (replaced !== node) return replaced;
        if (Array.isArray(node?.components)) node.components = node.components.map(c => traverseAndReplace(c, replacer));
        return node;
    }

    await interaction.message.edit({
        components: updatedComponents,
        flags: MessageFlags.IsComponentsV2
    });
}

if (interaction.isModalSubmit() && interaction.customId === 'support_deny_modal') {
    const staffMember = interaction.user;
    const thread = interaction.message?.thread;
    
    let userId = null;
    if (thread) {
        const match = thread.name.match(/<@!?(\d+)>/);
        userId = match ? match[1] : null;
    }
    
    const member = userId ? await interaction.guild.members.fetch(userId).catch(() => null) : null;
    const app = await SupportApplication.findOne({ 
        discordUserId: userId,
        status: 'pending'
    });
    
    if (!member || !app) {
        return interaction.reply({ content: 'User or application data not found.', ephemeral: true });
    }
    
    const denyReason = interaction.fields.getTextInputValue('support_deny_reason');
    app.status = 'denied';
    app.reviewedBy = staffMember.id;
    app.denialReason = denyReason;
    app.reviewedAt = new Date();
    await app.save();
    console.log('Support application denied in database');


        const con = new ContainerBuilder()

        con.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        '## Support Team Application has been Denied\n\nUnfortunately, your application has been denied. We encourage you to try again in the future.\n\n**Reason:** \`\`\`txt\n${denyReason}\n\`\`\`'
     ))

     con.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"
            }
        }
     ]))

    await member.send({
        flags: MessageFlags.IsComponentsV2,
        components: [con]
    }).catch(() => null);

    const updatedComponents = interaction.message.components.map(root =>
        traverseAndReplace(root, node => {
            if (node?.data?.type === 1) {
                return new ActionRowBuilder().addComponents(
                    node.components.map(btn => ButtonBuilder.from(btn).setDisabled(true))
                );
            }
            return node;
        })
    );

    function traverseAndReplace(node, replacer) {
        const replaced = replacer(node);
        if (replaced !== node) return replaced;
        if (Array.isArray(node?.components)) node.components = node.components.map(c => traverseAndReplace(c, replacer));
        return node;
    }

    await interaction.update({ components: updatedComponents });

    if (thread) {
        await thread.send(`**<@${member.id}>**'s application has been **denied** by **${staffMember.tag}** for the reason: *${denyReason}*`);
        await thread.setLocked(true, 'Support Application reviewed');
    }
}

if (interaction.isButton() && interaction.customId === 'roblox_confirm_yes_support') {
    const app = await SupportApplication.findOne({ 
        discordUserId: interaction.user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return interaction.reply({ content: 'Application not found. Please restart.', ephemeral: true });
    }

    await interaction.deferUpdate(); 

    const confirmedEmbed = new EmbedBuilder()
        .setColor(0xf6ffa2)
        .setTitle('Roblox Account Confirmed')
        .setDescription('Your Roblox account has been verified! Let\'s continue with your application process.')
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&"); 

    await interaction.editReply({ embeds: [confirmedEmbed], components: [] });

    await new Promise(resolve => setTimeout(resolve, 1000));

    await askSupportQuestions(interaction.user);
    return;
}

else if (interaction.isButton() && interaction.customId === 'roblox_recheck_support') {
    const app = await SupportApplication.findOne({ 
        discordUserId: interaction.user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return interaction.reply({ content: 'Application not found. Please restart.', ephemeral: true });
    }

    await interaction.deferUpdate();

    const DOCKSYS_KEY = process.env.DOCK_API;
    const guildId = '1475592701897609419';
    const discordId = interaction.user.id;

    const robloxId = await getRobloxIds(discordId, guildId, DOCKSYS_KEY);
    if (!robloxId) {
        return interaction.followUp({ content: 'Failed to recheck. Make sure your Roblox account is linked.', ephemeral: false });
    }

    const robloxInfo = await getRobloxInfoFromId(robloxId);
    if (!robloxInfo) {
        return interaction.followUp({ content: 'Failed to fetch Roblox info after recheck.', ephemeral: false });
    }
    app.robloxUserId = robloxInfo.id.toString();
    app.robloxUsername = robloxInfo.username;
    app.robloxProfileUrl = robloxInfo.profile;
    app.robloxAccountCreated = robloxInfo.createdAt;
    app.inValiantGroup = robloxInfo.inGroup;
    await app.save();

    const embed = new EmbedBuilder()
        .setTitle('Roblox Username Group Confirmation')
        .setColor(0xf6ffa2)
        .setDescription('Your Roblox account information is listed below. You can only continue if you are in the Bape group.')
        .addFields(
            { name: 'Roblox Username', value: `[${robloxInfo.username}](${robloxInfo.profile})` },
            { name: 'Username ID', value: `${robloxInfo.id}` },
            { name: 'Account Created At', value: robloxInfo.createdAt },
            { name: 'Group Status', value: robloxInfo.inGroup ? 'Member is part of Bape' : 'Member is not part of Bape' }
        )
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    const row = new ActionRowBuilder().addComponents(
        robloxInfo.inGroup
            ? new ButtonBuilder()
                .setCustomId('roblox_confirm_yes_support')
                .setLabel('Yes, this information is correct')
                .setStyle(ButtonStyle.Success)
            : new ButtonBuilder()
                .setCustomId('roblox_recheck_support')
                .setLabel('Recheck')
                .setStyle(ButtonStyle.Primary)
    );

    await interaction.editReply({ embeds: [embed], components: [row] });
    return;
}
    };

module.exports.handleButton = async (interaction) => {
    if (!interaction.isButton()) return;
    await handleDashboardInteractionPrimary(interaction);
    if (interaction.replied || interaction.deferred) return;
    await handleDashboardInteractionSecondary(interaction);
};

module.exports.handleMenu = async (interaction) => {
    if (!(interaction.isStringSelectMenu?.() || interaction.isAnySelectMenu?.())) return;
    await handleDashboardInteractionPrimary(interaction);
    if (interaction.replied || interaction.deferred) return;
    await handleDashboardInteractionSecondary(interaction);
};

module.exports.handleModal = async (interaction) => {
    if (!interaction.isModalSubmit()) return;
    await handleDashboardInteractionPrimary(interaction);
    if (interaction.replied || interaction.deferred) return;
    await handleDashboardInteractionSecondary(interaction);
};
    
const color = '#f6ffa2';
const STAFF_CHANNEL_ID = '1456267823419490314';

async function sendDesignerApplication(user) {
    const dmChannel = await user.createDM();

    const confirmationEmbed = new EmbedBuilder()
        .setColor(color)
        .setTitle('Thank you for sharing an interest in our Creative Team')
        .setDescription("We're thrilled to see your enthusiasm for joining our talented creative team! To move forward, please fill out the screening form below. This is your chance to demonstrate your creativity, attention to detail, and the ways in which your skills align with the vision of .valiant. We can't wait to review your application and discover the potential you offer!")
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    const yesButton = new ButtonBuilder()
        .setCustomId('yes_application')
        .setLabel('Start Application')
        .setEmoji('<:ArrowRight3:1480740506228097046>')
        .setStyle(ButtonStyle.Secondary);

    const noButton = new ButtonBuilder()
        .setCustomId('no_application')
        .setLabel('Cancel Application')
        .setEmoji('<:CrossS:1480741457751965849>')
        .setStyle(ButtonStyle.Danger);

    const disabledYes = new ButtonBuilder()
        .setCustomId('yes_app')
        .setLabel('Start Application')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('<:ArrowRight3:1480740506228097046>')
        .setDisabled(true);

    const disabledNo = new ButtonBuilder()
        .setCustomId('no_app')
        .setLabel('Cancel Application')
        .setEmoji('<:CrossS:1480741457751965849>')
        .setStyle(ButtonStyle.Danger)
        .setDisabled(true);

    const row = new ActionRowBuilder().addComponents(yesButton, noButton);
    const disabledRow = new ActionRowBuilder().addComponents(disabledYes, disabledNo);

    try {
        const message = await dmChannel.send({ embeds: [confirmationEmbed], components: [row] });

        const filter = i => i.user.id === user.id;
        const collector = dmChannel.createMessageComponentCollector({ filter, max: 1, time: 30000 });

collector.on('collect', async interaction => {
    if (!interaction.isButton()) return;
    if (interaction.customId === 'yes_application') {
        await interaction.reply({ content: 'You have chosen to proceed with the application. Let\'s begin!', ephemeral: true });
        await message.edit({ components: [disabledRow] });

        await DesignerApplication.create({
            applicationId: `${user.id}_${Date.now()}`,
            discordUserId: user.id,
            discordUsername: user.username,
            status: 'in_progress'
        });
        
        await startApplicationQuestions(user, dmChannel);
    } else if (interaction.customId === 'no_application') {
        await interaction.reply({ content: 'You have declined the application. The process will be canceled.', ephemeral: true });
        await message.delete();
    }
});

        collector.on('end', collected => {
            if (collected.size === 0) dmChannel.send('The application process has timed out. Please try again.');
        });

    } catch (error) {
        console.error("Failed to create DM channel:", error);
    }
}

async function startApplicationQuestions(user, dmChannel) {
    await sendDesignerFields(user, dmChannel);
}

async function sendDesignerFields(user, dmChannel) {
    const container = new ContainerBuilder()
        .addTextDisplayComponents(
            new TextDisplayBuilder().setContent(
                "### `1` **Designer Fields**\n\nUsing the select menu below, select what you design."
            )
        )
        .addMediaGalleryComponents(
            new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&" } }])
        );

    const menu = new StringSelectMenuBuilder()
        .setCustomId('app_designer_fields')
        .setPlaceholder('Select what you design')
        .setMinValues(1)
        .setMaxValues(6)
        .addOptions(
            { label: 'Clothing', value: 'Clothing' },
            { label: 'Livery', value: 'Livery' },
            { label: 'Graphics', value: 'Graphics' },
            { label: 'Discord', value: 'Discord' },
            { label: 'Bot Development', value: 'Bot Development' },
            { label: 'Photography', value: 'Photography' }
        );

    await dmChannel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container, new ActionRowBuilder().addComponents(menu)]
    });
}

async function askNextQuestions(user) {
    const dmChannel = await user.createDM();
    const app = await DesignerApplication.findOne({ 
        discordUserId: user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return dmChannel.send('Application not found. Please restart.');
    }

    const questions = [
        { field: 'userExperience', number: 3, title: 'User Experience', question: 'What is your experience within other server? List them if you have any.' },
        { field: 'lengthOfDesigning', number: 4, title: 'Length of Designing', question: 'How long have you been designing for?' },
        { field: 'pastWork', number: 5, title: 'Past Work', question: 'Please provide either a link to your portfolio or images in bulk.' },
        { field: 'timezone', number: 6, title: 'Timezone', question: 'What is your timezone?' },
        { field: 'submissionTerms', number: 7, title: 'Submission Terms', question: 'By submitting your application, you agree to all .valiant terms and if a term was violated, it will result in your immediate termination and staff blacklist? Please sign your name and agree or disagree.' },
        { field: 'questionsAndConcerns', number: 8, title: 'Questions & Concerns', question: 'Do you have any questions or concerns before you submit your application?' }
    ];

    for (const q of questions) {
        const container = new ContainerBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`### \`${q.number}\` **${q.title}**\n\n${q.question}`)
            )
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&" } }])
            );

        await dmChannel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        });

        const collected = await dmChannel.awaitMessages({
            filter: m => m.author.id === user.id,
            max: 1,
            time: 600000
        });

        if (!collected.size) {
            await dmChannel.send('Application timed out. Please restart the application.');
            await app.deleteOne();
            return;
        }

        const message = collected.first();
        if (q.field === 'pastWork') {
            if (message.attachments.size > 0) {
                app.pastWork = message.attachments.map(a => a.url);
            } else {
                app.pastWork = [message.content.trim()];
            }
        } else {
            app[q.field] = message.content.trim();
        }
        
        await app.save();
    }

    await submitApplication(user, app);
}

async function submitApplication(user, app) {
    const staffChannel = client.channels.cache.get(STAFF_CHANNEL_ID);
    if (!staffChannel) return;

    const discordCreated = Math.floor(user.createdAt.getTime() / 1000);
    const robloxCreated = Math.floor(new Date(app.robloxAccountCreated).getTime() / 1000);

    app.status = 'pending';
    app.submittedAt = new Date();
    await app.save();

    const container = new ContainerBuilder();
        const text = new TextDisplayBuilder()
    .setContent(
        `**New Application** | **@${user.tag}'s** application`
    )
    
container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
            }
        }
    ])
);
    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Designer Application\n**Discord Username:** ${user.username}\n**Discord ID:** ${user.id}\n**Discord Account Created:** <t:${discordCreated}:F> (<t:${discordCreated}:R>)`
    ));

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Roblox Username:** ${app.robloxUsername}\n**Roblox ID:** ${app.robloxUserId}\n**Roblox Account Created:** <t:${robloxCreated}:F> (<t:${robloxCreated}:R>)\n**Group Status:** ${app.inValiantGroup ? 'Member is apart of Valiant' : 'Member is not apart of Valiant'}`
    ));

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Designer Fields:** \`\`\`${app.designerFields.join(', ')}\`\`\`\n**User Experience:** \`\`\`${app.userExperience}\`\`\`\n**Length of Designing:** \`\`\`${app.lengthOfDesigning}\`\`\`\n**Timezone:** \`\`\`${app.timezone}\`\`\`\n**Submission Terms:** \`\`\`${app.submissionTerms}\`\`\`\n**Questions & Concerns:**\`\`\`${app.questionsAndConcerns}\`\`\``
    ));

container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
            }
        }
    ])
);
    container.addActionRowComponents(row =>
        row.addComponents(
            new ButtonBuilder().setCustomId('application_accept').setLabel('Accept').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('application_deny').setLabel('Decline').setStyle(ButtonStyle.Secondary)
        )
    );

    const msg = await staffChannel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [text, container]
    });

    const thread = await msg.startThread({
        name: `<@${user.id}> Reviewing Process`,
        autoArchiveDuration: 60,
        reason: 'Review'
    });

    if (app.pastWork && app.pastWork.length) {
        const pastWorkText = Array.isArray(app.pastWork) ? app.pastWork.join('\n') : app.pastWork;
        await thread.send({ content: '**Past Work:**\n' + pastWorkText });
    }

    const userFeedback = new ContainerBuilder();
    userFeedback.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Application Submission\n\nYour responses have been recorded. Your **Creative Team** application is processing and will take up to 48 hours.`
    ));
    userFeedback.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&" } }]));

    await user.send({
        flags: MessageFlags.IsComponentsV2,
        components: [userFeedback]
    }).catch(() => null);
}


async function sendSupportFields(user) {
    const color = '#f6ffa2';
    
    const dmChannel = await user.createDM();

    const confirmationEmbed = new EmbedBuilder()
        .setColor(color)
        .setTitle('Thank you for showing interest in our Support Team')
        .setDescription(
            "We're thrilled to see your enthusiasm for joining our talented support team! To move forward, please fill out the screening form below. This is your chance to demonstrate your reliability, attention to detail, and the ways in which your skills align with the vision of valiant. We can't wait to review your application and see the impact you can have on our community!"
        )
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    const yesButton = new ButtonBuilder()
        .setCustomId('yes_application_support')
        .setLabel('Start Application')
        .setEmoji('<:ArrowRight3:1480740506228097046>')
        .setStyle(ButtonStyle.Secondary);

    const noButton = new ButtonBuilder()
        .setCustomId('no_application_support')
        .setLabel('Cancel Application')
        .setEmoji('<:CrossS:1480741457751965849>')
        .setStyle(ButtonStyle.Danger);

    const yesButton1 = new ButtonBuilder()
        .setCustomId('yes_application_support1')
        .setLabel('Start Application')
        .setEmoji('<:ArrowRight3:1480740506228097046>')
        .setDisabled(true)
        .setStyle(ButtonStyle.Secondary);

    const noButton1 = new ButtonBuilder()
        .setCustomId('no_application_support1')
        .setLabel('Cancel Application')
        .setDisabled(true)
        .setEmoji('<:CrossS:1480741457751965849>')
        .setStyle(ButtonStyle.Danger);

    const row = new ActionRowBuilder().addComponents(yesButton, noButton);
    const row1 = new ActionRowBuilder().addComponents(yesButton1, noButton1);

    const message = await dmChannel.send({ embeds: [confirmationEmbed], components: [row] });

    const filter = i => i.user.id === user.id;
    const collector = dmChannel.createMessageComponentCollector({ filter, max: 1, time: 30000 });

collector.on('collect', async interaction => {
    if (!interaction.isButton()) return;
    if (interaction.customId === 'yes_application_support') {
        await interaction.reply({ content: 'You have chosen to proceed with the Support Team application. Let\'s begin!', ephemeral: true });
        await message.edit({ components: [row1] })

        await SupportApplication.create({
            applicationId: `${user.id}_${Date.now()}`,
            discordUserId: user.id,
            discordUsername: user.username,
            status: 'in_progress'
        });
        
        await startSupportQuestions(user, dmChannel);
    } else if (interaction.customId === 'no_application_support') {
        await interaction.reply({ content: 'You have declined the application. The process will be canceled.', ephemeral: true });
        await message.delete();
    }
});


    collector.on('end', collected => {
        if (collected.size === 0) dmChannel.send('The application process has timed out. Please restart the application.');
    });
}

async function startSupportQuestions(user, dmChannel) {
    const app = await SupportApplication.findOne({ 
        discordUserId: user.id,
        status: 'in_progress'
    });
    
    if (!app) {
        return dmChannel.send('Application not found. Please restart.');
    }

    const DOCKSYS_KEY = process.env.DOCK_API;
    const guildId = '1475592701897609419';
    const discordId = user.id;

    const robloxId = await getRobloxIds(discordId, guildId, DOCKSYS_KEY);
    if (!robloxId) {
        return dmChannel.send("You must link your Roblox account to Discord first! [Verify here](https://api.docksys.xyz/v1/api/verify/discord)");
    }

    const robloxInfo = await getRobloxInfoFromId(robloxId);
    if (!robloxInfo) {
        return dmChannel.send('Failed to fetch Roblox info. Please try again.');
    }
    app.robloxUserId = robloxInfo.id.toString();
    app.robloxUsername = robloxInfo.username;
    app.robloxProfileUrl = robloxInfo.profile;
    app.robloxAccountCreated = robloxInfo.createdAt;
    app.inValiantGroup = robloxInfo.inGroup;
    await app.save();

    const embed = new EmbedBuilder()
        .setTitle('Roblox Username Group Confirmation')
        .setColor(0xf6ffa2)
        .setDescription('Your Roblox account information is listed below. You can only continue if you are in the Bape group.')
        .addFields(
            { name: 'Roblox Username', value: `[${robloxInfo.username}](${robloxInfo.profile})` },
            { name: 'Username ID', value: `${robloxInfo.id}` },
            { name: 'Account Created At', value: robloxInfo.createdAt },
            { name: 'Group Status', value: robloxInfo.inGroup ? 'Member is part of Bape' : 'Member is not part of Bape' }
        )
        .setImage("https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a185cfb&is=6a170b7b&hm=811cf4548cf8ef02b9861f7712913de4c0cfebb590631ee265bd9efbe79a30c5&");

    const row = new ActionRowBuilder().addComponents(
        robloxInfo.inGroup
            ? new ButtonBuilder()
                .setCustomId('roblox_confirm_yes_support')
                .setLabel('Yes, this account is correct')
                .setStyle(ButtonStyle.Success)
            : new ButtonBuilder()
                .setCustomId('roblox_recheck_support')
                .setLabel('Recheck')
                .setStyle(ButtonStyle.Primary),
            
        new ButtonBuilder()
            .setLabel('Roblox Group')
            .setStyle(ButtonStyle.Link)
            .setURL('https://www.roblox.com/communities/13097888/Bape-DZN#!/about')
    );

    await dmChannel.send({ embeds: [embed], components: [row] });
}

async function askSupportQuestions(user) {
    const dmChannel = await user.createDM();
    const app = await SupportApplication.findOne({ 
        discordUserId: user.id,
        status: 'in_progress'
    });

    if (!app) {
        console.error('No application found for user:', user.id);
        return dmChannel.send('Application data not found. Please restart your application.');
    }

    console.log('=== askSupportQuestions START ===');
    console.log('User:', user.tag);
    console.log('App exists:', !!app);
    console.log('Has roblox data:', !!app.robloxUserId);
    console.log('Roblox username:', app.robloxUsername);

    const questions = [
        { field: 'motivation', title: 'Motivation', question: 'What motivates you to join our staff team?' },
        { field: 'skillsAndQualities', title: 'Skills & Qualities', question: 'What skills and qualities do you have to offer to our staff team?' },
        { field: 'contribution', title: 'Contribution', question: 'What can you contribute to our server?' },
        { field: 'previousExperience', title: 'Previous Experience', question: 'Do you have any past experience of being in a staff team? If so, please list what rank(s) you were in them.' },
        { field: 'whyYouWantToJoin', title: 'Why You Want To Join', question: 'Why do you want to join our staff team?' },
        { field: 'questionsAndConcerns', title: 'Questions & Concerns', question: 'Do you have any questions or concerns to be answered?' },
        { field: 'submissionTerms', title: 'Submission Terms', question: 'By submitting your application, you agree to all valiant terms. Please sign your name and agree or disagree.' }
    ];

    for (const q of questions) {
        const container = new ContainerBuilder()
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(`### **${q.title}**\n\n${q.question}`)
            )
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&" } }])
            );

        await dmChannel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });

        const collected = await dmChannel.awaitMessages({ 
            filter: m => m.author.id === user.id, 
            max: 1, 
            time: 600000 
        });
        
        if (!collected.size) {
            await dmChannel.send('Application timed out. Please restart the application.');
            await app.deleteOne();
            return;
        }
        app[q.field] = collected.first().content.trim();
        await app.save();
    }

    console.log('=== BEFORE SUBMIT ===');
    console.log('Roblox still exists?:', !!app.robloxUserId);

    await submitSupportApplication(user, app);
}


async function submitSupportApplication(user, app) {
    const staffChannel = client.channels.cache.get(STAFF_CHANNEL_ID);
    if (!staffChannel) return;

    const discordCreated = Math.floor(user.createdAt.getTime() / 1000);
    const robloxCreatedDate = app.robloxAccountCreated 
        ? new Date(app.robloxAccountCreated).getTime() 
        : Date.now();
    const robloxCreated = Math.floor(robloxCreatedDate / 1000);

    app.status = 'pending';
    app.submittedAt = new Date();
    await app.save();

    const container = new ContainerBuilder();

    const text = new TextDisplayBuilder()
    .setContent(
        `**New Application** | **@${user.tag}'s** application`
    )
container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([
        {
            media: {
                url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
            }
        }
    ])
);    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Support Application\n**Discord Username:** ${user.username}\n**Discord ID:** ${user.id}\n**Discord Account Created:** <t:${discordCreated}:F> (<t:${discordCreated}:R>)`
    ));

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Roblox Username:** ${app.robloxUsername}\n**Roblox ID:** ${app.robloxUserId}\n**Roblox Account Created:** <t:${robloxCreated}:F> (<t:${robloxCreated}:R>)\n**Group Status:** ${app.inValiantGroup ? 'Member is part of Bape' : 'Member is not part of Bape'}`
    ));

    container.addSeparatorComponents(new SeparatorBuilder());

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Motivation:**\n\`\`\`${app.motivation}\`\`\`\n**Skills & Qualities:**\n\`\`\`${app.skillsAndQualities}\`\`\`\n**Contribution:**\n\`\`\`${app.contribution}\`\`\`\n**Previous Experience:**\n\`\`\`${app.previousExperience}\`\`\`\n**Why You Want To Join:**\n\`\`\`${app.whyYouWantToJoin}\`\`\`\n**Questions & Concerns:**\n\`\`\`${app.questionsAndConcerns}\`\`\`\n**Submission Terms:**\n\`\`\`${app.submissionTerms}\`\`\``
    ));

    container.addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([
            {
                media: {
                    url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416032749355068/Valiant_Designs_Dashbaord.png?ex=6a36334e&is=6a34e1ce&hm=08d25c64a8894f363798f446910a3338866c9ba2ce35a4b748e697bd6b8b0bfb&"
                }
            }
        ])
    );

    container.addActionRowComponents(row =>
        row.addComponents(
            new ButtonBuilder().setCustomId('support_application_accept').setLabel('Accept').setStyle(ButtonStyle.Success),
            new ButtonBuilder().setCustomId('support_application_deny').setLabel('Decline').setStyle(ButtonStyle.Secondary)
        )
    );

    const msg = await staffChannel.send({ 
        flags: MessageFlags.IsComponentsV2, 
        components: [text, container] 
    });
    
    await msg.startThread({ 
        name: `<@${user.id}> Reviewing Process`, 
        autoArchiveDuration: 60, 
        reason: 'Support Application Review' 
    });

    const userFeedback = new ContainerBuilder();
    userFeedback.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Application Submission\n\nYour responses have been recorded. Your **Support Team** application is processing and will take up to 48 hours to be read.`
    ));
    userFeedback.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([{ media: { url: "https://cdn.discordapp.com/attachments/1465770700328534102/1509214446504120522/Valiant_Designs_Embed_Footer.png?ex=6a1da2fb&is=6a1c517b&hm=cdf80c11a510ff1fbe338e99f2efb183cacec883fa5afa90613b9ef773a8c489&" } }]));

    await user.send({
        flags: MessageFlags.IsComponentsV2,
        components: [userFeedback]
    }).catch(() => null);
}

    });





module.exports.customID = "internal_dashboard_runtime";
module.exports.match = () => false;
module.exports.execute = async () => {};}
