const fs = require('fs');
const cacheFolder = './cache/';
const { MessageActionRow, MessageButton } = require('discord.js');

module.exports = async (client, interaction) => {
  if (interaction.isCommand()) {
    const command = client.interactions.get(interaction.commandName);

    if (!command)
      return interaction.reply({
        content: '出了點問題 | 也許指令未註冊？',
        ephemeral: true,
      });

    command.run(client, interaction);
  }

  if (interaction.isButton()) {
  }
};
