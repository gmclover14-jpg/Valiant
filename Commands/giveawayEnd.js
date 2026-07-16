const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    ContainerBuilder,
    TextDisplayBuilder,
    MediaGalleryBuilder,
    SeparatorBuilder,
    SectionBuilder,
    MessageFlags,
    Message,
  } = require("discord.js");
  const GiveawaysModel = require("../Database/Models/giveaway-sch");
  
  function selectWinners(arr, count) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr.slice(0, count);
  }
  
  module.exports = {

    defer: true,
  
    data: new SlashCommandBuilder()
      .setName("giveaway-end")
      .setDescription("Ends an active giveaway.")
      .addStringOption((o) =>
        o.setName("message").setDescription("Message ID").setRequired(true)
      ),
  
    run: async ({ interaction, client }) => {

    const MANAGER_ROLE = '1455535788413550814';

    if (!interaction.member.roles.cache.has(MANAGER_ROLE)) {
      return interaction.editReply({
        content: 'You do not have permission to use this command.',
        ephemeral: true
      });
    }

      const msgId = interaction.options.getString("message");
      const giveaway = await GiveawaysModel.findOne({ Message: msgId });
  
      if (!giveaway) {
        return await interaction.editReply({
          content: "No **giveaway information** found!", ephemeral: true
      });
      }
  
      if (giveaway.Ended) {
        return await interaction.editReply({
        content: "This giveaway **has already** ended!", ephemeral: true
      });
      }
  
      const winnersArray = selectWinners(giveaway.Entries, giveaway.Winners);
      const winners = winnersArray.map((w) => `<@${w}>`).join(", ");
  
      const channel = await client.channels
        .fetch(giveaway.Channel)
        .catch(async () => {
          await GiveawaysModel.deleteOne({ Message: giveaway.Message });
          return null;
        });
  
      if (!channel) return;
  
      const message = await channel.messages
        .fetch(giveaway.Message)
        .catch(async () => {
          await GiveawaysModel.deleteOne({ Message: giveaway.Message });
          return null;
        });
  
      if (!message) return;

      const container = new ContainerBuilder()

      const textping = new TextDisplayBuilder()
      .setContent(
        `@everyone`
      )

      const topText = new TextDisplayBuilder()
      .setContent(
        `# ${giveaway.Prize}`
      )
      container.addTextDisplayComponents(topText)

      const elg = new TextDisplayBuilder()
      .setContent(
        `**To remain eligible for the prize, you must be a member of the server at the time the winner is selected.** Please note that this giveaway is independently hosted and is not sponsored, endorsed, or funded by **Bape.**`
      )
      container.addTextDisplayComponents(elg)
      const mesg = new TextDisplayBuilder()
      .setContent(
        `<:bpresent:1472159744704909393> **Prize:** ${giveaway.Prize}\n<:bbot:1472158865461219378> **Winners:** ${winners}\n<:bschedule:1472176312230744085> **Duration:** <t:${Math.floor(giveaway.endDate / 1000)}:R>\n<:bperson:1472252980634976317> **Participants:** ${giveaway.Entries.length}`
      )
      container.addTextDisplayComponents(mesg)  
      container.addSeparatorComponents(new SeparatorBuilder())

  const butComp = new ButtonBuilder()
    .setCustomId(`giveawayJoin_${giveaway.Message}`)
    .setLabel('Enter Giveaway')
    .setDisabled(true)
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
  
      await message.edit({ 
            flags: MessageFlags.IsComponentsV2,
            components: [textping, container] 
          });
  
      const reply =
        winnersArray.length > 0
          ? `**Congratulations** to ${winners} for winning the **${giveaway.Prize}**!`
          : "No valid entries.";
  
      await message.reply(reply);
  
      giveaway.Ended = true;
      await giveaway.save();
  
      return await interaction.editReply({
      content: "**Successfully** ended the giveaway!", ephemeral: true
    });
    },
  };
  
  


