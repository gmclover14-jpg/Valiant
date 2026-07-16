    require('dotenv').config();
    const {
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
        TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder
    } = require('discord.js');

    const fs = require('fs');
    const path = require('path');   
    const { isOnCooldown } = require('../../Utils/interactionCooldown');

    const PANEL_CHANNEL_ID = '1508991604151681034';

const fetch = (...args) => import('node-fetch').then(({default: fetch}) => fetch(...args));

const DOCK_API = "AzMaN3faqV8t.5KTgOF.48Kd31NfRZBLUC5EZCCZfYmX4BOt"; 

const COURSE_ITEMS = {
    bot: 1508991981777326091
};

const COURSE_ROLES = {
    bot: '1508991981777326091',
};

    const bannerUrl = 'https://cdn.discordapp.com/attachments/1508991604151681034/1508992408887758868/Valiant_Designs_Placeholder.png?ex=6a178e32&is=6a163cb2&hm=ab19f5307766086d7ab6523c91daf2763c206d8baa2635cf282167b7cf45fee9&';
    const footerImageUrl = 'https://cdn.discordapp.com/attachments/1508991604151681034/1508992464164360272/Valiant_Designs_Embed_Footer.png?ex=6a178e3f&is=6a163cbf&hm=b3a69c96db54a31cffaaddceee56b6bf492694c85c6865952db5c13a478e5e50&';

    const STAFF_ROLE_IDS = [
        '1508991981777326091'
    ];


async function getRobloxId(discordId, guildId) {
    try {
        const res = await fetch(`https://api.docksys.xyz/api/v1/public/discord-to-roblox?discordId=${discordId}&guildId=${guildId}`, {
            headers: { Authorization: `Bearer ${DOCK_API}` }
        });
        const data = await res.json();
        console.log("Dock API response:", data);
        if (!res.ok) return null;
        return data.data?.robloxId || null;
    } catch (err) {
        console.error("Error in getRobloxId:", err);
        return null;
    }
}

async function getRobloxUsername(robloxId) {
    try {
        const res = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
        if (!res.ok) return null;
        const data = await res.json();
        return data.username || null;
    } catch {
        return null;
    }
}


    module.exports = (client) => {
    client.once('ready', () => {
        console.log(`logged in as ${client.user.tag}`);
    });

    function isStaff(member) {
        return member.roles.cache.some(role => STAFF_ROLE_IDS.includes(role.id));
    }

    client.on('messageCreate', async (message) => {
        if (message.author.bot) return;
        if (message.content !== '-U2FsdGVkX1/4t5sNpOkmIOJODGAUAU7WY5KwJKht9/zwk/trKCxeY6LEAlc/dsjs923mxag2dk') return;
        if (!message.member || !isStaff(message.member)) return;

        const channel = await client.channels.fetch(PANEL_CHANNEL_ID).catch(() => null);
        if (!channel) return;

    const container = new ContainerBuilder()

        const mainImage = new MediaGalleryBuilder()
        .addItems([
            {
                media: {
                    url: bannerUrl
                }
            }
        ])
        container.addMediaGalleryComponents(mainImage)

        const text = new TextDisplayBuilder()
        .setContent(
            "We're here to help you unlock your full creative potential with our industry-leading design courses Ã¢â‚¬â€ your direct path to mastering the skills behind our professional-grade work. Each course is built step-by-step, guiding you from fundamentals to advanced techniques while giving you the tools to grow with confidence. Gain exclusive access to premium assets, in-depth tutorials, and expert instruction designed to elevate your craft and accelerate your progress.")
        container.addTextDisplayComponents(text)

        container.addSeparatorComponents(new SeparatorBuilder())

            const menu = new StringSelectMenuBuilder()
    .setCustomId('view_the_guidelines')
    .setPlaceholder('Course Information')
    .addOptions(
        new StringSelectMenuOptionBuilder()
            .setLabel('Course Guidelines')
            .setValue('course_guidelines')
            .setEmoji('<:Clipboard:1480741085650358394>'),

            new StringSelectMenuOptionBuilder()
            .setLabel('Development Course')
            .setValue('dev_course')
            .setEmoji('<:Bot:1507839953575612537>'),

            new StringSelectMenuOptionBuilder()
            .setLabel('Graphics Course')
            .setValue('brand_course')
            .setEmoji('<:Pallet:1459373707007889470>')
    );

    const menuRow = new ActionRowBuilder().addComponents(menu);

menuRow.components[0].options.forEach(op => {
    if (op.data && op.data.default) {
        op.data.default = false;
    }
});

    container.addActionRowComponents(menuRow)

        const secondaryImage = new MediaGalleryBuilder()
        .addItems([
            {
                media: {
                    url: footerImageUrl
                }
            }
        ])
        container.addMediaGalleryComponents(secondaryImage)

        const separator = new SeparatorBuilder
        container.addSeparatorComponents(separator)

        container.addActionRowComponents(row =>
            row.addComponents(
        new ButtonBuilder()
        .setStyle(ButtonStyle.Primary)
        .setCustomId('claim_course')
        .setLabel('Claim a Course')
        .setEmoji('<:BookCart:1480740565799800922>'),
            )
        );

        await channel.send({
            flags: MessageFlags.IsComponentsV2,
            components: [container]
        });
    });

    };




