const { EmbedBuilder } = require('discord.js');
const { ModAction } = require('../Database/Models/moderation');

const LOG_CHANNEL_ID = '1455654757170679808';
const FOOTER_IMAGE_URL = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png';
const DEFAULT_REASON = 'No reason provided';

function actionColor(action) {
  const key = String(action || '').toLowerCase();
  if (['ban', 'kick', 'mute', 'timeout', 'warn', 'deletecase'].includes(key)) return 0xED4245;
  if (['unmute', 'clearwarnings'].includes(key)) return 0x57F287;
  return 0xFEE75C;
}

function resolveUserTag(userOrId) {
  if (typeof userOrId === 'string') return userOrId;
  return userOrId?.tag || 'Unknown User';
}

function resolveUserId(userOrId) {
  if (typeof userOrId === 'string') return userOrId;
  return userOrId?.id || 'Unknown';
}

function truncateField(value, max = 1024) {
  const text = String(value ?? 'N/A');
  if (text.length <= max) return text;
  return `${text.slice(0, max - 3)}...`;
}

async function nextCaseId(guildId) {
  const [last] = await ModAction.aggregate([
    { $match: { guildId, caseId: { $type: 'number' } } },
    { $match: { $expr: { $eq: ['$caseId', '$caseId'] } } },
    { $sort: { caseId: -1 } },
    { $limit: 1 },
    { $project: { _id: 0, caseId: 1 } }
  ]);

  const lastCaseId = Number(last?.caseId);
  return Number.isFinite(lastCaseId) ? Math.floor(lastCaseId) + 1 : 1;
}

async function sendModerationLog(client, {
  title = 'Moderation Action Logged',
  action,
  target,
  moderator,
  caseId = null,
  reason = DEFAULT_REASON,
  duration = null,
  guildName = null,
  channelId = null,
  extraFields = []
}) {
  const channel = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (!channel) return;

  const targetTag = resolveUserTag(target);
  const targetId = resolveUserId(target);
  const moderatorTag = resolveUserTag(moderator);
  const moderatorId = resolveUserId(moderator);
  const footerUserId = targetId !== 'Unknown' ? targetId : moderatorId;
  const timestampText = new Date().toLocaleString('en-US');

  const fields = [
    { name: 'Username', value: `${truncateField(targetTag)} \`(${truncateField(targetId)}\`)`, inline: true },
    { name: 'Moderator', value: `${truncateField(moderatorTag)} \`(${truncateField(moderatorId)})\``, inline: true },
    { name: 'Action', value: truncateField(String(action || 'unknown').toLowerCase()), inline: true },
    { name: 'Case ID', value: caseId ? `\`#${caseId}\`` : 'N/A', inline: true },
  ];

  if (duration) fields.push({ name: 'Duration', value: truncateField(duration), inline: true });
  if (extraFields.length) {
    fields.push(...extraFields.map(field => ({
      ...field,
      value: truncateField(field.value, 1024)
    })));
  }

  const embed = new EmbedBuilder()
    .setTitle(title)
    .setColor(actionColor(action))
    .addFields(fields)
    .setImage(FOOTER_IMAGE_URL)
    .setFooter({ text: `User ID: ${footerUserId} | ${timestampText}` })
    .setTimestamp();

  await channel.send({ embeds: [embed] }).catch(() => null);
}

async function createCaseAndLog(client, {
  guildId,
  action,
  target,
  moderator,
  reason = DEFAULT_REASON,
  duration = null,
  guildName = null,
  channelId = null,
  title = 'Moderation Action Logged',
  extraFields = []
}) {
  const caseId = await nextCaseId(guildId);
  await ModAction.create({
    guildId,
    userId: resolveUserId(target),
    moderatorId: resolveUserId(moderator),
    action,
    reason,
    duration,
    caseId
  });

  await sendModerationLog(client, {
    title,
    action,
    target,
    moderator,
    caseId,
    reason,
    duration,
    guildName,
    channelId,
    extraFields
  });

  return caseId;
}

module.exports = {
  DEFAULT_REASON,
  sendModerationLog,
  createCaseAndLog
};
