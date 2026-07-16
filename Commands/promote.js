const { 
    SlashCommandBuilder, 
    EmbedBuilder, 
    userMention, 
    ButtonBuilder, 
    ActionRowBuilder, 
    ButtonStyle, 
    MessageFlags 
} = require('discord.js');
const Promotion = require('../Database/Models/promotion');
async function generatePromotionId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let id;
    while (true) {
        id = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        const exists = await Promotion.findOne({ promotionId: id });
        if (!exists) break;
    }
    return id;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('promotion')
        .setDescription('Promotion system')
        .addSubcommand(sub =>
            sub.setName('issue')
               .setDescription('Issue a promotion')
               .addUserOption(o => o.setName('user').setDescription('Staff member').setRequired(true))
               .addRoleOption(o => o.setName('new-rank').setDescription('New rank').setRequired(true))
               .addStringOption(o => o.setName('reason').setDescription('Reason for promotion').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('void')
               .setDescription('Void a promotion')
               .addStringOption(o => o.setName('id').setDescription('Promotion ID (letters only)').setRequired(true))
        ),

    run: async ({ interaction }) => {
        const allowedRoles = [
            '1455542043081441322',
            '1455541712230547486',
            '1455542046289825926',
            '1455535788413550814',
            '1455536774859329762'
        ];

        const member = interaction.member || await interaction.guild.members.fetch(interaction.user.id);
        const hasRole = member.roles.cache.some(role => allowedRoles.includes(role.id));
        if (!hasRole) return interaction.reply({ content: "You don't have permission to use this command.", ephemeral: true });

        const sub = interaction.options.getSubcommand();

        try {
            if (sub === 'issue') {
                const user = interaction.options.getUser('user');
                const newRank = interaction.options.getRole('new-rank');
                const reason = interaction.options.getString('reason');
                const promotionId = await generatePromotionId();

                await Promotion.create({
                    userId: user.id,
                    issuedBy: interaction.user.id,
                    newRankId: newRank.id,
                    reason,
                    promotionId
                });

                const banner = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469851962303320266/Promotion.png?ex=698929d0&is=6987d850&hm=063f993b4582f991af6d4184335e50f1e818e9ad6cb6ac0ca5c08f5b2c37bca3&';
                const footer = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&'
                
                const bbig = new EmbedBuilder()
                .setImage(banner)
                .setColor(0xf6ffa2)

                const embed = new EmbedBuilder()
                    .setColor(0xf6ffa2)
                    .setTitle('Staff Promotion')
                    .setDescription(
                        'This user has been given a promotion by the staff team! They have consistently demonstrated hard work, dedication, and excellence, always staying on task and contributing positively to the team. This promotion reflects their outstanding performance and commitment. Congratulations on this well-deserved achievement!'
                    )
                    .setImage(footer)
                    .addFields(
                        { name: 'Staff Username', value: userMention(user.id), inline: true },
                        { name: 'New Rank', value: newRank.name, inline: true },
                        { name: 'Reason', value: reason, inline: true }
                    )
                    .setFooter({ text: `Issued by ${interaction.user.tag} • Promotion ID: #${promotionId}`, iconURL: interaction.user.displayAvatarURL() });

                const logChannels = [
                    '1455633141162049762',
                    '1455636533418655882',
                    '1455634986802872381'
                ];

                for (const id of logChannels) {
                    const ch = await interaction.client.channels.fetch(id).catch(() => null);
                    if (ch) await ch.send({ embeds: [bbig, embed] });
                }

                return interaction.reply({ content: `Successfully promoted **${user.tag}**. Promotion ID: \`${promotionId}\``, ephemeral: true });
            }

            if (sub === 'void') {
                const id = interaction.options.getString('id');
                const deleted = await Promotion.findOneAndDelete({ promotionId: id });

                if (!deleted) {
                    return interaction.reply({ content: `No promotion found with ID \`${id}\`.`, ephemeral: true });
                }

                return interaction.reply({ content: `Promotion \`${id}\` has been **voided**.`, ephemeral: true });
            }

        } catch (error) {
            console.error("Error in /promotion command:", error);
            if (!interaction.replied) return interaction.reply({ content: "An error occurred while processing your request.", ephemeral: true });
        }
    }
};

