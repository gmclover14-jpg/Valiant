require('dotenv').config();
const { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, ContainerBuilder, MessageFlags, TextDisplayBuilder, SeparatorBuilder, MediaGalleryBuilder, PermissionsBitField } = require('discord.js');
const editService = require('../../Database/Models/editService'); 
const { isOnCooldown } = require('../../Utils/interactionCooldown');

const CHANNEL_ID = '1475911955356061710';

const closed = `<:ClosedL:1480741211638726737><:ClosedC:1480741191405539492><:ClosedR:1480741234476716283>`
const delayed =`<:DelaysL:1480741569832157307><:DelaysC:1480741528665067696><:DelaysR:1480755138900660357>`
const open = `<:OpenL:1481018010276991037><:OpenC:1481017982174892053><:OpenR:1481018030472302853>`

async function getServiceData() {
    let doc = await editService.findOne();
    if (!doc) {
        doc = await editService.create({
            Liveries: open,
            Clothing: open,
            Graphics: open,
            Photography: open,
            Discord: open,
            Bot: open,
        });
    }
    return doc;
}
async function sendServiceMenu(channel) {

    const container = new ContainerBuilder()

    const servicetext = new TextDisplayBuilder()
    .setContent(
        `## Service Status Panel\n\nService statuses are updated based on order income and how effectively orders are being claimed by staff. Services remain open when orders are being handled efficiently, may be marked as delayed if claims slow down, and can be temporarily closed if demand exceeds capacity to maintain quality and turnaround times.`
    )
    container.addTextDisplayComponents(servicetext)

    container.addSeparatorComponents(new SeparatorBuilder())

    const serviceMenu = new StringSelectMenuBuilder()
        .setCustomId('service_select')
        .setPlaceholder('Select a Service')
        .addOptions(
            { label: 'Liveries', value: 'Liveries', emoji: `<:car:1499672282564530258>` },
            { label: 'Clothing', value: 'Clothing', emoji: `<:ClothingService2:1480741257511698563>` },
            { label: 'Graphics', value: 'Graphics', emoji: `<:Graphics:1461548737493995633>` },
            { label: 'Photography', value: 'Photography', emoji: `<:Photography:1461548735535251457>` },
            { label: 'Discord', value: 'Discord', emoji: `<:Bot:1515766155497705702>` },
        );
    const row = new ActionRowBuilder().addComponents(serviceMenu);
    container.addActionRowComponents(row)

    const foot = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: `https://cdn.discordapp.com/attachments/1408633874459791443/1506128249367957504/Valiant_Designs_Embed_Footer.png?ex=6a3163fd&is=6a30127d&hm=ca124ff080888dca2d1cdd910e627eafad70a9d6df3dbf18dd161840afaf69c4&`
            }
        }
    ])
    container.addMediaGalleryComponents(foot)

    const container1 = new ContainerBuilder()

    const media = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: `https://cdn.discordapp.com/attachments/1408633874459791443/1506128248969625641/Valiant_Designs_Services.png?ex=6a3163fd&is=6a30127d&hm=b059adeb7d61b86cf518ad7899ecc5aa20876e905ec91c282d6c78cec3ce5041&`
            }
        }
    ])
    container1.addMediaGalleryComponents(media)

    container1.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Code of Conduct\n\nWelcome to the support team onboarding channel! This embed contains our Code of Conduct, which outlines the expectations and standards all members are required to follow. These guidelines are in place to ensure a professional, respectful, and inclusive environment for everyone. All members are expected to read and comply with these policies at all times, and failure to do so may result in disciplinary action as determined by the (S)HR team.`
    ))

    container1.addSeparatorComponents(new SeparatorBuilder())

        const coc = new ButtonBuilder()
        .setLabel("Code of Conduct")
        .setStyle(ButtonStyle.Link)
        .setURL('https://docs.google.com/document/d/1O7UxjBrULabdEYuOwPDmq7e6CP6yPhQr0zwUTUPLiWQ/edit?usp=sharing')
        const row1 = new ActionRowBuilder().addComponents(coc)

        container1.addActionRowComponents(row1)

    await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container1] });
    await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });
}


module.exports = (client) => {
client.on('messageCreate', async (message) => {
    if (message.author.bot) return;
    if (message.content.toLowerCase() === '-changeservice') {
        if (!message.member || !message.member.permissions?.has(PermissionsBitField.Flags.ManageGuild)) return;
        await sendServiceMenu(message.channel);
    }
});

};



