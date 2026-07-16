const {
  ButtonBuilder,
  ButtonStyle,
  ContainerBuilder,
  MediaGalleryBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  MessageFlags,
} = require("discord.js");
const Order = require("../Database/Models/Order");
const { bannerUrl, footerImageUrl } = require("../Utils/serviceInteractionShared");

const modalMap = {
  modal_budget_submit: {
    field: "budget",
    label: "Customer's Budget",
    inputId: "budget_input",
  },
  modal_description_submit: {
    field: "description",
    label: "Order Description",
    inputId: "description_input",
  },
  modal_quantity_submit: {
    field: "quantity",
    label: "Order Quantity",
    inputId: "quantity_input",
  },
  modal_deadline_submit: {
    field: "deadline",
    label: "Order Deadline",
    inputId: "deadline_input",
  },
};

module.exports = {
  match(customId) {
    return Object.prototype.hasOwnProperty.call(modalMap, customId);
  },
  async execute(interaction) {
    const modalData = modalMap[interaction.customId];
    if (!modalData) return;

    const { field, label, inputId } = modalData;
    const value = interaction.fields.getTextInputValue(inputId);
    const channel = interaction.channel;
    const orderData = await Order.findOne({ channelId: channel.id });
    if (!orderData) {
      await interaction.reply({ content: "Order data not found.", ephemeral: true });
      return;
    }

    orderData[field] = value;
    orderData.completedFields[field] = true;
    await orderData.save();

    const containerMsg = await channel.messages.fetch(orderData.messageId);
    const rebuiltContainer = new ContainerBuilder();
    rebuiltContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }])
    );
    rebuiltContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `## Order Screening\n\n<@${orderData.userId}> - you have successfully accepted our terms of services! Your order is now ready and awaiting format submission. Please use the buttons below to provide all the necessary details so our team can get started on your request promptly. We appreciate your cooperation and are excited to bring your order to life.`
      )
    );
    rebuiltContainer.addTextDisplayComponents(
      new TextDisplayBuilder().setContent(
        `<:broblox:1472159530497474645> **Customer's Budget:** ${orderData.budget}\n` +
          `<:bopenfolder:1472160906124328960>> **Order Description:** ${orderData.description}\n` +
          `<:bbarchart:1472196773354279063> **Order Quantity:** ${orderData.quantity}\n` +
          `<:bclock:1472161180180152361> **Order Deadline:** ${orderData.deadline}\n\n` +
          `<:bwebsite:1472158817356877835> *Please note, you will be allowed access to chat once you have filled out the screening form.*`
      )
    );
    rebuiltContainer.addMediaGalleryComponents(
      new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
    );
    rebuiltContainer.addSeparatorComponents(new SeparatorBuilder());
    rebuiltContainer.addActionRowComponents((row) =>
      row.addComponents(
        new ButtonBuilder()
          .setCustomId("budget")
          .setLabel("Budget")
          .setEmoji("<:broblox:1472159530497474645>")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(orderData.completedFields.budget),
        new ButtonBuilder()
          .setCustomId("description")
          .setLabel("Description")
          .setEmoji("<:bopenfolder:1472160906124328960>")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(orderData.completedFields.description),
        new ButtonBuilder()
          .setCustomId("quantity")
          .setLabel("Quantity")
          .setEmoji("<:bbarchart:1472196773354279063>")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(orderData.completedFields.quantity),
        new ButtonBuilder()
          .setCustomId("deadline")
          .setLabel("Deadline")
          .setEmoji("<:bclock:1472161180180152361>")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(orderData.completedFields.deadline)
      )
    );

    await containerMsg.edit({
      flags: MessageFlags.IsComponentsV2,
      components: [rebuiltContainer],
    });

    const allCompleted = Object.values(orderData.completedFields.toObject()).every(Boolean);
    if (allCompleted && !orderData.finalized) {
      orderData.finalized = true;
      await orderData.save();
      await channel.permissionOverwrites.edit(orderData.userId, {
        SendMessages: true,
        ViewChannel: true,
      });

      const container = new ContainerBuilder();
      const text = new TextDisplayBuilder().setContent(`<@&1455542224627699835>`);
      container.addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "The screening form has successfully been completed. This order may now be claimed by designers who can do this design."
        )
      );
      await channel.send({
        flags: MessageFlags.IsComponentsV2,
        components: [text, container],
      });
    }

    await interaction.reply({ content: `Updated **${label}**.`, ephemeral: true });
  },
};



