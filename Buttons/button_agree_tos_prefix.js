const {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ChannelType,
  PermissionsBitField,
  ContainerBuilder,
  MediaGalleryBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const Order = require("../Database/Models/Order");
const {
  getServiceData,
  closed,
  open,
  delayed,
  bannerUrl,
  footerImageUrl,
} = require("../Utils/serviceInteractionShared");

module.exports = {
  customID: "agree_tos_prefix",
  match: (interaction) => interaction.isButton() && typeof interaction.customId === "string" && interaction.customId.startsWith("agree_tos_"),
  async execute(interaction) {
    const serviceType = interaction.customId.replace("agree_tos_", "");
    const user = interaction.user;
    const guild = interaction.guild;
    await interaction.deferReply({ ephemeral: true });

    const loadingContainer = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "<a:Loading:1518791417403801730> Please wait while we open your order.."
        )
      )
      .addSeparatorComponents(new SeparatorBuilder())
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
      );

    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [loadingContainer],
    });

    const categoryIDs = {
      clothing: "1501334364972384428",
      livery: "1501334235154354399",
      graphics: "1501334301025767514",
      discord: "1506131636452986961",
      photography: "1506131707479461948",
    };
    const roleIDs = {
      clothing: "1476296893666426890",
      livery: "1476296842336538826",
      graphics: "1487971968484507758",
      discord: "1476296810023747584",
      photography: "1476296947974541444",
    };
    const extraRoleIDs = [
      "1476295516387147786",
      "1476293854712954882",
    ];

    const categoryID = categoryIDs[serviceType];
    const roleID = roleIDs[serviceType];
    if (!categoryID) {
      await interaction.editReply({ content: "Invalid service type." });
      return;
    }

    const dbData = await getServiceData();
    const jsonKeyMap = {
      clothing: "Clothing",
      livery: "Liveries",
      graphics: "Graphics",
      discord: "Discord",
      photography: "Photography",
      bot: "Bot",
    };
    const dbKey = jsonKeyMap[serviceType];
    const currentStatus = dbData[dbKey] || "Open";

    const closedContainer = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          `${dbKey} orders are currently unavailable. We are sorry for inconvenience caused by this.`
        )
      )
      .addSeparatorComponents(new SeparatorBuilder())
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
      );

    if (currentStatus === closed) {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [closedContainer],
      });
      return;
    }

    const everyoneRoleId = guild.roles.everyone.id;
    const channel = await guild.channels.create({
      name: `order-unclaimed`,
      type: ChannelType.GuildText,
      topic: `${interaction.user.id}`,
      parent: categoryID,
      permissionOverwrites: [
        {
          id: user.id,
          allow: [PermissionsBitField.Flags.ViewChannel],
          deny: [PermissionsBitField.Flags.SendMessages],
        },
        { id: everyoneRoleId, deny: [PermissionsBitField.Flags.ViewChannel] },
        {
          id: roleID,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
          ],
        },
        ...extraRoleIDs.map((extraID) => ({
          id: extraID,
          allow: [
            PermissionsBitField.Flags.ViewChannel,
            PermissionsBitField.Flags.SendMessages,
          ],
        })),
      ],
    });

    const welcomeContainer = new ContainerBuilder()
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }])
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "## Order Welcome\n\nWe're excited to start working on your design! Please complete the order form and wait for a designer to claim your request. Thank you for choosing valiant."
        )
      )
      .addMediaGalleryComponents(
        new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
      )
      .addSeparatorComponents(new SeparatorBuilder());
    welcomeContainer.addActionRowComponents((row) =>
      row.addComponents(
        new ButtonBuilder().setCustomId("order_claim_toggle").setLabel("Claim").setStyle(ButtonStyle.Success),
        new ButtonBuilder().setCustomId("order_close").setLabel("Close").setStyle(ButtonStyle.Secondary)
      )
    );

    const screeningContainer = new ContainerBuilder()
      .addMediaGalleryComponents(new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }]))
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(`## Order Screening\n\n<@${user.id}> complete the form below.`),
        new TextDisplayBuilder().setContent("Budget/Description/Quantity/Deadline are required before chat unlock.")
      )
      .addMediaGalleryComponents(new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }]))
      .addSeparatorComponents(new SeparatorBuilder());
    screeningContainer.addActionRowComponents((row) =>
      row.addComponents(
        new ButtonBuilder().setCustomId("budget").setLabel("Budget").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("description").setLabel("Description").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("quantity").setLabel("Quantity").setStyle(ButtonStyle.Secondary),
        new ButtonBuilder().setCustomId("deadline").setLabel("Deadline").setStyle(ButtonStyle.Secondary)
      )
    );

    await channel.send({ flags: MessageFlags.IsComponentsV2, components: [welcomeContainer] });
    const screen = await channel.send({ flags: MessageFlags.IsComponentsV2, components: [screeningContainer] });

    await Order.create({
      channelId: channel.id,
      userId: user.id,
      messageId: screen.id,
      budget: "N/A",
      description: "N/A",
      quantity: "N/A",
      deadline: "N/A",
      completedFields: { budget: false, description: false, quantity: false, deadline: false },
    });

    await screen.pin().catch(() => {});
    await interaction.editReply({
      flags: MessageFlags.IsComponentsV2,
      components: [new ContainerBuilder().addTextDisplayComponents(new TextDisplayBuilder().setContent(`Order opened: ${channel}`))],
    });
  },
};

