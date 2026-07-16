const { SlashCommandBuilder, EmbedBuilder, ButtonBuilder, ActionRowBuilder, ButtonStyle } = require('discord.js');
const OrderLog = require('../Database/Models/orderlog');
const PackageLog = require('../Database/Models/packagelog');
const { getRobloxInfo } = require('../Utils/Roblox');
const noblox = require('noblox.js');

const DOCK_API = process.env.DOCK_API || "eQBdofDfA0ku.D08Wni.5vvsABPg7l75PY2HWAD5r9067zgz";
const GROUP_ID = process.env.GROUP_ID;
const ROBLOX_COOKIE = process.env.COOKIE;

const payoutEligibilityCache = new Map();

function cacheEligibleUsers(messageId, eligibleUserIds) {
    if (!messageId) return;
    payoutEligibilityCache.set(messageId, eligibleUserIds);
}

function getEligibleUsers(messageId) {
    if (!messageId) return [];
    return payoutEligibilityCache.get(messageId) || [];
}

let nobloxAuthenticated = false;
async function authenticateNoblox() {
    if (!nobloxAuthenticated && ROBLOX_COOKIE) {
        try {
            await noblox.setCookie(ROBLOX_COOKIE);
            const currentUser = await noblox.getCurrentUser();
            console.log(`Authenticated as ${currentUser.UserName}`);
            nobloxAuthenticated = true;
        } catch (err) {
            console.error('Failed to authenticate noblox:', err);
        }
    }
}

async function safeGetGroups(userId) {
    try {
        const rolesRes = await fetch(`https://groups.roblox.com/v2/users/${userId}/groups/roles`, {
            headers: { 'Accept': 'application/json' }
        });
        if (!rolesRes.ok) return [];
        const rolesBody = await rolesRes.json();
        const groupRoleData = Array.isArray(rolesBody?.data) ? rolesBody.data : [];

        let primaryGroupId = null;
        try {
            const primaryRes = await fetch(`https://groups.roblox.com/v1/users/${userId}/groups/primary/role`, {
                headers: { 'Accept': 'application/json' }
            });
            if (primaryRes.ok) {
                const primaryBody = await primaryRes.json();
                primaryGroupId = primaryBody?.group?.id ?? null;
            }
        } catch (err) {
            primaryGroupId = null;
        }

        return groupRoleData.map(data => ({
            Id: data.group.id,
            Name: data.group.name,
            MemberCount: data.group.memberCount,
            IsPrimary: data.group.id === primaryGroupId,
            Rank: data.role.rank,
            Role: data.role.name,
            RoleId: data.role.id
        }));
    } catch (err) {
        console.error(`Error fetching groups for ${userId}:`, err.message || err);
        return [];
    }
}

