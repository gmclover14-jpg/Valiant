const {
    ContainerBuilder,
    MediaGalleryBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    MessageFlags,
} = require("discord.js");

module.exports = {
    customID: "pricing",

    async execute(interaction) {

        const container = new ContainerBuilder()

            // Top Banner
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems([
                    {
                        media: {
                            url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517416036213985430/Valiant_Designs_Services.png?ex=6a3ccacf&is=6a3b794f&hm=3cb9770caf1c06a55046eda82d74a08f8b80ae16006e7a2bad4882f0d735827a&"
                        }
                    }
                ])
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Title
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`# Estimated Pricing

Please note that these are the minimum (starting) prices. Designers are allowed to charge what they feel their work is worth (within reason), especially for graphics.

If you believe a designer is overcharging, request a supervisor.`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Liveries
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:Liveries:1481455479086383337> Liveries

<:RobuxS:1481024225933525224> **140+** Law Enforcement
<:RobuxS:1481024225933525224> **160+** Fire Department
<:RobuxS:1481024225933525224> **120+** Staff (Misc)`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Clothing
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:Clothing:1481455422312419429> Clothing

<:RobuxS:1481024225933525224> **70+** Shirt
<:RobuxS:1481024225933525224> **60+** Pants
<:RobuxS:1481024225933525224> **120+** Uniform Set`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Graphics
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:Graphics:1461548737493995633> Graphics

<:RobuxS:1481024225933525224> **300+** Advanced Logo
<:RobuxS:1481024225933525224> **150+** Simple Logo
<:RobuxS:1481024225933525224> **120+** Banners (Per)`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Discord
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:Discord:1507716788312608888> Discord Services

<:RobuxS:1481024225933525224> **700+** Full Server
<:RobuxS:1481024225933525224> **400+** Handbooks
<:RobuxS:1481024225933525224> **(TBD)** Custom Requests`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Bot
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:Bot:1515766155497705702> Bot Services

<:RobuxS:1481024225933525224> **500+** Small Bot
<:RobuxS:1481024225933525224> **1000+** Custom Bot
<:RobuxS:1481024225933525224> **200+** Code Snippets`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // ELS
            .addTextDisplayComponents(
                new TextDisplayBuilder().setContent(
`## <:ELS:1519830672649490582> ELS (Under Graphics)

<:RobuxS:1481024225933525224> **100+** Full Set
<:RobuxS:1481024225933525224> **50+** 2 Codes
<:RobuxS:1481024225933525224> **50+** 1 Code`
                )
            )

            .addSeparatorComponents(new SeparatorBuilder())

            // Footer
            .addMediaGalleryComponents(
                new MediaGalleryBuilder().addItems([
                    {
                        media: {
                            url: "https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a3e1d87&is=6a3ccc07&hm=1004c2985eb2fbd85bf16d5a4c11fc973a7e279ebc36d58140b56cac3578800b&"
                        }
                    }
                ])
            );

        await interaction.reply({
            flags: MessageFlags.IsComponentsV2 | MessageFlags.Ephemeral,
            components: [container],
        });
    },
};