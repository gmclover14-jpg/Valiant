const {
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  MediaGalleryBuilder,
  EmbedBuilder,
} = require("discord.js");
const { isOnCooldown } = require("../Utils/interactionCooldown.js");
const { getRobloxInfo } = require("../Utils/Roblox");
const Package = require("../Database/Models/Staff/package.js");
const PackageLog = require("../Database/Models/packagelog.js");

const FOOTER_IMAGE =
  "https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&";
const PACKAGE_LOG_CHANNEL = "1464639754049028338";

function capitalize(text) {
  if (!text) return "Unknown";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function packageContainer(title, description) {
  const container = new ContainerBuilder();
  container.addTextDisplayComponents(
    new TextDisplayBuilder().setContent(`## ${title}`),
    new TextDisplayBuilder().setContent(description)
  );
  container.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([{ media: { url: FOOTER_IMAGE } }])
  );
  return container;
}

async function userHasAsset(robloxId, assetId) {
  try {
    const res = await fetch(
      `https://inventory.roblox.com/v1/users/${robloxId}/items/0/${assetId}/is-owned`
    );
    if (res.status === 403 || res.status === 404) return false;
    if (!res.ok) return false;
    const data = await res.json();
    return data === true;
  } catch {
    return false;
  }
}

module.exports = {
  customID: "claimPackage",
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: "claimPackage",
      id: interaction.user.id,
      cooldownMs: 30000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const message = interaction.message;
    if (!message) {
      await interaction.reply({
        content: "Original message not found.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const packageData = await Package.findOne({ messageId: message.id });
    if (!packageData) {
      await interaction.reply({
        content: "That package is no longer available.",
        flags: MessageFlags.Ephemeral,
      });
      return;
    }

    const existingClaim = packageData.claims?.find(
      (c) => c.userId === interaction.user.id
    );
    if (existingClaim) {
      const dmLink =
        existingClaim.dmChannelId && existingClaim.dmMessageId
          ? `https://discord.com/channels/@me/${existingClaim.dmChannelId}/${existingClaim.dmMessageId}`
          : null;

      await interaction.reply({
        flags: MessageFlags.IsComponentsV2,
        components: [
          packageContainer(
            `${packageData.name} Already Delivered`,
            [
              "You've already received this download.",
              dmLink
                ? `[Open your original DM delivery](${dmLink})`
                : "Check your DMs for the original delivery.",
              "",
              "*Need it resent? Contact us, open a support ticket.*",
            ].join("\n")
          ),
        ],
        ephemeral: true,
      });
      return;
    }

    await interaction.deferReply({ flags: MessageFlags.Ephemeral });

    const robloxId = await getRobloxInfo(
      interaction.user.id,
      interaction,
      process.env.DOCK_API
    );
    if (!robloxId) {
      await interaction.editReply({
        content:
          "> Please link your Roblox account: [here](https://api.docksys.xyz/v1/api/verify/discord)",
      });
      return;
    }

    if (!packageData.assetId) {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [
          packageContainer(
            "Asset ID Missing",
            "This package doesn't have an asset ID configured. Please contact support."
          ),
        ],
      });
      return;
    }

    if (!(await userHasAsset(robloxId, packageData.assetId))) {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [
          packageContainer(
            "Ownership Not Verified",
            [
              "We could not confirm the item in your Roblox inventory.",
              "",
              "Make sure the purchase succeeded and your inventory privacy allows verification.",
            ].join("\n")
          ),
        ],
      });
      return;
    }

    if (!packageData.downloadFile?.url) {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [
          packageContainer(
            "Download Missing..",
            "This package does not contain a download file. Please open a support ticket for help."
          ),
        ],
      });
      return;
    }

    try {
      await interaction.user.send({
        files: [
          {
            attachment: packageData.downloadFile.url,
            name: packageData.downloadFile.name,
          },
        ],
      });

      const deliveryContainer = packageContainer(
        `${packageData.name} Delivered`,
        [
          `Thank you for purchasing **${packageData.name}**.\n`,
          packageData.purchaselink
            ? `[Revisit The Package Listing](${packageData.purchaselink})\n`
            : null,
          "Your package file has been sent above for downloading.\n",
          "*Questions about the files? Reach out to valiant's support team / open a ticket.*",
        ]
          .filter(Boolean)
          .join("\n")
      );

      const dmMessage = await interaction.user.send({
        flags: MessageFlags.IsComponentsV2,
        components: [deliveryContainer],
      });

      packageData.claims = packageData.claims ?? [];
      packageData.claims.push({
        userId: interaction.user.id,
        dmChannelId: dmMessage.channel.id,
        dmMessageId: dmMessage.id,
        claimedAt: new Date(),
      });
      await packageData.save();

      try {
        const logChannel = await interaction.client.channels.fetch(
          PACKAGE_LOG_CHANNEL
        );
        if (logChannel) {
          const priceWithTax = Number(packageData.price);
          const packerEarning = Math.round(priceWithTax * 0.6);

          const header = new EmbedBuilder()
            .setImage(
              "https://cdn.discordapp.com/attachments/1455638711680110865/1469850667580522547/Staff_Backend.png?ex=6989289b&is=6987d71b&hm=85b57486fc7a0959176bc48da30b81618bab7bd9dc441867cb608c753abcab65&"
            )
            .setColor(0xf6ffa2);

          const logEmbed = new EmbedBuilder()
            .setColor(0xf6ffa2)
            .setTitle("Package Claim Log")
            .setDescription(
              "This is an __automated__ package log. Payouts are on **weekends.**"
            )
            .addFields(
              {
                name: "Packer",
                value: packageData.packerId
                  ? `<@${packageData.packerId}>`
                  : "Unknown Packer",
                inline: true,
              },
              {
                name: "Customer",
                value: `<@${interaction.user.id}>`,
                inline: true,
              },
              { name: "Package", value: packageData.name, inline: true },
              {
                name: "Type",
                value: capitalize(interaction.channel?.parent?.name),
                inline: true,
              },
              {
                name: "Price w/ Tax",
                value: `R$${priceWithTax.toLocaleString()}`,
                inline: true,
              },
              {
                name: "Packer Earning",
                value: `R$${packerEarning.toLocaleString()}`,
                inline: true,
              }
            )
            .setImage(FOOTER_IMAGE)
            .setTimestamp();

          await logChannel.send({
            content: packageData.packerId
              ? `<@${packageData.packerId}>`
              : "Unknown Packer..",
            embeds: [header, logEmbed],
          });

          await PackageLog.create({
            packageId: packageData._id.toString(),
            packerId: packageData.packerId,
            customerUserId: interaction.user.id,
            packageName: packageData.name,
            priceWithTax,
            packerEarning,
            claimedAt: new Date(),
            paid: "Not Paid",
          });
        }
      } catch (logErr) {
        console.error("Package log failed:", logErr);
      }

      await interaction.editReply({
        content: "Check your DMs - the download file has been sent.",
      });
    } catch {
      await interaction.editReply({
        flags: MessageFlags.IsComponentsV2,
        components: [
          packageContainer(
            "DM Delivery Failed",
            "I couldn't DM you. Enable DMs and try claiming again."
          ),
        ],
      });
    }
  },
};


