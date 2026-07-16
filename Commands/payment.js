require('dotenv').config();
const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } = require('discord.js');
const noblox = require('noblox.js');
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

module.exports = {
    data: new SlashCommandBuilder()
        .setName('payment')
        .setDescription('Manage payment options')
        .addSubcommand(sub =>
            sub
                .setName('change')
                .setDescription('Change the price of a payment option')
                .addStringOption(opt =>
                    opt.setName('payment')
                        .setDescription('Select a payment option')
                        .setRequired(true)
                        .addChoices(
                            { name: 'Payment 1', value: '135206987873205|bbda6926-cd4f-469d-9cf9-5903dd681959' },
                            { name: 'Payment 2', value: '90463508117451|22c78f7e-634b-406b-9ddb-f73742d10a96' },
                            { name: 'Payment 3', value: '82035794959890|d99e0152-1e95-457e-8f07-2285ed0bbc86' },
                            { name: 'Payment 4', value: '74329202170441|38dc0e49-3ad7-4435-a540-2da7835b1ca0' },
                            { name: 'Payment 5', value: '103256979095250|096230fb-a4b0-4d6f-9e6d-9667ca721314' },
                        )
                )
                .addIntegerOption(opt =>
                    opt.setName('price')
                        .setDescription('New price in Robux')
                        .setRequired(true)
                )
        ),

    run: async ({ interaction }) => {
        try {
            const allowedRoleId = '1476295516387147786';

            if (!interaction.member.roles.cache.has(allowedRoleId)) {
                return interaction.reply({
                    content: 'You do not have permission to use this command.',
                    ephemeral: true
                });
            }

            const sub = interaction.options.getSubcommand();
            if (sub !== 'edit') return;

            const payment = interaction.options.getString('payment');
            const price = interaction.options.getInteger('price');

            const [productId, collectibleId] = payment.split('|');

            await interaction.deferReply();

            const success = await updateGamepass(price, collectibleId);
            if (!success) {
                return interaction.editReply({
                    embeds: [
                        new EmbedBuilder()
                            .setTitle('Error')
                            .setDescription('Failed to update the price. Please try again later.')
                            .setColor(0x2d2d31)
                    ]
                });
            }

            const productInfo = await noblox.getProductInfo(productId);

            const button = new ButtonBuilder()
                .setLabel('Payment')
                .setStyle(ButtonStyle.Link)
                .setURL(`https://www.roblox.com/catalog/${productId}`);

            await interaction.editReply({
                content:`You have successfully updated price for **[${productInfo.Name}](https://www.roblox.com/catalog/${productId})** to **R$${price}**.`,
                components: [new ActionRowBuilder().addComponents(button)]
            });

} catch (err) {
    console.error('Error in /payment command:', err);

    if (interaction.deferred || interaction.replied) {
        await interaction.editReply({
            content: 'An error occurred while processing your request.',
            embeds: [],
            components: []
        });
    }
}
        }
    }

