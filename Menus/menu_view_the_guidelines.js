const {
  ContainerBuilder,
  MediaGalleryBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags,
} = require("discord.js");

const bannerUrl =
  "https://cdn.discordapp.com/attachments/1455638711680110865/1469850751604887753/Courses.png?ex=698928af&is=6987d72f&hm=142e623ef435528b4b60ce8f93a50a9c87ce56c333ec3b171a63cc4f1573a47d&";
const footerImageUrl =
  "https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&";

function baseContainer(text) {
  const c = new ContainerBuilder();
  c.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([{ media: { url: bannerUrl } }])
  );
  c.addTextDisplayComponents(new TextDisplayBuilder().setContent(text));
  c.addSeparatorComponents(new SeparatorBuilder());
  c.addMediaGalleryComponents(
    new MediaGalleryBuilder().addItems([{ media: { url: footerImageUrl } }])
  );
  return c;
}

module.exports = {
  customID: "view_the_guidelines",
  async execute(interaction) {
    await interaction.update({ components: interaction.message.components });
    const value = interaction.values[0];

    if (value === "course_guidelines") {
      const container = baseContainer(
        "## Course Guidelines and Information\n\n`1.` **Refunds**\n**Every sale is final.** This means, we can't give you your Robux back once you have purchased a course.\n\n`2.` **Reselling**\nReselling any assets used in our courses are **strictly** forbidden. Serious consequences will lead if you have been caught doing this.\n\n`3.` **Course Access Removal**\nWe reserve the right to remove course access for any reason. This removal can be caused for: violation of **Terms of Services**, misuse of our course and etc."
      );
      await interaction.followUp({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        ephemeral: true,
      });
      return;
    }

    if (value === "dev_course") {
      const container = baseContainer(
        "## Development Course Information\n\nBuy this course to upgrade your skills at becoming a wonderful, skilled bot developer! Purchase this course with the button below."
      );
      container.addActionRowComponents((row) =>
        row.addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setURL("https://www.roblox.com/catalog/120370091023406")
            .setLabel("Course Purchase")
        )
      );
      await interaction.followUp({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        ephemeral: true,
      });
      return;
    }

    if (value === "brand_course") {
      const container = baseContainer(
        "## Graphical Course Information\n\nBuy this course to upgrade your skills in graphic designing, banners, logos, footers and more! Purchase this course with the button below."
      );
      container.addActionRowComponents((row) =>
        row.addComponents(
          new ButtonBuilder()
            .setStyle(ButtonStyle.Link)
            .setURL("https://www.roblox.com/catalog/137325709868113")
            .setLabel("Course Purchase")
        )
      );
      await interaction.followUp({
        flags: MessageFlags.IsComponentsV2,
        components: [container],
        ephemeral: true,
      });
    }
  },
};


