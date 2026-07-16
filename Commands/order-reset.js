const { SlashCommandBuilder, TextDisplayBuilder, ContainerBuilder, MessageFlags } = require('discord.js');
const OrderCounter = require('../Database/Models/orderCounter');
const OrderStatus = require('../Database/Models/orderlog');


module.exports = {
  defer: true,

  data: new SlashCommandBuilder()
    .setName('order')
    .setDescription('Order system admin tools')
    .addSubcommand(sub =>
      sub
        .setName('reset')
        .setDescription('Delete all order ID counts and reset count for week.')
    ),

  run: async ({ interaction }) => {
    const sub = interaction.options.getSubcommand();

    if (sub !== 'reset') return;

    
    const MANAGER_ROLE = '1455541712230547486';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.reply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

    try {
      await OrderStatus.deleteMany({});
      await OrderCounter.deleteMany({});

      await OrderCounter.create({
        _id: 'orderId',
        value: 1
      });

        const container = new ContainerBuilder()

        const text = new TextDisplayBuilder()
        .setContent(
            `All order logs have been deleted from the system, order counter has restarted to the ID: \`#1\`.`
        )
        container.addTextDisplayComponents(text)

        return interaction.editReply({
            flags: MessageFlags.IsComponentsV2,
            components: [container],
            ephemeral: true
        })

    } catch (err) {
      console.error(err);
      await interaction.editReply(
        'Failed to reset orders. Check console for details.'
      );
    }
  }
};

