const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, MessageFlags } = require('discord.js');

const banner1 = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469851422601511076/Evaluation.png?ex=6989294f&is=6987d7cf&hm=93bf10e5156629cc3647ba89eb41d338728fa7d9cf411d466554966a11d1a9e5&';
const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&';
const QA_CHANNEL_ID = '1455632560158671019';

module.exports = {
    
    data: new SlashCommandBuilder()
        .setName('quality-control')
        .setDescription('Initiate a Quality Evaluation check for an order.')
        .addUserOption(option =>
            option.setName('customer')
                .setDescription('Customer.')
                .setRequired(true)
        )
        .addChannelOption(option =>
            option.setName('order_ticket')
                .setDescription('Order ticket')
                .setRequired(true)
        ),

    run: async ({ interaction, client }) => {
        const evaluator = interaction.user;
        const customer = interaction.options.getUser('customer');
        const orderChannel = interaction.options.getChannel('order_ticket');

        const bannerEmbed = new EmbedBuilder()
            .setColor(0xf6ffa2)
            .setImage(banner1);

        const infoEmbed = new EmbedBuilder()
            .setColor(0xf6ffa2)
            .setDescription('This work has been submitted for an Evaluation Management review. __Please evaluate it in the thread below.__ If it meets our standards, click **â€œMark as Approved.â€** If not, provide constructive feedback and suggest improvements.')
            .setTitle('Quality Control Evaluation')
            .addFields(
                { name: 'Evaluation Designer', value: `${evaluator}`, inline: true },
                { name: "Designer's Customer", value: `${customer}`, inline: true },
                { name: 'Order Ticket', value: `${orderChannel}`, inline: true },
                { name: 'QC Status', value: '*Pending Review*', inline: true }
            )
            .setImage(footer)

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`approvequality-${evaluator.id}`)
                .setLabel('Mark as Approved')
                .setEmoji('<:badgecheck:1458539410839568488>')
                .setStyle(ButtonStyle.Secondary)
        );

        const qaChannel = await client.channels.fetch(QA_CHANNEL_ID);
        const message = await qaChannel.send({
            embeds: [bannerEmbed, infoEmbed],
            components: [row],
            flags: MessageFlags.IsComponentsV2
        });

        await interaction.reply({
            content: `Sent embed for quality check. Send work in the thread made.`,
            ephemeral: true
        });

        const thread = await message.startThread({
            name: `Evaluation for ${evaluator.username}`,
            autoArchiveDuration: 1440,
            reason: 'Evaluation'
        });

        await thread.send(`${evaluator} - send your work for a quality evaluation.`);

        return { messageId: message.id, userId: evaluator.id, threadId: thread.id };
    }
};

