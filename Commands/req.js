const {
  SlashCommandBuilder,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  MessageFlags,
  MediaGalleryBuilder
} = require("discord.js");

const REVIEW_CHANNEL_ID = "1455633779392774195";

const STAFF_ROLES = [
  "1455535788413550814",
  "1455541712230547486",
  "1455542043081441322",
  "1455542046289825926",
];

function disableAllButtons(node) {
  if (node?.data?.type === 2) {
    node.data.disabled = true;
  }

  if (Array.isArray(node?.components)) {
    node.components.forEach(child => disableAllButtons(child));
  }

  return node;
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName("request")
    .setDescription("Submit a request")
    .addStringOption(options =>
      options.setName("type")
        .setDescription("Request type")
        .setRequired(true)
        .addChoices(
          { name: "Leave of Absence", value: "Leave of Absence" },
          { name: "Reduced Activity", value: "Reduced Activity" },
          { name: "Order Takeover", value: "Order Takeover" },
          { name: "Resign", value: "Resign" },
          { name: "Role Request", value: "Role Request" },
          { name: "Other", value: "Other" }
        )
    )
    .addStringOption(options =>
      options.setName("reason")
        .setDescription("State your reason (include type if Other)")
        .setRequired(true)
    ),

  run: async ({ client, interaction }) => {
    const type = interaction.options.getString("type");
    const reason = interaction.options.getString("reason");

    const container = new ContainerBuilder().setAccentColor(0xf6ffa2);

    container.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## New Staff Request\n\n` +
        `**Username:** @${interaction.user.tag}\n` +
        `**Username ID:** \`${interaction.user.id}\`\n\n` +
        `**Type of Request:** ${type}\n` +
        `**Reason:** ${reason}`
      )
    );

    container.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{
        media: {
          url: `https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&`
        }
      }])
    );

    container.addSeparatorComponents(new SeparatorBuilder());

    const buttons = new ActionRowBuilder().addComponents(
      new ButtonBuilder()
        .setCustomId("request_accept")
        .setLabel("Accept")
        .setStyle(ButtonStyle.Success),
      new ButtonBuilder()
        .setCustomId("request_deny")
        .setLabel("Decline")
        .setStyle(ButtonStyle.Danger)
    );

    container.addActionRowComponents(buttons);

    const channel = await client.channels.fetch(REVIEW_CHANNEL_ID);
    const message = await channel.send({
      flags: MessageFlags.IsComponentsV2,
      components: [container],
    });

    await message.startThread({
      name: `Request Discussion`,
      autoArchiveDuration: 1440,
    });

    const thread = message.thread || (await message.fetch()).thread;
    if (thread) {
      thread.send('<@&1455542046289825926> | <@&1455542043081441322> | <@&1455541712230547486> staff, a request has been submitted. Please accept or deny.');
    }

    await interaction.reply({
      content: "Your request has been submitted.",
      ephemeral: true,
    });

    const collector = message.createMessageComponentCollector({ time: 604800000 });

    collector.on("collect", async i => {
      const isStaff = i.member.roles.cache.some(r => STAFF_ROLES.includes(r.id));
      if (!isStaff) return i.reply({ content: "You do not have permission to execute this button.", ephemeral: true });

      if (i.customId === "request_accept") {
        await interaction.user.send(`Your request has been accepted by: **@${i.user.tag}.**`);

        disableAllButtons(container);

        await i.update({
          components: [container],
          flags: MessageFlags.IsComponentsV2,
        });

        if (thread) {
          await thread.send(`Request accepted by **@${i.user.tag}.**`);
          await thread.setLocked(true);
          await thread.setArchived(true);
        }

        collector.stop();
      }

      if (i.customId === "request_deny") {
        const modal = new ModalBuilder()
          .setCustomId("deny_request_modal")
          .setTitle("Deny Request")
          .addComponents(
            new ActionRowBuilder().addComponents(
              new TextInputBuilder()
                .setCustomId("deny_reason")
                .setLabel("Reason for denial")
                .setStyle(TextInputStyle.Paragraph)
                .setRequired(true)
            )
          );

        await i.showModal(modal);
        const modalSubmit = await i.awaitModalSubmit({ time: 300000 });
        const denyReason = modalSubmit.fields.getTextInputValue("deny_reason");

        await interaction.user.send(`Your request was denied by: **@${i.user.tag}**\n**Reason:**\`\`\`${denyReason}\`\`\``);

        disableAllButtons(container);

        await modalSubmit.update({
          components: [container],
          flags: MessageFlags.IsComponentsV2,
        });

        if (thread) {
          await thread.send(`Request denied by ${i.user.tag}, reason: \`\`\`${denyReason}\`\`\``);
          await thread.setLocked(true);
          await thread.setArchived(true);
        }

        collector.stop();
      }
    });
  },
};

