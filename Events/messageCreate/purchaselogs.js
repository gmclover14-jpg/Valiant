const noblox = require('noblox.js');
const { EmbedBuilder } = require('discord.js');
require('dotenv').config();

const specialItems = {
    'Custom Donation': {
        channelId: '1455560574082613290',
        roleId: '1337547391179423776'
    },
    'Small Donation': {
        channelId: '1455560574082613290',
        roleId: '1337547391179423776'
    },
    'Medium Donation    ': {
        channelId: '1455560574082613290',
        roleId: '1337547391179423776'
    },
    'Large Donation': {
        channelId: '1455560574082613290',
        roleId: '1337547391179423776'
    },
    'Bape+': {
        channelId: '1455560574082613290',
        roleId: '1337547391179423777'
    }
};

const group = process.env.GROUP_ID;
const defaultChannel = '1455633933961269268';

const BASE_POLL_MS = 30000;
const MAX_BACKOFF_MS = 5 * 60 * 1000;
const RECENT_TX_CACHE_SIZE = 300;

const recentTransactionKeys = new Set();
let latestTransactionTime = 0;

function buildTransactionKey(transaction) {
    const buyerId = transaction.agent?.id || 'unknown';
    const itemId = transaction.details?.id || transaction.details?.name || 'unknown';
    const created = new Date(transaction.created || 0).getTime();
    const amount = transaction.currency?.amount || 0;
    return `${buyerId}:${itemId}:${created}:${amount}`;
}

function rememberTransaction(key) {
    recentTransactionKeys.add(key);

    if (recentTransactionKeys.size > RECENT_TX_CACHE_SIZE) {
        const oldest = recentTransactionKeys.values().next().value;
        recentTransactionKeys.delete(oldest);
    }
}

function parseRetryAfterMs(error) {
    const message = String(error?.message || '');
    const retryHeader = error?.response?.headers?.['retry-after'];

    const retrySeconds = Number(retryHeader);
    if (Number.isFinite(retrySeconds) && retrySeconds > 0) {
        return Math.min(Math.ceil(retrySeconds * 1000), MAX_BACKOFF_MS);
    }

    const matched = message.match(/retry after\s*(\d+(?:\.\d+)?)\s*(s|sec|second|seconds|ms)?/i);
    if (matched) {
        const value = Number(matched[1]);
        if (Number.isFinite(value) && value > 0) {
            const unit = (matched[2] || 's').toLowerCase();
            const ms = unit === 'ms' ? value : value * 1000;
            return Math.min(Math.ceil(ms), MAX_BACKOFF_MS);
        }
    }

    return BASE_POLL_MS * 2;
}

function isRateLimitError(error) {
    return String(error?.message || '').includes('429') || error?.statusCode === 429;
}

async function listenForPurchases(client) {
    let backoffMs = BASE_POLL_MS;
    let didInitialSync = false;

    while (true) {
        try {
            const transactions = await noblox.getGroupTransactions(group, 'Sale', 25, 'Desc');

            const sortedTransactions = [...transactions].sort(
                (a, b) => new Date(a.created).getTime() - new Date(b.created).getTime()
            );

            if (!didInitialSync) {
                for (const transaction of sortedTransactions) {
                    const createdMs = new Date(transaction.created || 0).getTime();
                    const txKey = buildTransactionKey(transaction);
                    rememberTransaction(txKey);
                    if (createdMs > latestTransactionTime) {
                        latestTransactionTime = createdMs;
                    }
                }

                didInitialSync = true;
                backoffMs = BASE_POLL_MS;
                await wait(backoffMs);
                continue;
            }

            for (const transaction of sortedTransactions) {
                const createdMs = new Date(transaction.created || 0).getTime();
                const txKey = buildTransactionKey(transaction);

                if (recentTransactionKeys.has(txKey)) {
                    continue;
                }

                if (createdMs < latestTransactionTime) {
                    continue;
                }

                await sendPurchaseEmbed(client, transaction);
                rememberTransaction(txKey);

                if (createdMs > latestTransactionTime) {
                    latestTransactionTime = createdMs;
                }
            }

            backoffMs = BASE_POLL_MS;
            await wait(backoffMs);
        } catch (err) {
            if (isRateLimitError(err)) {
                const retryMs = parseRetryAfterMs(err);
                backoffMs = Math.min(Math.max(retryMs, backoffMs), MAX_BACKOFF_MS);
                console.log(`Purchase logging rate limited. Retrying in ${Math.ceil(backoffMs / 1000)}s.`);
                await wait(backoffMs);
                backoffMs = Math.min(backoffMs * 2, MAX_BACKOFF_MS);
            } else {
                console.error('Error fetching transactions:', err);
                await wait(backoffMs);
            }
        }
    }
}

