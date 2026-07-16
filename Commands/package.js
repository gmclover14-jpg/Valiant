
  const requiredRoleId = "1455554818411073771";

  

  const {
    SlashCommandBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    ContainerBuilder,
    TextDisplayBuilder,
    MediaGalleryBuilder,
    SectionBuilder,
    SeparatorBuilder,
  } = require("discord.js");
  const Package = require("../Database/Models/Staff/package");
  const { saveDraft } = require("../Utils/Packages/packageDraftStore");
  const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&'
  async function sendPackageList(interaction, page = 1) {
    const packages = await Package.find({}).sort({ updatedAt: -1 });

    if (!packages.length) {
      const emptyMsg = { content: "No packages are currently saved.", flags: MessageFlags.Ephemeral };
      return interaction.deferred || interaction.replied ? interaction.editReply(emptyMsg) : interaction.reply(emptyMsg);
    }

    const ITEMS_PER_PAGE = 5;
    const totalPages = Math.ceil(packages.length / ITEMS_PER_PAGE);
    const start = (page - 1) * ITEMS_PER_PAGE;
    const end = start + ITEMS_PER_PAGE;
    const pageItems = packages.slice(start, end);

    const container = new ContainerBuilder();

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
      `# Available Packages (${packages.length})`
    ));

    let description = "";
    pageItems.forEach((pkg, index) => {
      const rank = start + index + 1;
      const title = pkg.purchaselink ? `[${pkg.name}](${pkg.purchaselink})` : pkg.name;
      const packer = pkg.packerId ? `<@${pkg.packerId}>` : "N/A";
      
      description += `**${rank}. ${title}**\n` +
                     `<:broblox:1472159530497474645> Price: ${pkg.price} | <:bperson:1472252980634976317> Designer: ${packer}\n` +
                     `Asset ID: \`${pkg.assetId || "N/A"}\`\n\n`;
    });

    container.addTextDisplayComponents(new TextDisplayBuilder().setContent(description));

    const leftBtn = new ButtonBuilder()
      .setCustomId(`pkg_list_page_${page - 1}`)
      .setEmoji('<:arrow2:1472255635784601711>')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page <= 1);

    const counterBtn = new ButtonBuilder()
      .setCustomId('pkg_list_counter')
      .setLabel(`${page}/${totalPages}`)
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(true);

      const rightBtn = new ButtonBuilder()
        .setCustomId(`pkg_list_page_${page + 1}`)
      .setEmoji('<:arrow:1466841166258376898>')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page >= totalPages);

    container.addActionRowComponents(row => row.addComponents(leftBtn, counterBtn, rightBtn));

    const payload = {
      flags: MessageFlags.IsComponentsV2,
      components: [container],
      ephemeral: true
    };

    if (interaction.replied || interaction.deferred) {
      await interaction.editReply({ payload });
    } else {
      await interaction.editReply({ payload });
    }
  }


  const {
    sanitizePackageDraft,
    buildPreviewEmbed,
    buildPublicPackageEmbed,
    extractAssetId,
  } = require("../Utils/Packages/packageUtils");
  
  function packageEmbedFromDocument(pkg) {
    return buildPublicPackageEmbed({
      name: pkg.name,
      purchaselink: pkg.purchaselink,
      packerId: pkg.packerId,
      price: pkg.price,
      assetId: pkg.assetId,
      items: pkg.items,
    });
  }

  module.exports = {

    defer: true,

    sendPackageList,
    data: new SlashCommandBuilder()
      .setName("package")
      .setDescription("Manage package drafts, publishing, and catalog cleanup.")
      .addSubcommand((sub) =>
        sub
          .setName("create")
          .setDescription("Start a new package draft with an editable preview.")
      )
  .addSubcommand((sub) =>
    sub
      .setName("send")
      .setDescription("Publish a saved package to the forum channel.")
      .addStringOption((option) =>
        option
          .setName("package")
          .setDescription("Select the package to publish.")
          .setRequired(true)
          .setAutocomplete(true)
      )
      .addAttachmentOption((option) =>
        option
          .setName("image")
          .setDescription("Preview image for the forum post.")
          .setRequired(true)
      )
      .addAttachmentOption((option) =>
        option
          .setName("zip_file")
          .setDescription("Downloadable file that will be DMed after claiming.")
          .setRequired(true)
      )
      .addStringOption((option) =>
        option
          .setName("forum")
          .setDescription("Select the forum to post the package in.")
          .setRequired(true)
          .addChoices(
            { name: "Development", value: "1455560736683200617" },
            { name: "Branding", value: "1455560643381039135" },
            { name: "Liveries", value: "1455560798436069569" },
            { name: "Clothing", value: "1455560819067588691" }
          )
      )
  )
      .addSubcommand((sub) =>
        sub
          .setName("delete")
          .setDescription("Remove a saved package from the catalog.")
          .addStringOption((option) =>
            option
              .setName("package")
              .setDescription("Select the package to delete.")
              .setRequired(true)
              .setAutocomplete(true)
          )
      )
      .addSubcommand((sub) =>
        sub
          .setName("list")
          .setDescription("Show a snapshot of recently updated packages.")
      ),

    autocomplete: async function (interaction) {
  if (!interaction.isAutocomplete) return;

      const subcommand = interaction.options.getSubcommand();
      if (!["send", "delete"].includes(subcommand)) return;

      const focused = interaction.options.getFocused(true);
      if (focused.name !== "package") return;

      const query = focused.value?.toLowerCase() ?? "";
      const packages = await Package.find({}).sort({ updatedAt: -1 }).limit(25);

      const filtered = packages
        .filter((pkg) => pkg.name.toLowerCase().includes(query))
        .slice(0, 25)
        .map((pkg) => ({
          name: pkg.name,
          value: pkg.name,
        }));

      await interaction.respond(filtered);
    },

    run: async ({ interaction, client }) => {
      if (!interaction.member.roles.cache.has(requiredRoleId)) {
        return interaction.reply({
          content: "You don't have permission to use this command.",
          flags: MessageFlags.Ephemeral,
        });
      }

      const subcommand = interaction.options.getSubcommand();

      if (subcommand === "create") {
        const previewDraft = sanitizePackageDraft({
          name: "",
          purchaselink: "",
          packer: "",
          price: "",
          items: "",
        });
        saveDraft(interaction.user.id, previewDraft);

        const previewContainer = buildPreviewEmbed(previewDraft);

        const editButton = new ButtonBuilder()
          .setCustomId("editPackage")
          .setLabel("Edit Details")
          .setStyle(ButtonStyle.Secondary);

        const submitButton = new ButtonBuilder()
          .setCustomId("submitPackage")
          .setLabel("Submit")
          .setStyle(ButtonStyle.Success)
          .setDisabled(previewDraft.issues.length > 0);

        const buttons = new ActionRowBuilder().addComponents(
          editButton,
          submitButton
        );

        const instructionText = new TextDisplayBuilder().setContent(
          "### Package Creation\nUse the edit button to fill in details. Only once you have filled in **all** details will you be able to press **submit.**"
        );

        const instructionContainer = new ContainerBuilder();
        instructionContainer.addTextDisplayComponents(instructionText);

        return interaction.editReply({
          flags: MessageFlags.IsComponentsV2,
          components: [instructionContainer, previewContainer, buttons],
          ephemeral: true
        });
      }
      
    if (subcommand === "send") {
      const packageName = interaction.options.getString("package");
      const image = interaction.options.getAttachment("image");
      const file = interaction.options.getAttachment("zip_file");
      const forumId = interaction.options.getString("forum");

      const packageData = await Package.findOne({ name: packageName });

      if (!packageData) {
        const notFoundContainer = new ContainerBuilder();
        notFoundContainer.addTextDisplayComponents(
          new TextDisplayBuilder().setContent(
            `## Package Not Found\nNo saved package named **${packageName}**.`
          )
        );

        return interaction.editReply({
          flags: MessageFlags.IsComponentsV2,
          components: [notFoundContainer],
          ephemeral: true
        }); 
      }

      if (!packageData.assetId) {
        packageData.assetId = extractAssetId(packageData.purchaselink);
        await packageData.save();
      }

      const forum = await interaction.client.channels.fetch(forumId);
      const thread = await forum.threads.create({
        name: packageData.name,
        message: { files: [image.url] },
      });

      const container = new ContainerBuilder();

      const mainText = new TextDisplayBuilder().setContent(
        `## [${packageData.name}](${packageData.purchaselink || 'https://discord.com'})\n` +
        `<:bperson:1472252980634976317> Designer: <@${packageData.packerId}>\n` +
        `<:broblox:1472159530497474645> Price: R$${packageData.price}\n` +
        `### **Included Items**\n${packageData.items}\n`
      );

        const packageButton = new ButtonBuilder()
        .setLabel("Claim Package")
        .setStyle(ButtonStyle.Primary)
        .setCustomId("claimPackage");

        const text = new TextDisplayBuilder()
        .setContent(
          `<:bwebsite:1472158817356877835> **Click Claim Package to receive your package!**`
        )

        const Section = new SectionBuilder()
        .addTextDisplayComponents(text)
        .setButtonAccessory(packageButton)

      const footerImage = new MediaGalleryBuilder().addItems([
        {
          media: {
            url: footer
          }
        }
      ]) 
      container.addTextDisplayComponents(mainText)
      container.addSectionComponents(Section)
      container.addSeparatorComponents(new SeparatorBuilder())
      container.addMediaGalleryComponents(footerImage);


      const sentMessage = await thread.send({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        allowedMentions: { parse: [] },
      });

      packageData.messageId = sentMessage.id;
      packageData.downloadFile = {
        url: file.url,
        name: file.name,
      };
      await packageData.save();

      const publishContainer = new ContainerBuilder();
      const publishText = new TextDisplayBuilder().setContent(
        `## [${packageData.name}](${packageData.purchaselink || 'https://discord.com'}) has been published!\n\n` +
        `Posted in ${forum}.\n` +
        (thread?.url ? `[Open Forum Thread](${thread.url})` : "")
      );
      publishContainer.addTextDisplayComponents(publishText);

      return interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [publishContainer],
        ephemeral: true
      });
    }

      if (subcommand === "delete") {
        const packageName = interaction.options.getString("package");
        const deleted = await Package.findOneAndDelete({ name: packageName });

        if (!deleted) {

          const container = new ContainerBuilder()

          container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
            `## Package Not Found\nWe could not find a package called **${packageName}** logged/saved in our database.`
          ))

          return interaction.editReply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
          });
        }

          const container = new ContainerBuilder()

          container.addTextDisplayComponents(new TextDisplayBuilder().setContent(
            `## Package Removed\nThe package **${packageName}** has been removed from our database and catalog.`
          ))

          return interaction.editReply({
            components: [container],
            flags: MessageFlags.IsComponentsV2,
            ephemeral: true
          });
      }

  if (subcommand === "list") {
    return sendPackageList(interaction, 1);
  }
    },
  };