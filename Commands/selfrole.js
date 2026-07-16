const { SlashCommandBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionsBitField } = require('discord.js');
const { isOnCooldown } = require('../Utils/interactionCooldown');

const DANGEROUS_PERMISSIONS = [
    PermissionsBitField.Flags.Administrator,
    PermissionsBitField.Flags.ManageGuild,
    PermissionsBitField.Flags.ManageRoles,
    PermissionsBitField.Flags.ManageChannels,
    PermissionsBitField.Flags.BanMembers,
    PermissionsBitField.Flags.KickMembers,
    PermissionsBitField.Flags.ManageWebhooks,
    PermissionsBitField.Flags.MentionEveryone,
    PermissionsBitField.Flags.ManageMessages,
];

module.exports = {
    data: new SlashCommandBuilder()
        .setName('selfrole')
        .setDescription('Create a self-assign role button.')
        .addRoleOption(opt => opt.setName('role').setDescription('The role to assign').setRequired(true))
        .addStringOption(opt => opt.setName('emoji').setDescription('Emoji for the button').setRequired(true)),
    run: async ({ interaction, client }) => {
        const allowedRole = '1455541712230547486';
        if (!interaction.member.roles.cache.has(allowedRole)) {
            return interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        }
        const role = interaction.options.getRole('role');
        const emoji = interaction.options.getString('emoji');

        if (!role) return interaction.reply({ content: 'Invalid role provided.', ephemeral: true });
        if (role.managed) return interaction.reply({ content: 'You cannot assign managed roles.', ephemeral: true });
        if (interaction.guild.roles.everyone.id === role.id) {
            return interaction.reply({ content: 'You cannot use @everyone.', ephemeral: true });
        }

        const hasDangerous = DANGEROUS_PERMISSIONS.some(perm => role.permissions.has(perm));
        if (hasDangerous) {
            return interaction.reply({ content: 'You cannot self-assign roles with dangerous permissions (Admin, ManageRoles, ManageGuild, Ban, Kick, ManageChannels, MentionEveryone, ManageMessages, ManageWebhooks).', ephemeral: true });
        }

        if (role.position >= interaction.guild.members.me.roles.highest.position) {
            return interaction.reply({ content: 'Role is above my highest role.', ephemeral: true });
        }

        try {
            const button = new ButtonBuilder()
                .setCustomId(`selfrole_${role.id}`)
                .setLabel(role.name)
                .setStyle(ButtonStyle.Primary)
                .setEmoji(emoji);

            const row = new ActionRowBuilder().addComponents(button);

            await interaction.channel.send({ content: `Click the button to get the role: **${role.name}**!`, components: [row] });
            await interaction.reply({ content: 'Self-role button created!', ephemeral: true });

        } catch (err) {
            console.error('Error creating self-role button:', err);
            return interaction.reply({ content: 'Failed to create the button.', ephemeral: true });
        }
    },

    handleButton: async (interaction) => {
        if (!interaction.isButton()) return false;
        if (!interaction.customId.startsWith('selfrole_')) return false;

        const cd = isOnCooldown({ scope: `selfrole:${interaction.customId}`, id: interaction.user.id, cooldownMs: 5000 });
        if (cd.active) {
            return interaction.reply({ content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`, ephemeral: true });
        }

        const roleId = interaction.customId.split('_')[1];
        const member = interaction.member;

        if (!member) return interaction.reply({ content: 'Could not find your member data.', ephemeral: true });

        const role = interaction.guild.roles.cache.get(roleId);
        if (!role) return interaction.reply({ content: 'This role no longer exists.', ephemeral: true });

        const hasDangerous = DANGEROUS_PERMISSIONS.some(perm => role.permissions.has(perm));
        if (hasDangerous) {
            return interaction.reply({ content: 'This role can no longer be self-assigned (dangerous permissions detected).', ephemeral: true });
        }

        try {
            if (member.roles.cache.has(roleId)) {
                await member.roles.remove(roleId);
                await interaction.reply({ content: `Removed the role **${role.name}**.`, ephemeral: true });
            } else {
                await member.roles.add(roleId);
                await interaction.reply({ content: `You got the role **${role.name}**!`, ephemeral: true });
            }
        } catch (err) {
            console.error('Error toggling self-role:', err);
            await interaction.reply({ content: 'Failed to toggle the role. The bot may not have permission.', ephemeral: true }).catch(() => {});
        }

        return true;
    }
};

