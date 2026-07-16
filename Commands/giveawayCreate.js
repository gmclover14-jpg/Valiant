const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType,
    ContainerBuilder,
    TextDisplayBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SectionBuilder,
    MessageFlags,
    Message,
  } = require("discord.js");
  const ms = require("ms");
  const GiveawaysModel = require("../Database/Models/giveaway-sch");
  const { isOnCooldown } = require("../Utils/interactionCooldown");
  
  module.exports = {

    defer: true,

    data: new SlashCommandBuilder()
      .setName("giveaway-create")
      .setDescription("Create a giveaway")
      .addChannelOption((option) =>
        option
          .setName("channel")
          .setDescription("Channel to send the giveaway to")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("duration")
          .setDescription("Duration (e.g. 10m, 1h, 1d)")
          .setRequired(true)
      )
      .addIntegerOption((option) =>
        option
          .setName("winners")
          .setDescription("Number of winners (1â€“10)")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option.setName("prize").setDescription("Prize").setRequired(true)
      ),
  
    run: async ({ interaction, client }) => {

    const MANAGER_ROLE = '1455535788413550814';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.editReply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

    const cd = isOnCooldown({ scope: 'giveaway-create', id: interaction.user.id, cooldownMs: 5 * 60 * 1000 });
    if (cd.active) {
      return interaction.editReply({
        content: `You can only create one giveaway every 5 minutes. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true
      });
    }
  
      const ping = "@everyone"
      const channel = interaction.options.getChannel("channel");
      const durationInput = interaction.options.getString("duration");
      const winners = interaction.options.getInteger("winners");
      const prize = interaction.options.getString("prize");
  
      const duration = ms(durationInput);
      if (!duration || duration < ms("1m  ")) {
        return interaction.editReply({
          content: "**Duration** must be longer than 1 minute.", ephemeral: true
      });
      }
  
      if (winners < 1 || winners > 10) {
        return interaction.editReply({
          content: "**Winners** must be between 1-10.", ephemeral: true
      });
      }
  
      const endDate = Date.now() + duration;

      const container = new ContainerBuilder()

      const textping = new TextDisplayBuilder()
      .setContent(
        `@everyone`
      )
      const topText = new TextDisplayBuilder()
      .setContent(
        `# ${prize}`
      )
      container.addTextDisplayComponents(topText)

      const elg = new TextDisplayBuilder()
      .setContent(
        `**To remain eligible for the prize, you must be a member of the server at the time the winner is selected.** Please note that this giveaway is independently hosted and is not sponsored, endorsed, or funded by **Bape.**`
      )
      container.addTextDisplayComponents(elg)
      const mesg = new TextDisplayBuilder()
      .setContent(
        `<:bpresent:1472159744704909393> **Prize:** ${prize}\n<:bbot:1472158865461219378> **Winners:** ${winners}\n<:bschedule:1472176312230744085> **Duration:** <t:${Math.floor(endDate / 1000)}:R>\n<:bperson:1472252980634976317> **Participants:** 0 `
      )
      container.addTextDisplayComponents(mesg)     
      container.addSeparatorComponents(new SeparatorBuilder())

  const butComp = new ButtonBuilder()
    .setCustomId(`giveawayJoin_button`)
    .setLabel('Enter Giveaway')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji("<:bconfetti:1472251467422502973>")

const open = new TextDisplayBuilder()
.setContent(
  `Make sure you meet all the requirements`
)

const section = new SectionBuilder()
.addTextDisplayComponents(open)
.setButtonAccessory(butComp)

container.addSectionComponents(section)
  
const sentMsg = await channel.send({
      flags: MessageFlags.IsComponentsV2,
      components: [textping, container]
});

      await new GiveawaysModel({
        Guild: interaction.guild.id,
        Message: sentMsg.id,
        Channel: channel.id,
        Prize: prize,
        endDate,
        HostedBy: interaction.user.id,
        Winners: winners,
        Entries: [],
        Ended: false,
      }).save();
  
      return interaction.editReply({
        content: `**Successfully** created giveaway in ${channel}!`, ephemeral: true
    });
    },
  };
  
  

