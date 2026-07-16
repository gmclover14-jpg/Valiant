const { EmbedBuilder } = require("discord.js");

const WATCHED_ROLES = [
  "1455542224627699835",
  "1455542415502086237",
  "1455542046289825926",
  "1455542043081441322",
  "1455541712230547486",
];

const LOG_CHANNEL_ID = "1455636940190650530";
const INACTIVITY_SECONDS = 172800; // 15 for testing..

const lastMessageMap = new Map();
const dailyLogged = new Map();

module.exports = async (message) => {
  if (!message.guild || message.author.bot) return;

  const member = message.member;
  if (!member) return;

  const hasRole = member.roles.cache.some(r =>
    WATCHED_ROLES.includes(r.id)
  );
  if (!hasRole) return;

  lastMessageMap.set(member.id, {
    timestamp: Date.now(),
    content: message.content || "[No text content]",
    member
  });

  setTimeout(async () => {
    const data = lastMessageMap.get(member.id);
    if (!data) return;

    const inactiveMs = Date.now() - data.timestamp;
    if (inactiveMs < INACTIVITY_SECONDS * 1000) return;

    const today = new Date().toDateString();
    if (dailyLogged.get(member.id) === today) return;

    dailyLogged.set(member.id, today);

    const channel = message.guild.channels.cache.get(LOG_CHANNEL_ID);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setTitle("Inactivity Record Log")
      .setColor(0xf6ffa2)
      .addFields(
        { name: "Username", value: member.user.tag, inline: true },
        { name: "Username ID", value: `\`${member.id}\``, inline: true },
        { name: "Last Sent Message", value: data.content.slice(0, 1024), inline: true },
        { name: "Inactivity Duration", value: `${Math.floor(inactiveMs / 1000)} seconds` }
      )
      .setImage(
        "https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&"
      )
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }, INACTIVITY_SECONDS * 1000);
};

