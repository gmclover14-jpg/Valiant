const { SlashCommandBuilder, EmbedBuilder, TextDisplayBuilder, MessageFlags, SeparatorBuilder, SeparatorSpacingSize, SectionBuilder, ThumbnailBuilder, MediaGalleryBuilder, ContainerBuilder, AttachmentBuilder, FileBuilder, BaseSelectMenuBuilder } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('review')
        .setDescription('Review a designer.')
        .addUserOption(option =>
            option.setName('designer')
                  .setDescription('Designer.')
                  .setRequired(true)
        )
        .addStringOption(option =>
            option.setName('product')
                  .setDescription('Product.')
                  .setRequired(true)
                  .addChoices(
                      { name: 'Livery', value: 'Livery' },
                      { name: 'Logo', value: 'Logo' },
                      { name: 'Banner', value: 'Banner' },
                      { name: 'Clothing', value: 'Clothing' },
                      { name: 'Discord', value: 'Discord' },
                      { name: 'ELS', value: 'ELS' },
                      { name: 'Bot', value: 'Bot' },
                      { name: 'Photography', value: 'Photography' }
                  )
        )
        .addStringOption(option =>
            option.setName('rating')
                  .setDescription('Rating from 1 to 5.')
                  .setRequired(true)
                  .addChoices(
                      { name: '1', value: '1' },
                      { name: '2', value: '2' },
                      { name: '3', value: '3' },
                      { name: '4', value: '4' },
                      { name: '5', value: '5' }
                  )
        )
        .addStringOption(option =>
            option.setName('feedback')
                  .setDescription('Feedback.')
                  .setRequired(true)
        ),

    run: async ({ interaction, client }) => {
        if (!interaction.member.roles.cache.has('1455543606550069354')) {
            await interaction.deferReply({ ephemeral: true });
            return interaction.editReply({ content: 'You do not have permission to use this command.' });
        }

        const designer = interaction.options.getUser('designer');
        const member = await interaction.guild.members.fetch(designer.id);
        if (!member.roles.cache.has('1455542224627699835')) {
            return interaction.reply({ content: 'This user you inputted is not a designer.', ephemeral: true });
        }

        const product = interaction.options.getString('product');
        const rating = parseInt(interaction.options.getString('rating'));
        const feedback = interaction.options.getString('feedback');
        const bannerUrl = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850713323733158/Feedback.png?ex=698928a6&is=6987d726&hm=9e72a7a8b316bc0e50333f7682f97124bddd29ec41f24c7fa2b85ac29e530b13&';
        const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&';

        let stars = '';
        for (let i = 0; i < rating; i++) stars += '<:bstar:1472159091018170379>';
        for (let i = rating; i < 5; i++) stars += '<:bstaroutline:1472159166364651790>>';

        
const container = new ContainerBuilder()
    .setAccentColor(0xf6ffa2)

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
        `## Customer Review\n<@${interaction.user.id}> has submitted a review for a designer. This user was the client for the project and has shared thoughtful feedback about their experience working with the designer, including the results, professionalism, and collaboration throughout the process.`)
    container.addTextDisplayComponents(text)

    const sep = new SeparatorBuilder()
    container.addSeparatorComponents(sep)

    const text1 = new TextDisplayBuilder()
    .setContent(
        `**Designer:** ${designer}`
    )
    container.addTextDisplayComponents(text1)

    const sep1 = new SeparatorBuilder()
    container.addSeparatorComponents(sep1)

        const text2 = new TextDisplayBuilder()
    .setContent(
        `**Customer's Product:** ${product}`
    )
    container.addTextDisplayComponents(text2)

    const sep2 = new SeparatorBuilder()
    container.addSeparatorComponents(sep2)

        const text3 = new TextDisplayBuilder()
    .setContent(
        `**Customer Rating:** ${stars}`
    )
    container.addTextDisplayComponents(text3)

        const sep3 = new SeparatorBuilder()
    container.addSeparatorComponents(sep3)

        const text4 = new TextDisplayBuilder()
    .setContent(
        `**Customer Feedback:** ${feedback}\n`
    )
    container.addTextDisplayComponents(text4)

    const secondaryImage = new MediaGalleryBuilder()
    .addItems([
        {
            media: {
                url: footer
            }
        }
    ])
    container.addMediaGalleryComponents(secondaryImage)

        await interaction.deferReply({ ephemeral: true });
        const channel = await client.channels.fetch('1455659043350777856');
        await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container], allowedMentions: [] });
        await interaction.editReply({ content: 'Review submitted, thank you for ordering with valiant!' });
    }
};

