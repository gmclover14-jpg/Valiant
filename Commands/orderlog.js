const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle, MessageFlags } = require('discord.js');
const OrderCounter = require('../Database/Models/orderCounter');
const OrderStatus = require('../Database/Models/orderlog');

const banner = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469851422978736301/order_log.png?ex=6989294f&is=6987d7cf&hm=7a94de95b05d5ea3aca7eafedb2bcfd65111c1d6798488a5b6ac7d892128461b&';
const footerImg = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&';
const CHANNEL_ID = '1455631186054480055';

module.exports = {
    data: new SlashCommandBuilder()
        .setName('order-log')
        .setDescription('Log an order.')
        .addUserOption(o => o.setName('customer').setDescription('Customer').setRequired(true))
        .addStringOption(o =>
            o.setName('product')
                .setDescription('Product')
                .setRequired(true)
                .addChoices(
                    { name: 'Livery', value: 'Livery' },
                    { name: 'Logo', value: 'Logo' },
                    { name: 'Banner', value: 'Banner' },
                    { name: 'Clothing', value: 'Clothing' },
                    { name: 'ELS', value: 'ELS' },
                    { name: 'Bot', value: 'Bot' },
                    { name: 'Photography', value: 'Photography' }
                )
        )
        .addIntegerOption(o => o.setName('quantity').setDescription('Quantity').setRequired(true))
        .addIntegerOption(o => o.setName('price').setDescription('Price (valid integer)').setRequired(true)),

    run: async ({ interaction, client }) => {
        if (!interaction.member.roles.cache.has('1455542224627699835')) {
            await interaction.deferReply({ flags: 64 });
            return interaction.editReply({ content: 'You do not have permission to use this command.' });
        }

        const designer = interaction.user;
        const customer = interaction.options.getUser('customer');
        const product = interaction.options.getString('product');
        const quantity = interaction.options.getInteger('quantity');
        const price = interaction.options.getInteger('price');

        const roles = interaction.member.roles.cache;
        let cut = 0;
        if (roles.has('1455542612621791447')) cut = 15;
        else if (roles.has('1455542584515760322')) cut = 10;
        else if (roles.has('1455542227962036377')) cut = 5;

        const numericPrice = Number(price) || 0;
        const after30Percent = numericPrice * 0.7;
        const designerEarning = Math.round(after30Percent * (1 - cut / 100));

        let counter = await OrderCounter.findById('orderId');
        if (!counter) counter = await OrderCounter.create({ _id: 'orderId', value: 1 });
        const orderId = counter.value;
        counter.value += 1;
        await counter.save();

        await OrderStatus.create({ order_id: orderId, paid: 'Not Paid', payAmount: designerEarning, user_id: interaction.user.id });

        const time = new Date().toLocaleTimeString('en-US', { hour12: true, timeZone: 'GMT' });

        const big = new EmbedBuilder()
        .setImage(banner)
        .setColor(0xf6ffa2);

        const embed = new EmbedBuilder()
            .setColor(0xf6ffa2)
            .setTitle('New Order Log')
            .setDescription(`A new **Order Log** has been submitted by **@${interaction.user.tag}**.`)
            .setImage(footerImg)
            .addFields(
                { name: 'Designer', value: `${designer}`, inline: true },
                { name: 'Customer', value: `${customer}`, inline: true },
                { name: 'Product', value: `${product}`, inline: true },
                { name: 'Quantity', value: `${quantity}`, inline: true },
                { name: 'Price w/ Tax', value: `R$${numericPrice}`, inline: true },
                { name: 'Designer Earning', value: `R$${designerEarning}`, inline: true }
            )
            .setFooter({ text: `Order ID: #${orderId} • ${time}` });

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder()
                .setCustomId(`void_${orderId}`)
                .setLabel('Void')
                .setStyle(ButtonStyle.Danger)
                .setEmoji('<:bxmark:1472161319653216288>')
        );

        const channel = await client.channels.fetch(CHANNEL_ID);
        await interaction.deferReply({ flags: 64 });
        await channel.send({ embeds: [big, embed], components: [row] });
        await interaction.editReply({ content: 'Order logged.' });
    }
};

