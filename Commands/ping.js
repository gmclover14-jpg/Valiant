const { SlashCommandBuilder, EmbedBuilder, TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder, Message } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('ping')
        .setDescription('Check bot latency.'),

    run: async ({ interaction }) => {
        const sent = await interaction.reply({ content: 'Pinging...', fetchReply: true });
        const botPing = sent.createdTimestamp - interaction.createdTimestamp;
        const apiPing = interaction.client.ws.ping;

        const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&'

        const container = new ContainerBuilder()
        .setAccentColor(0xf6ffa2)

        const text = new TextDisplayBuilder()
        .setContent(
            `## Bot Latency + API Latency\n\n<:barrow:1472193688297017385> **Bot Latency** \`\`\`${botPing}ms\`\`\`\n<:barrow:1472193688297017385> **API Latency** \`\`\`${apiPing}ms\`\`\``
        )
        container.addTextDisplayComponents(text)

        const Separator = new SeparatorBuilder()
        container.addSeparatorComponents(Separator)

        const footerBanner = new MediaGalleryBuilder()
        .addItems([
            {
                media: {
                    url: footer
                }
            }
        ])
        container.addMediaGalleryComponents(footerBanner)
        

        await interaction.followUp({ flags: MessageFlags.IsComponentsV2, components: [container] });
    },
};

