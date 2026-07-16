const {
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
} = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown");

const MODAL_MAP = {
  budget: {
    modalId: "modal_budget_submit",
    title: "Provide Budget",
    inputId: "budget_input",
    label: "Budget",
    placeholder: "Enter your budget (as a number)",
    style: TextInputStyle.Short,
  },
  description: {
    modalId: "modal_description_submit",
    title: "Provide Description",
    inputId: "description_input",
    label: "Description",
    placeholder: "Give a brief description of item(s)",
    style: TextInputStyle.Paragraph,
  },
  deadline: {
    modalId: "modal_deadline_submit",
    title: "Provide Deadline",
    inputId: "deadline_input",
    label: "Deadline",
    placeholder: "Enter when your order should be made by",
    style: TextInputStyle.Short,
  },
  quantity: {
    modalId: "modal_quantity_submit",
    title: "Provide Quantity",
    inputId: "quantity_input",
    label: "Quantity",
    placeholder: "Enter the amount of item(s) you need",
    style: TextInputStyle.Short,
  },
};

module.exports = {
  match(customId) {
    return Object.prototype.hasOwnProperty.call(MODAL_MAP, customId);
  },
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: `service:${interaction.customId}`,
      id: interaction.user.id,
      cooldownMs: 5000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
      return;
    }

    const cfg = MODAL_MAP[interaction.customId];
    const modal = new ModalBuilder().setCustomId(cfg.modalId).setTitle(cfg.title);
    const input = new TextInputBuilder()
      .setCustomId(cfg.inputId)
      .setLabel(cfg.label)
      .setPlaceholder(cfg.placeholder)
      .setRequired(true)
      .setStyle(cfg.style);
    modal.addComponents(new ActionRowBuilder().addComponents(input));
    await interaction.showModal(modal);
  },
};



