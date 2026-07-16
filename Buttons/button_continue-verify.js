const {
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} = require("discord.js");
const { getRobloxInfo } = require("../Utils/docksystem");
const { isOnCooldown } = require("../Utils/interactionCooldown");

const ADD_ROLE_ID = "1455554762669035570";
const REMOVE_ROLE_ID = "1455554679651045517";
const LOG_CHANNEL_ID = "1460395285162364999";

module.exports = {
  customID: "continue-verify",
  async execute(interaction, client) {
    const cd = isOnCooldown({
      scope: "verify:continue-verify",
      id: interaction.user.id,
      cooldownMs: 3000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
      return;
    }

    const member = await interaction.guild.members.fetch(interaction.user.id);
    await interaction.deferUpdate();

    const data = await getRobloxInfo(interaction.user.id, interaction, client);
    if (!data || data.error) {
      await interaction.editReply({ content: "Verification failed.", components: [] });
      return;
    }

    const { robloxId, username } = data;
    await member.roles.add(ADD_ROLE_ID).catch(() => {});
    await member.roles.remove(REMOVE_ROLE_ID).catch(() => {});

    const profileLink = `https://www.roblox.com/users/${robloxId}/profile`;
    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent("### Verification Successful")
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `Verified under **[${username}](${profileLink})**`
        )
      );

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [container],
    });

    const logChannel = interaction.guild.channels.cache.get(LOG_CHANNEL_ID);
    if (!logChannel) return;

    const logEmbed = new EmbedBuilder()
      .setTitle("New Account Verification")
      .setDescription(
        `**${interaction.user.username}** has successfully linked their Roblox account.`
      )
      .addFields(
        {
          name: "**Joined**",
          value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`,
          inline: true,
        },
        {
          name: "**Verified At**",
          value: `<t:${Math.floor(Date.now() / 1000)}:R>`,
          inline: true,
        },
        { name: "**Roblox Username**", value: `\`${username}\``, inline: true },
        { name: "**Roblox ID**", value: `\`${robloxId}\``, inline: true },
        { name: "**Discord ID**", value: `<@${interaction.user.id}>`, inline: true }
      )
      .setImage(
        "https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&"
      )
      .setColor("#f6ffa2");

    const actionRow = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setLabel("View Profile").setURL(profileLink).setStyle(ButtonStyle.Link)
    );

    await logChannel.send({ embeds: [logEmbed], components: [actionRow] });
  },
};



