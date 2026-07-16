const { SlashCommandBuilder, MessageFlags } = require('discord.js');

module.exports = {
    data: new SlashCommandBuilder()
        .setName('portfolio')
        .setDescription('Creates a portfolio showcase post in the forum.')
        .addUserOption(option =>
            option.setName('user')
                .setDescription('The user to showcase')
                .setRequired(true)
        )
        .addBooleanOption(option =>
            option.setName('clothing')
                .setDescription('Clothing tag')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option.setName('livery')
                .setDescription('Livery tag')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option.setName('discord_bot')
                .setDescription('Discord/Bot tag')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option.setName('graphics')
                .setDescription('Graphics tag')
                .setRequired(false)
        )
        .addBooleanOption(option =>
            option.setName('photography')
                .setDescription('Photography tag')
                .setRequired(false)
        ),
    run: async ({ interaction }) => {

const ALLOWED_ROLE_IDS = [
    '1476293350842830979',
    '1476293854712954882'
];

const member = await interaction.guild.members.fetch(interaction.user.id);

const hasPermission = member.roles.cache.some(role =>
    ALLOWED_ROLE_IDS.includes(role.id)
);

if (!hasPermission) {
    return interaction.reply({
        content: "You do not have permission to use this command.",
        ephemeral: true
    });
}
        const user = interaction.options.getUser('user');
        const showcaseChannleId = '1475596955001295000';
        const channel = interaction.guild.channels.cache.get(showcaseChannleId);
        const picture = 'https://cdn.discordapp.com/attachments/1506112098797617152/1524088328050311178/DESINGER.png?ex=6a4e795d&is=6a4d27dd&hm=2e8784dfe107487d31347cc93e77a5d64140d824badcba0baa30f30aceb6eb07&';

        const clothingTag = interaction.options.getBoolean('clothing');
        const liveryTag = interaction.options.getBoolean('livery');
        const discordBotTag = interaction.options.getBoolean('discord_bot');
        const graphicsTag = interaction.options.getBoolean('graphics');
        const photographyTag = interaction.options.getBoolean('photography');

const tagIds = {
'Clothing': '1476301914030342377', 
'Livery': '1476301861211471872',
'Discord/Bot': '1461435584882147358',
'Graphics': '1476301977234309244', 
'Photography': '1524089071641694439', };

        let appliedTags = [];

        if (clothingTag) appliedTags.push(tagIds['Clothing']);
        if (liveryTag) appliedTags.push(tagIds['Livery']);
        if (discordBotTag) appliedTags.push(tagIds['Discord/Bot']);
        if (graphicsTag) appliedTags.push(tagIds['Graphics']);
        if (photographyTag) appliedTags.push(tagIds['Photography']);

        try {
            const post = await channel.threads.create({
                name: `${user.displayName}'s Portfolio`,
                message: {
                    content: `${picture}`,
                },
                appliedTags: appliedTags, 
            });

            await interaction.channel.send({ content: `Portfolio for **@${user.tag}** has been created - ${post.url}` });
            await post.send({ content: `${user}` });
        } catch (error) {
        }
    },
};

