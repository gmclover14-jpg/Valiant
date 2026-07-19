const { 
    Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, ButtonBuilder, 
    ButtonStyle, PermissionsBitField, StringSelectMenuBuilder, 
    ChannelType, ModalBuilder, TextInputBuilder, TextInputStyle, StringSelectMenuOptionBuilder, Events, Embed, TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder
} = require('discord.js');

require('dotenv').config();
const editService = require('../../Database/Models/editService');
const TOKEN = process.env.BOT_TOKEN;
const path = require('path')
const Order = require('../../Database/Models/Order');
const fs = require('fs')
const { isOnCooldown } = require('../../Utils/interactionCooldown');
const bannerUrl = 'https://cdn.discordapp.com/attachments/1408633874459791443/1506128248969625641/Valiant_Designs_Services.png?ex=6a3163fd&is=6a30127d&hm=b059adeb7d61b86cf518ad7899ecc5aa20876e905ec91c282d6c78cec3ce5041&';
const footerImageUrl = 'https://cdn.discordapp.com/attachments/1408633874459791443/1506128249367957504/Valiant_Designs_Embed_Footer.png?ex=6a3163fd&is=6a30127d&hm=ca124ff080888dca2d1cdd910e627eafad70a9d6df3dbf18dd161840afaf69c4&';
module.exports = (client) => {

const STAFF_ROLE_IDS = [
    '1476293350842830979'
]

function findButtonRows(node) { const results = []; if (node?.data?.type === 1 && Array.isArray(node.components)) { results.push(node); } if (Array.isArray(node?.components)) { for (const child of node.components) { results.push(...findButtonRows(child)); } } return results; } function traverseAndReplace(node, replacer) { const replaced = replacer(node); if (replaced !== node) return replaced; if (Array.isArray(node?.components)) { node.components = node.components.map(child => traverseAndReplace(child, replacer) ); } return node; }

function isStaff(member) { return member.roles.cache.some(role => STAFF_ROLE_IDS.includes(role.id)); }

const closed = `<:ClosedL:1480741211638726737><:ClosedC:1480741191405539492><:ClosedR:1480741234476716283>`
const delayed =`<:DelaysL:1480741569832157307><:DelaysC:1480741528665067696><:DelaysR:1480755138900660357>`
const open = `<:OpenL:1481018010276991037><:OpenC:1481017982174892053><:OpenR:1481018030472302853>`

async function getServiceData() {
    let data = await editService.findOne();  
    if (!data) {
        data = await editService.create({
            Liveries: open,
            Clothing: open,
            Graphics: open,
            Photography: open,
            Discord: open,
            Bot: open,
        });
    }
    return data;
}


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
        'At **Valiant**, ordering custom designs is effortless. This is where your ideas turn into polished creations. Our **skilled designers** deliver **fast turnaround times** and competitive pricing while maintaining **exceptional quality**. From **liveries**, **uniforms**, and **logos** to full branding assets, we bring your vision to life with **creativity, precision, and care**.')
    container.addTextDisplayComponents(text)

      container.addSeparatorComponents(new SeparatorBuilder());

    const service = new StringSelectMenuBuilder()
    .setCustomId('dropdown2')
    .setPlaceholder('Our Services')
    .addOptions(
        { label: 'Clothing Order', value: 'clothing', emoji: `<:ClothingService2:1480741257511698563>` },
        { label: 'Livery Order', value: 'livery', emoji: `<:LiveryService:1517411749567922276>` },
        { label: 'Graphics Order', value: 'graphics', emoji: `<:Palette:1517411854367064074>` },
        { label: 'Discord Services', value: 'discord', emoji: `<:CodingService2:1480741313132630026>` },
        { label: 'Photography Order', value: 'photography', emoji: `<:PhotographyService2:1517411933962240020>` }
    );

const menuRow = new ActionRowBuilder().addComponents(service);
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

    const separator = new SeparatorBuilder()
    container.addSeparatorComponents(separator)

    container.addActionRowComponents(row =>
        row.addComponents(
            new ButtonBuilder()
                .setStyle(ButtonStyle.Primary)
                .setCustomId('status_button')
                .setLabel('Order Status')
                .setEmoji('<:Clock1:1480741113756389598>'),

            new ButtonBuilder()
                .setStyle(ButtonStyle.Link)
                .setURL('https://docs.google.com/document/d/1DDmzdtGwt8b7hTUsDhOFq764CvsnGecstuk5u_084NU/edit?usp=sharing')
                .setLabel('Terms of Services'),

            new ButtonBuilder()
                .setStyle(ButtonStyle.Secondary)
                .setCustomId('pricing')
                .setLabel('Pricing')
                .setEmoji('<:RobuxL:1481024248725241988>')
        )
    );

client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.content === '-sendservice') {
        if (!message.member || !isStaff(message.member)) return;
        try {
            const channel = await client.channels.fetch('1475596850299015198');
            if (channel) {
                await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });
                console.log('Service Embed Sent.');
            } else {
                console.log('Channel not found.');
            }
        } catch (error) {
            console.error('Error sending embed:', error);
        }
    }
});

};



