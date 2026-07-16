const { 
    SlashCommandBuilder, 
    EmbedBuilder, 
    userMention, 
    MessageFlags 
} = require('discord.js');
const Infraction = require('../Database/Models/infraction');

async function generateInfractionId() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    let id;
    while (true) {
        id = Array.from({ length: 6 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
        const exists = await Infraction.findOne({ infractionId: id });
        if (!exists) break;
    }
    return id;
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('infract')
        .setDescription('Infraction system')
        .addSubcommand(sub =>
            sub.setName('issue')
               .setDescription('Issue an infraction')
               .addUserOption(o => o.setName('user').setDescription('Designer').setRequired(true))
               .addStringOption(o => 
                    o.setName('punishment')
                     .setDescription('Punishment')
                     .setRequired(true)
                     .addChoices(
                         { name: 'Notice', value: 'Notice' },
                         { name: 'Warning', value: 'Warning' },
                         { name: 'Strike', value: 'Strike' },
                         { name: 'Suspension', value: 'Suspension' },
                         { name: 'Under Investigation', value: 'Under Investigation' },
                         { name: 'Termination', value: 'Termination' },
                         { name: 'Staff Blacklist', value: 'Staff Blacklist' }
                     )
                )
               .addStringOption(o => o.setName('reason').setDescription('Reason').setRequired(true))
        )
        .addSubcommand(sub =>
            sub.setName('void')
               .setDescription('Void an infraction')
               .addStringOption(o => o.setName('id').setDescription('Infraction ID (letters only)').setRequired(true))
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
                const punishment = interaction.options.getString('punishment');
                const reason = interaction.options.getString('reason');
                const infractionId = await generateInfractionId();

                await Infraction.create({
                    userId: user.id,
                    issuedBy: interaction.user.id,
                    punishment,
                    reason,
                    infractionId
                });

                const banner = 'https://cdn.discordapp.com/attachments/1455638711680110865/1469851961930023117/Infraction.png?ex=698929d0&is=6987d850&hm=de6844878b8ca2e7a72ca3f8b0984017db4ad53630d0b49d7a56fc773a41c7ba&';

                const bannerEmbed = new EmbedBuilder()
                    .setColor(0xf6ffa2)
                    .setImage(banner);

                const infoEmbed = new EmbedBuilder()
                    .setColor(0xf6ffa2)
                    .setTitle('Staff Infraction')
                    .setImage("https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png?ex=698928b1&is=6987d731&hm=f10cb5332af5677aecd3ca8fce6c58b24cdc78089c814f28481003205bc1a51c&")
                    .setDescription(
                        'This user has received a punishment from the HR team. This action is meant to encourage reflection and improvement, helping the user understand how their behavior violated our guidelines so they can make better choices moving forward and contribute positively to the community.'
                    )
                    .addFields(
                        { name: 'Staff Username', value: userMention(user.id), inline: true },
                        { name: 'Punishment', value: punishment, inline: true },
                        { name: 'Reason', value: reason, inline: true }
                    )
                    .setFooter({ text: `Issued by ${interaction.user.tag} • Infraction ID: #${infractionId}`, iconURL: interaction.user.displayAvatarURL() });

                const logChannels = [
                    '1455633179539931247',
                    '1455636533418655882',
                    '1455634986802872381'
                ];

                for (const id of logChannels) {
                    const ch = await interaction.client.channels.fetch(id).catch(() => null);
                    if (ch) await ch.send({ embeds: [bannerEmbed, infoEmbed] });
                }

                return interaction.reply({ content: `Successfully infracted **${user.tag}**. Infraction ID: \`${infractionId}\``, ephemeral: true });
            }

            if (sub === 'void') {
                const id = interaction.options.getString('id').toUpperCase();
                const deleted = await Infraction.findOneAndDelete({ infractionId: id });

                if (!deleted) {
                    return interaction.reply({ content: `No infraction found with ID \`${id}\`.`, ephemeral: true });
                }

                return interaction.reply({ content: `Infraction \`${id}\` has been **voided**.`, ephemeral: true });
            }

        } catch (error) {
            console.error("Error in /infract command:", error);
            if (!interaction.replied) return interaction.reply({ content: "An error occurred while processing your request.", ephemeral: true });
        }
    }
};

