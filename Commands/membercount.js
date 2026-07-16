const { SlashCommandBuilder, EmbedBuilder, TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder, Message } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('membercount')
        .setDescription('Shows the total number of server members.'),

    run: async ({ interaction }) => {
        await interaction.guild.members.fetch();
    

        const totalMembers = interaction.guild.memberCount;
        const bots = interaction.guild.members.cache.filter(m => m.user.bot).size;
        const realMembers = totalMembers - bots;
        const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&'

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `## Member Count Statistics\n\n**Total Members**\n<:barrow:1472193688297017385> ${totalMembers}\n\n**Total Bots**\n<:barrow:1472193688297017385> ${bots}\n\n**Real Membercount Total**\n<:barrow:1472193688297017385> ${realMembers}`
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
        

        await interaction.reply({ flags: MessageFlags.IsComponentsV2, components: [container] });
    }
};

