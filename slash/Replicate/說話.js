const Discord = require('discord.js');
const voiceHandler = require('../../utils/voiceHandler');

module.exports = {
  name: '說話',
  description: '讓機器人依照你給的內容說話',
  options: [
    {
      name: '請輸入文字',
      description: '請輸入你想要讓機器人說的話',
      type: 'STRING',
      required: true,
    },
    {
      name: '語音頻道',
      description: '請選擇目標語音頻道',
      type: 'CHANNEL',
      required: true
    }
],

  run: async (client, interaction) => {

    const prompt = await interaction.options.getString('請輸入文字');
    const Channel = interaction.options.getChannel('語音頻道');

    if (Channel.type === 'GUILD_VOICE') {
      const embed = new Discord.MessageEmbed()
        .setTitle('說話')
        .setDescription(`文字轉檔中，請稍後...`)
        .setColor('YELLOW')
        .setTimestamp()
        .setFooter({text: "Powered by Suno Ai", iconURL: client.user.avatarURL()});
      await interaction.reply({ embeds: [embed] });

      try {
        await voiceHandler.convertTextToSpeechAndPlay(prompt, Channel);
        const embed = new Discord.MessageEmbed()
          .setTitle('說話')
          .setDescription(`Suno Ai 已成功執行操作。`)
          .setColor('GREEN')
          .setTimestamp()
          .setFooter({text: "Powered by Suno Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });

      } catch (error) {
          console.debug(error);
          const error_embed = new Discord.MessageEmbed()
              .setTitle('錯誤')
              .setDescription(`生成檔案時出現問題，請聯絡開發人員。`)
              .setColor('RED')
              .setTimestamp()
              .setFooter({text: "Powered by Suno Ai", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [error_embed] });
      }
    } else {
      interaction.reply({ content: '請選擇一個有效的語音頻道。', ephemeral: true });
    }
    
  }
}