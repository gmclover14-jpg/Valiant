async function safeReply(interaction, options = {}) {
  if (!interaction) return;
  try {
    if (interaction.isMessageComponent && interaction.isMessageComponent()) {
      if (interaction.deferred || interaction.replied) {
        return await interaction.followUp(options).catch(() => {});
      }
      return await interaction.reply(options);
    }

    if (interaction.deferred) return await interaction.editReply(options);
    if (interaction.replied) return await interaction.followUp(options);
    return await interaction.reply(options);
  } catch (err) {
    try {
      if (err && (err.code === 10062 || err.code === 40060)) {
        return;
      }
      await interaction.followUp(options).catch(() => {});
    } catch (e) { }
  }
}

async function safeDefer(interaction, options = {}) {
  if (!interaction) return;
  try {
    if (interaction.isMessageComponent && interaction.isMessageComponent()) {
      if (!interaction.deferred && !interaction.replied && typeof interaction.deferUpdate === 'function') {
        try {
          await interaction.deferUpdate();
          console.log('safeDefer: deferUpdate acknowledged for component interaction');
          return;
        } catch (err) {
          console.warn('safeDefer: deferUpdate failed for component interaction:', err && err.code, err && err.message);
          if (err && err.code === 10062) return;
        }
      }
      return;
    }

    if (!interaction.deferred && !interaction.replied) {
      try {
        await interaction.deferReply(options);
        console.log('safeDefer: deferReply acknowledged for command interaction');
      } catch (err) {
        console.warn('safeDefer: deferReply failed:', err && err.code, err && err.message);
        if (err && err.code === 10062) return;
        try { await interaction.followUp({ content: 'Operation is taking longer than expected...', ephemeral: true }).catch(() => {}); } catch (e) {}
      }
    }
  } catch (err) {
    console.warn('safeDefer: unexpected error while deferring:', err && err.code, err && err.message);
    if (err && err.code === 10062) return;
    try { await interaction.followUp({ content: 'Operation is taking longer than expected...', ephemeral: true }).catch(() => {}); } catch (e) {}
  }
}

module.exports = { safeReply, safeDefer };