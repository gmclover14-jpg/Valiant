const { 
  ContainerBuilder, 
  TextDisplayBuilder, 
  SeparatorBuilder
} = require("discord.js");

const PACKAGE_ATTENTION_COLOR = 0xf6ffa2;
const PACKAGE_COLOR = 0xf6ffa2;

const MARKDOWN_LINK = /^\s*\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)\s*$/i;

function trimString(value) {
  return typeof value === "string" ? value.trim() : "";
}

function ensureHttps(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  return `https://${url}`;
}

function normalizePurchaseLink(rawValue) {
  const value = trimString(rawValue);
  if (!value) {
    return { url: "", label: "" };
  }

  const markdownMatch = value.match(MARKDOWN_LINK);
  if (markdownMatch) {
    return {
      url: ensureHttps(markdownMatch[2]),
      label: trimString(markdownMatch[1]),
    };
  }

  return { url: ensureHttps(value), label: "" };
}

function parsePackerId(rawValue) {
  const value = trimString(rawValue);
  if (!value) return "";

  const mentionMatch = value.match(/<@!?(?<id>\d{5,})>/);
  if (mentionMatch?.groups?.id) return mentionMatch.groups.id;

  const digitsMatch = value.match(/\d{5,}/);
  if (digitsMatch) return digitsMatch[0];

  return "";
}

function extractAssetId(rawLink) {
  if (!rawLink) return null;

  const link = String(rawLink).trim();

  try {
    const url = new URL(link);

    const segments = url.pathname.split("/").filter(Boolean);
    for (const segment of segments) {
      if (/^\d+$/.test(segment)) return Number(segment);
    }

    const searchKeys = ["assetId", "id", "itemId", "gamepassId"];
    for (const key of searchKeys) {
      const value = url.searchParams.get(key);
      if (value && /^\d+$/.test(value)) return Number(value);
    }
  } catch (_) {}

  const fallback = link.match(/(\d{4,})/);
  return fallback ? Number(fallback[1]) : null;
}

function formatItems(rawValue) {
  const cleanValue = trimString(rawValue);
  if (!cleanValue) return { itemsList: [], display: "" };

  const splitItems = cleanValue
    .split(/[\r\n]+|,/)
    .map((item) => item.trim())
    .filter(Boolean);

  if (!splitItems.length) return { itemsList: [], display: "" };

  return {
    itemsList: splitItems,
    display: splitItems.map((item) => `- ${item}`).join("\n"),
  };
}

function sanitizePackageDraft(input) {
  const raw = {
    name: trimString(input.name),
    purchaselink: trimString(input.purchaselink),
    packer: trimString(input.packer),
    price: trimString(input.price),
    items: trimString(input.items),
  };

  const { url: purchaselink, label: purchaseLabel } = normalizePurchaseLink(
    raw.purchaselink
  );
  const packerId = parsePackerId(raw.packer);
  const { itemsList, display } = formatItems(raw.items);
  const assetId = extractAssetId(purchaselink || raw.purchaselink);

  const issues = [];
  if (!raw.name) issues.push("Set name of package");
  if (!purchaselink) issues.push("Add roblox purchase link");
  if (!assetId)
    issues.push("Ensure purchase link has an asset ID");
  if (!packerId) issues.push("Select Packer");
  if (!raw.price) issues.push("Enter package price");
  if (!itemsList.length) issues.push("List at least one item");

  return {
    name: raw.name,
    purchaselink,
    purchaseLabel,
    packerId,
    price: raw.price,
    items: display,
    itemsList,
    assetId,
    issues,
    raw,
  };
}

function buildPreviewEmbed(draft) {
  const hasIssues = draft.issues.length > 0;
  const container = new ContainerBuilder();

  const titleText = new TextDisplayBuilder().setContent(
    `## ${draft.name || "Package Preview"}`
  );
  container.addTextDisplayComponents(titleText);

  let descriptionContent = "";
  if (draft.purchaselink) {
    if (draft.purchaseLabel) {
      descriptionContent = `[${draft.purchaseLabel}](${draft.purchaselink})`;
    } else {
      descriptionContent = `[View Roblox Listing](${draft.purchaselink})`;
    }
  } else {
    descriptionContent = "Add the Roblox purchase link so the listing is easy to find.";
  }
  
  const descText = new TextDisplayBuilder().setContent(descriptionContent);
  container.addTextDisplayComponents(descText);

  const detailsContent = 
    `<:bperson:1472252980634976317> **Packer:** ${draft.packerId ? `<@${draft.packerId}>` : "Not set"}\n` +
    `<:broblox:1472159530497474645> **Price:** ${draft.price || "Not set"}\n` +
    `<:bcardhold:1472161546112208917> **Asset ID:** ${draft.assetId ? `\`${draft.assetId}\`` : "Not set"}\n\n` +
    `**Included Items**\n${draft.items || "List the deliverables to complete the overview."}`;

  const detailsText = new TextDisplayBuilder().setContent(detailsContent);
  container.addTextDisplayComponents(detailsText);

  if (hasIssues) {
    container.addSeparatorComponents(new SeparatorBuilder());
    const issuesContent = 
      `**Next Steps**\n${draft.issues.map((issue) => `- ${issue}`).join("\n")}\n\n` +
      `*Submit can be pressed once all details are filled in.*`;
    const issuesText = new TextDisplayBuilder().setContent(issuesContent);
    container.addTextDisplayComponents(issuesText);
  } else {
    container.addSeparatorComponents(new SeparatorBuilder());
    const completeText = new TextDisplayBuilder().setContent(
      `*All details that are required have now been filled. You can press submit.*`
    );
    container.addTextDisplayComponents(completeText);
  }

  return container;
}

function buildPublicPackageEmbed(data) {
  const container = new ContainerBuilder();
  const titleContent = data.purchaselink 
    ? `## [${data.name}](${data.purchaselink})`
    : `## ${data.name}`;
  
  const titleText = new TextDisplayBuilder().setContent(titleContent);
  container.addTextDisplayComponents(titleText);

  const detailsContent = 
    `<:bperson:1472252980634976317> **Designer:** <@${data.packerId}>\n` +
    `<:broblox:1472159530497474645> **Price:** ${data.price}\n`

  const detailsText = new TextDisplayBuilder().setContent(detailsContent);
  container.addTextDisplayComponents(detailsText);

  let itemsContent = "**Included Items**\n";
  if (Array.isArray(data.itemsList) && data.itemsList.length) {
    itemsContent += data.itemsList.map((item) => `- ${item}`).join("\n");
  } else if (typeof data.items === "string" && data.items.trim()) {
    itemsContent += data.items;
  } else {
    itemsContent += "None specified";
  }

  const itemsText = new TextDisplayBuilder().setContent(itemsContent);
  container.addTextDisplayComponents(itemsText);

  return container;
}

module.exports = {
  PACKAGE_COLOR,
  PACKAGE_ATTENTION_COLOR,
  sanitizePackageDraft,
  buildPreviewEmbed,
  buildPublicPackageEmbed,
  extractAssetId,
  parsePackerId,
  normalizePurchaseLink,
  formatItems,
};