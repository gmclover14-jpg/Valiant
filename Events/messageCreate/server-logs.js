const { Events, EmbedBuilder } = require('discord.js');
require('dotenv').config();

const channels = {
    message: '1455637921703919892',
    memberGeneral: '1455637921703919892',
    memberJoin: '1455637595697713224',
    memberLeave: '1455637628572401874',
    role: '1455637997872480346',
    emoji: '1455637997872480346',
    channel: '1455637997872480346'
};

const embedColor = '#f6ffa2';
const embedImage = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&';

module.exports = (client) => {
function sendEmbed(channelId, title, description, fields = [], thumbnail = null) {
    const channel = client.channels.cache.get(channelId);
    if (!channel) return;
    const embed = new EmbedBuilder()
        .setColor(embedColor)
        .setTitle(title)
        .setDescription(description)
        .addFields(fields)
        .setImage(embedImage)
        .setTimestamp();
    
    if (thumbnail) embed.setThumbnail(thumbnail);
    
    channel.send({ embeds: [embed] });
}

client.on(Events.MessageCreate, (message) => {
    client.messagesCache = client.messagesCache || new Map();
    client.messagesCache.set(message.id, message);
});

client.once(Events.ClientReady, async () => {
    console.log(`Logged in as ${client.user.tag}`);
});

// --------------------- MESSAGE LOGS ---------------------
client.on(Events.MessageDelete, async (message) => {
    // Ignore if: Bot, Has Embeds, or Content is too long (> 1024)
    if (message.author?.bot) return;
    if (message.embeds && message.embeds.length > 0) return;
    if (message.content && message.content.length > 1024) return;

    let authorTag = 'Unknown';
    let content = 'No content';

    try {
        if (message.partial) await message.fetch();
        authorTag = message.author?.tag || 'Unknown';
        content = message.content || 'No content';
    } catch (error) {
        return;
    }

    sendEmbed(
        channels.message,
        'Message Deleted',
        `A message was deleted in <#${message.channel?.id}>`,
        [
            { name: 'Author', value: `\`${authorTag}\``, inline: true },
            { name: 'Channel', value: `<#${message.channel?.id}>`, inline: true },
            { name: 'Content', value: `\`\`\`${content}\`\`\``, inline: false }
        ]
    );
});

client.on(Events.MessageUpdate, async (oldMessage, newMessage) => {
    if (newMessage.author?.bot) return;
    if (oldMessage.content === newMessage.content) return;
    if ((newMessage.content?.length || 0) > 1024) return;
    if (newMessage.embeds && newMessage.embeds.length > 0) return;

    sendEmbed(
        channels.message,
        'Message Edited',
        `A message was edited in <#${newMessage.channel?.id}>`,
        [
            { name: 'Author', value: `\`${newMessage.author?.tag}\``, inline: true },
            { name: 'Before', value: `\`\`\`${oldMessage.content || 'Unknown'}\`\`\``, inline: false },
            { name: 'After', value: `\`\`\`${newMessage.content || 'No content'}\`\`\``, inline: false }
        ]
    );
});

// --------------------- CHANNEL LOGS (OPTIMIZED) ---------------------
client.on(Events.ChannelUpdate, (oldChannel, newChannel) => {
    const changes = [];

    // Filter out position changes (moving channels up/down) to stop log spam
    if (oldChannel.name !== newChannel.name) {
        changes.push({ name: 'Name Change', value: `\`${oldChannel.name}\` -> \`${newChannel.name}\`` });
    }
    
    if (oldChannel.parentId !== newChannel.parentId) {
        const oldCat = oldChannel.parent?.name || 'None';
        const newCat = newChannel.parent?.name || 'None';
        changes.push({ name: 'Category Moved', value: `\`${oldCat}\` -> \`${newCat}\`` });
    }

    if (oldChannel.topic !== newChannel.topic) {
        changes.push({ name: 'Topic Update', value: `Before: \`${oldChannel.topic || 'None'}\` \nAfter: \`${newChannel.topic || 'None'}\`` });
    }

    // Only send if a relevant property (not position) was changed
    if (changes.length === 0) return;

    sendEmbed(
        channels.channel,
        'Channel Updated',
        `Channel <#${newChannel.id}> was modified.`,
        changes
    );
});

// --------------------- MEMBER LOGS ---------------------
client.on(Events.GuildMemberAdd, (member) => {
    sendEmbed(
        channels.memberJoin,
        'Member Joined',
        `**${member.user.tag}** joined the server.`,
        [{ name: 'Account Age', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>` }],
        member.user.displayAvatarURL()
    );
});

client.on(Events.GuildMemberRemove, (member) => {
    sendEmbed(
        channels.memberLeave,
        'Member Left',
        `**${member.user.tag}** left the server.`,
        [],
        member.user.displayAvatarURL()
    );
});

client.on(Events.GuildMemberUpdate, (oldMember, newMember) => {
    const changes = [];

    if (oldMember.nickname !== newMember.nickname) {
        changes.push({
            name: 'Nickname',
            value: `\`${oldMember.nickname || 'None'}\` -> \`${newMember.nickname || 'None'}\``
        });
    }

    const addedRoles = newMember.roles.cache.filter(role => !oldMember.roles.cache.has(role.id));
    const removedRoles = oldMember.roles.cache.filter(role => !newMember.roles.cache.has(role.id));

    if (addedRoles.size > 0) changes.push({ name: 'Roles Added', value: addedRoles.map(r => `<@&${r.id}>`).join(', ') });
    if (removedRoles.size > 0) changes.push({ name: 'Roles Removed', value: removedRoles.map(r => `<@&${r.id}>`).join(', ') });

    if (changes.length === 0) return;

    sendEmbed(
        channels.memberGeneral,
        'Profile Updated',
        `**${newMember.user.tag}** was updated.`,
        changes,
        newMember.user.displayAvatarURL()
    );
});

// --------------------- VOICE LOGS ---------------------
client.on(Events.VoiceStateUpdate, (oldState, newState) => {
    if (!oldState.channel && newState.channel) {
        sendEmbed(channels.channel, 'Voice Join', `**${newState.member.user.tag}** joined <#${newState.channel.id}>`);
    } else if (oldState.channel && !newState.channel) {
        sendEmbed(channels.channel, 'Voice Leave', `**${oldState.member.user.tag}** left <#${oldState.channel.id}>`);
    } else if (oldState.channel && newState.channel && oldState.channel.id !== newState.channel.id) {
        sendEmbed(channels.channel, 'Voice Switch', `**${oldState.member.user.tag}** moved: <#${oldState.channel.id}> -> <#${newState.channel.id}>`);
    }
});
};
