const { 
    GatewayIntentBits,
    Partials,
    MediaGalleryBuilder,
    MediaGalleryItemBuilder,
    TextDisplayBuilder,
    SeparatorBuilder,
    SeparatorSpacingSize,
    ContainerBuilder,
    MessageFlags,
    ButtonBuilder,
    ButtonStyle,
    SectionBuilder,
    ActionRowBuilder,
    EmbedBuilder,
    ActionRow,
    row
} = require("discord.js");
const { getRobloxInfo } = require("../../Utils/docksystem");
const { isOnCooldown } = require("../../Utils/interactionCooldown");
require("dotenv").config();
const PREFIX = "-";
const ADD_ROLE_ID = "1476297615263137915";
const REMOVE_ROLE_ID = "1517415297106313236";
const LOG_CHANNEL_ID = "1506145322076864612";
module.exports = (client) => {
client.once("ready", () => {
    console.log(`${client.user.tag} is online! Verification system ready.`);
});

client.on("messageCreate", async (message) => {
    if (message.author.bot) return;
    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    if (command === "verify") {
        try {
            await message.delete();

            const container = new ContainerBuilder()
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder().setURL(
                            "https://cdn.discordapp.com/attachments/1506112098797617152/1517417265782587534/05255a57-4c46-455b-90de-87e656e12d8a.png?ex=6a363474&is=6a34e2f4&hm=551639c5b662e68f4e43d6830178fd17c58007539b156bf0b8dce7cdeb0b0a28&"
                        )
                    )
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent("## Verification Panel")
                )
                .addTextDisplayComponents(
                    new TextDisplayBuilder().setContent(
                        "At **Valiant**, we use **Dock Systems** to securely verify our members. To gain access to the rest of the server, you must verify your Roblox account. Click the **Begin Verification** button below to start the verification process."
                    )
                )
                .addMediaGalleryComponents(
                    new MediaGalleryBuilder().addItems(
                        new MediaGalleryItemBuilder().setURL(
                            'https://cdn.discordapp.com/attachments/1506112098797617152/1517417346300645436/Valiant_Designs_Embed_Footer.png?ex=6a363487&is=6a34e307&hm=9cb94347505bb1f83a7a86fd3ba5373907424a4607abcae89c4901c590a7821b&'
                        )
                    )
                )

                                .addSeparatorComponents(
                    new SeparatorBuilder()
                        .setDivider(true)
                )
              
                container.addActionRowComponents( row => (
                    row.addComponents( new ButtonBuilder()
                                .setCustomId("start-verify")
                                .setLabel("Verify")
                                .setStyle(ButtonStyle.Primary),

                                new ButtonBuilder()
                                .setLabel('Valiant Systems')
                                .setStyle(ButtonStyle.Secondary)
                                .setEmoji('<:Valiant:1517417783648845936>')
                                .setCustomId('blah')
                                .setDisabled(true)                            
                            )
                )
            );

            await message.channel.send({
                flags: MessageFlags.IsComponentsV2,
                components: [container]
            });

        } catch (err) {
            console.error("Error sending verification panel:", err);
        }
    }
});
};



