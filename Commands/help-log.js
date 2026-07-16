const { SlashCommandBuilder, EmbedBuilder, ContainerBuilder, MessageFlags, MediaGalleryBuilder, SeparatorBuilder, TextDisplayBuilder, Message } = require("discord.js");

const ALLOWED_ROLES = [
  "1455542046289825926",
  "1455542043081441322",
  "1455541712230547486",
];

const LOG_CHANNEL_ID = "1455634493389144224";

module.exports = {

  defer: true,

  data: new SlashCommandBuilder()
    .setName("help")
    .setDescription("Support help logging")
    .addSubcommand(sub =>
      sub
        .setName("log")
        .setDescription("Log a help action")
        .addUserOption(opt =>
          opt
            .setName("user")
            .setDescription("The member you helped")
            .setRequired(true)
        )
        .addStringOption(opt =>
          opt
            .setName("needed")
            .setDescription("What the user needed help with")
            .setRequired(true)
        )
        .addStringOption(opt =>
          opt
            .setName("how")
            .setDescription("How you helped them")
            .setRequired(true)
        )
    ),

  run: async ({ interaction }) => {
    const member = interaction.member;

    if (!member.roles.cache.some(r => ALLOWED_ROLES.includes(r.id))) {
      return interaction.editReply({
        content: "You do not have permission to use this command.",
        ephemeral: true,
      });
    }

    const user = interaction.options.getUser("user");
    const needed = interaction.options.getString("needed");
    const how = interaction.options.getString("how");

    const container = new ContainerBuilder().setAccentColor(0xf6ffa2)

    container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: `https://cdn.discordapp.com/attachments/1455638711680110865/1469850667580522547/Staff_Backend.png?ex=6989289b&is=6987d71b&hm=85b57486fc7a0959176bc48da30b81618bab7bd9dc441867cb608c753abcab65&`
            }
        }
    ]))

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `## Support Ticket Action Log`
    ))
    container.addSeparatorComponents(new SeparatorBuilder())

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Staff Member** \`-\` <@${member.id}>`
    )) 
    container.addSeparatorComponents(new SeparatorBuilder())

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Member Helped** \`-\` <@${user.id}>`
    ))
    container.addSeparatorComponents(new SeparatorBuilder())

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Member's Inquiry:** \`-\` ${needed}`
    ))
    container.addSeparatorComponents(new SeparatorBuilder())

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
        `**Support Rendered** \`-\` ${how}`
    ))

    container.addMediaGalleryComponents(new MediaGalleryBuilder().addItems([
        {
            media: {
                url: `https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&`
            }
        }
    ]));

    const channel = await interaction.client.channels.fetch(LOG_CHANNEL_ID);
    if (!channel) return interaction.editReply({ content: "Log channel not found.", ephemeral: true });

    await channel.send({ flags: MessageFlags.IsComponentsV2, components: [container] });
    await interaction.editReply({ content: "Your support ticket log has been logged.", ephemeral: true });
  },
};

