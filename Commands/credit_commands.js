const { SlashCommandBuilder, EmbedBuilder } = require('discord.js');
const Credit = require('../Database/Models/credit');

const CREDIT_MANAGER_ROLE_IDS = [
  '1455542043081441322',
  '1455541712230547486',
  '1455542046289825926',
  '1455535788413550814',
  '1455536774859329762'
];

const LOG_CHANNEL_ID = '1455654757170679808';
const FOOTER_IMAGE_URL = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png';

async function logCreditUpdate(client, action, targetUser, moderatorUser, amount, previousBalance, newBalance) {
  const logChannel = await client.channels.fetch(LOG_CHANNEL_ID).catch(() => null);
  if (!logChannel) return;

  const color = action === 'Add' ? 0x57F287 : 0xED4245;
  const timestampText = new Date().toLocaleString('en-US');

  const embed = new EmbedBuilder()
    .setTitle('Credits Updated')
    .setColor(color)
    .addFields(
      { name: 'Username', value: `${targetUser.tag}`, inline: true },
      { name: 'Moderator', value: `${moderatorUser.tag}`, inline: true },
      { name: 'Action', value: action, inline: true },
      { name: 'Amount', value: `R$${amount.toLocaleString()}`, inline: true },
      { name: 'Previous Balance', value: `R$${previousBalance.toLocaleString()}`, inline: true },
      { name: 'New Balance', value: `R$${newBalance.toLocaleString()}`, inline: true }
    )
    .setImage(FOOTER_IMAGE_URL)
    .setFooter({ text: `User ID: ${targetUser.id} ï¿½ ${timestampText}` })
    .setTimestamp();

  await logChannel.send({ embeds: [embed] }).catch(() => null);
}

module.exports = {
  data: new SlashCommandBuilder()
    .setName('credit')
    .setDescription('Manage credits')
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Add credits to a user')
        .addUserOption(opt =>
          opt.setName('user')
            .setDescription('User to add credits to')
            .setRequired(true)
        )
        .addIntegerOption(opt =>
          opt.setName('amount')
            .setDescription('Amount of credits to add')
            .setRequired(true)
            .setMinValue(1)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('remove')
        .setDescription('Remove credits from a user')
        .addUserOption(opt =>
          opt.setName('user')
            .setDescription('User to remove credits from')
            .setRequired(true)
        )
        .addIntegerOption(opt =>
          opt.setName('amount')
            .setDescription('Amount of credits to remove')
            .setRequired(true)
            .setMinValue(1)
        )
    )
    .addSubcommand(sub =>
      sub
        .setName('view')
        .setDescription('View credits')
        .addUserOption(opt =>
          opt.setName('user')
            .setDescription('User to view credits for')
            .setRequired(false)
        )
    ),

  run: async ({ interaction, client }) => {
    const sub = interaction.options.getSubcommand(true);

    if (['add', 'remove'].includes(sub)) {
      if (!interaction.member.roles.cache.some(role => CREDIT_MANAGER_ROLE_IDS.includes(role.id))) {
        return interaction.reply({
          content: 'You do not have permission to execute this command.',
          ephemeral: true,
        });
      }
    }

    if (sub === 'add') {
      const user = interaction.options.getUser('user');
      const amount = interaction.options.getInteger('amount');

      let data = await Credit.findOne({ user_id: user.id });

      if (!data) {
        data = await Credit.create({
          user_id: user.id,
          credits: '0',
        });
      }

      const previousBalance = parseInt(data.credits, 10);
      const newTotal = previousBalance + amount;
      data.credits = newTotal.toString();
      await data.save();

      await logCreditUpdate(client, 'Add', user, interaction.user, amount, previousBalance, newTotal);

      return interaction.reply({
        content:
          `Successfully added R$**${amount}** credit towards **@${user.tag}**'s balance.\n` +
          `-# Their Balance: R$(${newTotal}) credits`,
        allowedMentions: { users: [] },
      });
    }

    if (sub === 'remove') {
      const user = interaction.options.getUser('user');
      const amount = interaction.options.getInteger('amount');

      let data = await Credit.findOne({ user_id: user.id });

      if (!data) {
        data = await Credit.create({
          user_id: user.id,
          credits: '0',
        });
      }

      const previousBalance = parseInt(data.credits, 10);
      const newTotal = Math.max(previousBalance - amount, 0);
      data.credits = newTotal.toString();
      await data.save();

      await logCreditUpdate(client, 'Remove', user, interaction.user, amount, previousBalance, newTotal);

      return interaction.reply({
        content:
          `Successfully removed R$**${amount}** credit from **@${user.tag}**'s balance.\n` +
          `-# Their Balance: R$(${newTotal}) credits`,
        allowedMentions: { users: [] },
      });
    }

    if (sub === 'view') {
      const user = interaction.options.getUser('user') || interaction.user;

      const data = await Credit.findOne({ user_id: user.id });
      const totalCredits = data ? parseInt(data.credits, 10) : 0;

      return interaction.reply({
        content: `**@${user.tag}** has R$${totalCredits} total credits in their account.`,
        allowedMentions: { users: [] },
      });
    }
  },
};

