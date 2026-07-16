const { ActionRowBuilder } = require("discord.js");

function traverseAndReplace(node, replacer) {
  const replaced = replacer(node);
  if (replaced !== node) return replaced;

  if (Array.isArray(node?.components)) {
    node.components = node.components.map((child) =>
      traverseAndReplace(child, replacer)
    );
  }
  return node;
}

function replaceAllActionRows(message, newButtons) {
  return message.components.map((root) =>
    traverseAndReplace(root, (node) =>
      node?.data?.type === 1
        ? new ActionRowBuilder().addComponents(newButtons)
        : node
    )
  );
}

module.exports = {
  traverseAndReplace,
  replaceAllActionRows,
};
