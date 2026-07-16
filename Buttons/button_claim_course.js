const { isOnCooldown } = require("../Utils/interactionCooldown");

const DOCK_API = "eQBdofDfA0ku.D08Wni.5vvsABPg7l75PY2HWAD5r9067zgz";
const COURSE_ITEMS = { bot: 120370091023406 };
const COURSE_ROLES = { bot: "1457136488499122442" };

async function getRobloxId(discordId, guildId) {
  try {
    const res = await fetch(
      `https://api.docksys.xyz/api/v1/public/discord-to-roblox?discordId=${discordId}&guildId=${guildId}`,
      { headers: { Authorization: `Bearer ${DOCK_API}` } }
    );
    const data = await res.json();
    if (!res.ok) return null;
    return data.data?.robloxId || null;
  } catch {
    return null;
  }
}

async function getRobloxUsername(robloxId) {
  try {
    const res = await fetch(`https://users.roblox.com/v1/users/${robloxId}`);
    if (!res.ok) return null;
    const data = await res.json();
    return data.username || null;
  } catch {
    return null;
  }
}

async function userHasAsset(robloxId, assetId) {
  try {
    const res = await fetch(
      `https://inventory.roblox.com/v1/users/${robloxId}/items/Asset/${assetId}/is-owned`
    );
    if (!res.ok) return false;
    const text = await res.text();
    return text.trim() === "true";
  } catch {
    return false;
  }
}

module.exports = {
  customID: "claim_course",
  async execute(interaction) {
    const cd = isOnCooldown({
      scope: "claim_course",
      id: interaction.user.id,
      cooldownMs: 30000,
    });
    if (cd.active) {
      await interaction.reply({
        content: `Slow down. Try again in ${Math.ceil(cd.remainingMs / 1000)}s.`,
        ephemeral: true,
      });
      return;
    }
    await interaction.deferReply({ ephemeral: true });

    const robloxId = await getRobloxId(interaction.user.id, interaction.guildId);
    if (!robloxId) {
      await interaction.followUp({
        content:
          'Please make sure you are verified with Dock, once verified, try clicking "Claim a Course" again. Verify here: <#1455559245771833354>',
        ephemeral: true,
      });
      return;
    }

    const ownedCourses = [];
    for (const [key, assetId] of Object.entries(COURSE_ITEMS)) {
      const owns = await userHasAsset(robloxId, assetId);
      if (owns) ownedCourses.push(key);
    }

    if (ownedCourses.length === 0) {
      const robloxUsername = (await getRobloxUsername(robloxId)) || "Undefined";
      await interaction.followUp({
        content: `You do not own this course item yet. If you believe this is incorrect, please ensure the purchase was made on the account **[${robloxUsername}](https://www.roblox.com/users/${robloxId}/profile)**. Make sure your Roblox inventory is set to **public.** If this issue still persists, please contact our support team.`,
        ephemeral: true,
      });
      return;
    }

    try {
      const member = await interaction.guild.members.fetch(interaction.user.id);
      for (const courseKey of ownedCourses) {
        const roleId = COURSE_ROLES[courseKey];
        if (!member.roles.cache.has(roleId)) await member.roles.add(roleId);
      }

      const formatted = ownedCourses
        .map((c) => c.charAt(0).toUpperCase() + c.slice(1) + " Course Access")
        .join(", ");

      await interaction.followUp({
        content: `Successfully claimed the following course access: **${formatted}**. You now have access to the course channels.`,
        ephemeral: true,
      });
    } catch (err) {
      console.error("Role assignment error:", err);
      await interaction.followUp({
        content: "There was an error assigning your role. Please contact support.",
        ephemeral: true,
      });
    }
  },
};