function wait(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

async function sendPurchaseEmbed(client, transaction) {
    const itemName = transaction.details?.name || 'Unknown Item';
    const specialItem = specialItems[itemName];
    const buyerId = transaction.agent?.id || 'Unknown';
    const buyerName = transaction.agent?.name || 'Unknown';
    const price = transaction.currency?.amount || 0;
    const price_paid = Math.round(price / 0.7);
    const itemId = transaction.details?.id;
    const purchasedLink = itemId ? `https://www.roblox.com/catalog/${itemId}` : null;

    const buyerMention = `[${buyerName}](https://www.roblox.com/users/${buyerId}/profile)`;
    const buyerPing = buyerId !== 'Unknown' ? `<@${buyerId}>` : '';

    const header = {
        name: 'Bape Automation',
        iconURL: 'https://media.discordapp.net/attachments/1455638711680110865/1456433216759267449/PNG_bape.png?ex=69906062&is=698f0ee2&hm=3f5af836faab8828f9bd2c5486dc0864b7a6290a90b8075c73c6d9d4e4030301&=&format=webp&quality=lossless&width=1006&height=1006'
    };

    const datePurchased = transaction.created;
    const unixTimestamp = Math.floor(new Date(datePurchased).getTime() / 1000);

    let embed;

    const isDonation = itemName.endsWith('Donation');

    if (specialItem) {
        if (isDonation) {
            embed = new EmbedBuilder()
                .setAuthor(header)
                .setDescription(`${buyerMention} Thank you for donating **R$${price_paid}**! Check out https://discord.com/channels/1455535065781240083/1455559931062390970 to view the perks.`)
                .setColor('#f6ffa2')
                .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&');
        } else if (itemName === 'Membership') {
            embed = new EmbedBuilder()
                .setAuthor(header)
                .setDescription(`${buyerMention} Thank you for buying <@&1337547391179423777>! Check out https://discord.com/channels/1455535065781240083/1455559931062390970 to view the perks.`)
                .setColor('#f6ffa2')
                .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&');
        } else {
            embed = new EmbedBuilder()
                .setAuthor(header)
                .setDescription(`${buyerMention} Thank you for your purchase! Check out https://discord.com/channels/1455535065781240083/1455559931062390970 to view the perks.`)
                .setColor('#f6ffa2')
                .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&');
        }
    } else {
        embed = new EmbedBuilder()
            .setTitle('New Purchase')
            .addFields(
                { name: 'Username', value: buyerMention, inline: true },
                { name: 'Item Purchased', value: purchasedLink ? `[${itemName}](${purchasedLink})` : itemName, inline: true },
                { name: 'Amount After Tax', value: `R$${price_paid}`, inline: true },
                { name: 'Amount Before Tax', value: `R$${price}`, inline: true },
                { name: 'Date Purchased', value: `<t:${unixTimestamp}:R>`, inline: false }
            )
            .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&')
            .setColor('#f6ffa2');
    }

    try {
        const targetChannelId = specialItem?.channelId || defaultChannel;
        const channel = await client.channels.fetch(targetChannelId);

        if (!channel) {
            console.error('Default channel not found');
            return;
        }

        await channel.send({ embeds: [embed] });
        console.log(`Logged purchase: ${itemName}`);
    } catch (err) {
        console.error('Error sending embed:', err);
    }
}

module.exports = {
    name: 'ready',
    once: true,
    execute: async (client) => {
        try {
            await noblox.setCookie(process.env.COOKIE);
            client.logs.custom('Starting purchase logging');
            listenForPurchases(client).catch((err) => {
                client.logs.error('Purchase listener crashed:', err);
            });
        } catch (err) {
            client.logs.error('Failed to start purchase logging:', err);
        }
    }
};