async function checkGroupMembershipDuration(groupId, userId) {
    try {
        if (!groupId) {
            return { inGroup: false, eligible: false, reason: 'GROUP_ID not configured' };
        }
        const cleanUserId = parseInt(userId);
        if (isNaN(cleanUserId) || cleanUserId <= 0) {
            return { inGroup: false, eligible: false, reason: 'Invalid Roblox ID' };
        }

        const groups = await safeGetGroups(cleanUserId);
        
        if (!groups || groups.length === 0) {
            return { inGroup: false, eligible: false, reason: 'Unable to fetch user groups or not in any groups' };
        }

        if (!Array.isArray(groups)) {
            return { inGroup: false, eligible: false, reason: 'Unable to fetch user groups' };
        }

        const targetGroup = groups.find(g => g.Id === parseInt(groupId));
        
        if (!targetGroup) {
            return { inGroup: false, eligible: false, reason: 'Not in the required group' };
        }

        const response = await fetch(`https://economy.roblox.com/v1/groups/${groupId}/users-payout-eligibility?userIds=${cleanUserId}`, {
            headers: {
                'Cookie': `.ROBLOSECURITY=${ROBLOX_COOKIE}`,
                'Accept': 'application/json'
            }
        });
        
        if (!response.ok) {
            let bodyText = '';
            try {
                bodyText = await response.text();
            } catch {}
            console.error(`[PayoutEligibility] HTTP ${response.status} ${response.statusText} for user ${cleanUserId}. Body: ${bodyText}`);
            return { inGroup: true, eligible: false, reason: 'Unable to verify eligibility' };
        }
        
        const result = await response.json();
        const status =
            result.usersGroupPayoutEligibility?.[cleanUserId] ??
            result.usersPayoutEligibility?.[cleanUserId];
        console.log(`[PayoutEligibility] group=${groupId} user=${cleanUserId} status=`, status, 'raw=', result);
        
        if (status === 'Eligible') {
            return { inGroup: true, eligible: true };
        } else {
            let reason = 'Ineligible for payouts';
            if (typeof status === 'string') {
                if (status.includes('Membership') || status.includes('14')) {
                    reason = 'Member for less than 14 days';
                } else if (status.includes('NotInGroup')) {
                    reason = 'Not in group';
                }
            }
            return { inGroup: true, eligible: false, reason };
        }
        
    } catch (err) {
        console.error(`Error checking membership for user ${userId}:`, err);
        return { inGroup: false, eligible: false, reason: 'Internal error checking eligibility' };
    }
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName('payouts')
        .setDescription('Payout commands')
        .addSubcommand(sub =>
            sub
                .setName('list')
                .setDescription('View order status and payouts')
        ),

    run: async ({ interaction, client }) => {
        if (!interaction.member.roles.cache.has('1455541712230547486')) {
            return interaction.reply({ content: 'You do not have permission to use this command.', ephemeral: true });
        }

        await interaction.deferReply({ ephemeral: false });

        await authenticateNoblox();

        try {
            const unpaidOrders = await OrderLog.find({ paid: 'Not Paid' });
            const unpaidPackages = await PackageLog.find({ paid: 'Not Paid' });

            if (unpaidOrders.length === 0 && unpaidPackages.length === 0) {
                return interaction.editReply({ content: 'No unpaid orders or packages found.' });
            }

            const userMap = new Map();

            for (const order of unpaidOrders) {
                if (!userMap.has(order.user_id)) {
                    userMap.set(order.user_id, { orders: [], packages: [] });
                }
                userMap.get(order.user_id).orders.push(order);
            }

            for (const pkg of unpaidPackages) {
                if (!pkg.packerId) continue;
                if (!userMap.has(pkg.packerId)) {
                    userMap.set(pkg.packerId, { orders: [], packages: [] });
                }
                userMap.get(pkg.packerId).packages.push(pkg);
            }

            const eligible = [];
            const ineligible = [];

            for (const [userId, data] of userMap.entries()) {
                try {
                    const orderTotal = data.orders.reduce((sum, o) => sum + Number(o.payAmount), 0);
                    const packageTotal = data.packages.reduce((sum, p) => sum + Number(p.packerEarning), 0);
                    const grandTotal = orderTotal + packageTotal;

                    const orderCount = data.orders.length;
                    const packageCount = data.packages.length;

                    let discordUser;
                    try {
                        discordUser = await client.users.fetch(userId);
                    } catch {
                        discordUser = null;
                    }

                    let robloxId;
                    try {
                        robloxId = await getRobloxInfo(userId, interaction, DOCK_API);
                    } catch (err) {
                        console.error(`Error getting Roblox info for ${userId}:`, err);
                        robloxId = null;
                    }

                    if (!robloxId) {
                        ineligible.push({
                            userId, discordUser, robloxId: null, robloxUsername: null,
                            grandTotal, orderTotal, packageTotal, orderCount, packageCount,
                            reason: 'Account Not Linked'
                        });
                        continue;
                    }

                    let robloxUsername = 'Unknown';
                    try {
                        robloxUsername = await noblox.getUsernameFromId(robloxId);
                    } catch (err) {
                        console.error(`Failed to fetch Roblox username for ${robloxId}:`, err);
                    }

                    let membershipCheck;
                    try {
                        membershipCheck = await checkGroupMembershipDuration(GROUP_ID, robloxId);
                    } catch (err) {
                        console.error(`Critical error in membership check for ${userId}:`, err);
                        membershipCheck = { inGroup: false, eligible: false, reason: 'Error checking membership' };
                    }

                    if (!membershipCheck.inGroup) {
                        ineligible.push({
                            userId, discordUser, robloxId, robloxUsername,
                            grandTotal, orderTotal, packageTotal, orderCount, packageCount,
                            reason: membershipCheck.reason || 'Not in required group'
                        });
                    } else if (membershipCheck.eligible) {
                        eligible.push({
                            userId, discordUser, robloxId, robloxUsername,
                            grandTotal, orderTotal, packageTotal, orderCount, packageCount
                        });
                    } else {
                        ineligible.push({
                            userId, discordUser, robloxId, robloxUsername,
                            grandTotal, orderTotal, packageTotal, orderCount, packageCount,
                            reason: membershipCheck.reason
                        });
                    }
                } catch (userErr) {
                    console.error(`Error processing user ${userId}:`, userErr);
                    continue;
                }
            }

            const totalEligibleAmount = eligible.reduce((sum, u) => sum + u.grandTotal, 0);

            const summaryEmbed = new EmbedBuilder()
                .setTitle("This week's designer payouts")
                .setColor(0xf6ffa2)
                .addFields({
                    name: 'Total Amount To Pay',
                    value: `R$${totalEligibleAmount.toLocaleString()}`,
                    inline: false
                });

            let eligibleDescription = '';
            if (eligible.length > 0) {
                for (const user of eligible) {
                    const mention = user.discordUser ? `<@${user.userId}>` : `Unknown User (${user.userId})`;
                    const profileLink = `https://www.roblox.com/users/${user.robloxId}/profile`;
                    
                    eligibleDescription += `${mention} - **[${user.robloxUsername}](${profileLink})** - R$${user.grandTotal.toLocaleString()}\n`;
                    eligibleDescription += `\`\`\`Orders: R$${user.orderTotal.toLocaleString()} (${user.orderCount}) | Packages: R$${user.packageTotal.toLocaleString()} (${user.packageCount})\`\`\`\n`;
                }
            } else {
                eligibleDescription = 'No eligible users found.';
            }

            const eligibleEmbed = new EmbedBuilder()
                .setTitle('Payout Information')
                .setDescription(eligibleDescription)
                .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png')
                .setColor(0x90ee90);

            let ineligibleDescription = '';
            if (ineligible.length > 0) {
                for (const user of ineligible) {
                    const mention = user.discordUser ? `<@${user.userId}>` : `Unknown User (${user.userId})`;
                    
                    if (user.reason === 'Account Not Linked') {
                        ineligibleDescription += `${mention} - Account Not Linked - R$${user.grandTotal.toLocaleString()}\n`;
                        ineligibleDescription += `\`\`\`Reason: Account Not Linked\`\`\`\n`;
                    } else {
                        const profileLink = `https://www.roblox.com/users/${user.robloxId}/profile`;
                        ineligibleDescription += `${mention} - **[${user.robloxUsername}](${profileLink})** - R$${user.grandTotal.toLocaleString()}\n`;
                        ineligibleDescription += `\`\`\`Orders: R$${user.orderTotal.toLocaleString()} (${user.orderCount}) | Packages: R$${user.packageTotal.toLocaleString()} (${user.packageCount})\nReason: ${user.reason}\`\`\`\n`;
                    }
                }
            } else {
                ineligibleDescription = 'No ineligible users found.';
            }

            const ineligibleEmbed = new EmbedBuilder()
                .setTitle('Ineligible Payouts')
                .setDescription(ineligibleDescription)
                .setImage('https://cdn.discordapp.com/attachments/1455638711680110865/1469850759452557354/footer.png')
                .setColor(0xFFD700);

            const button = new ButtonBuilder()
                .setCustomId('payout_markallpaid')
                .setLabel('Paid All')
                .setStyle(ButtonStyle.Primary);

            const row = new ActionRowBuilder().addComponents(button);

            const replyMsg = await interaction.editReply({
                embeds: [summaryEmbed, eligibleEmbed, ineligibleEmbed],
                components: [row]
            });
            cacheEligibleUsers(replyMsg.id, eligible.map(u => u.userId));

        } catch (error) {
            console.error('Error in payout view:', error);
            await interaction.editReply({ content: 'An error occurred while fetching payout data.' });
        }
    }
};

module.exports.cacheEligibleUsers = cacheEligibleUsers;
module.exports.getEligibleUsers = getEligibleUsers;
