const fs = require("fs");
const path = require("path");

module.exports = {
  customID: "confirm_close_ticket1",
  async execute(interaction, client) {
    const channel = interaction.channel;
    await interaction.reply({
      content: "Closing ticket and generating transcript...",
      ephemeral: true,
    });

    const messages = await channel.messages.fetch({ limit: 100 });
    const formattedMessages = messages
      .reverse()
      .map((m) => {
        const time = new Date(m.createdTimestamp).toLocaleString();
        const content = m.content || "[No text content]";
        return `<div class="message"><span class="time">[${time}]</span> <span class="author">${m.author.tag}</span>: <span class="content">${content}</span></div>`;
      })
      .join("");

    const html = `<!DOCTYPE html><html><head><style>body { background: #2c2f33; color: #dcddde; font-family: Arial; padding: 20px; } .author { color: #57f287; font-weight: bold; }</style></head><body><h1>Transcript for #${channel.name}</h1>${formattedMessages}</body></html>`;
    const fileName = `transcript-${channel.id}.html`;
    const filePath = path.join(__dirname, fileName);
    fs.writeFileSync(filePath, html);

    const logChannel = await client.channels.fetch("1455638234834010328").catch(() => null);
    if (logChannel) await logChannel.send({ content: `Transcript for ${channel.name}`, files: [filePath] });
    fs.unlinkSync(filePath);

    await channel.delete().catch(() => null);
  },
};


