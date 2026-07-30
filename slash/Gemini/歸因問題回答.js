const fs = require('fs');
const axios = require('axios');
const Discord = require('discord.js');
const uuid = require('uuid');
const path = require('path');
const { genAI, model_aqa } = require('../../utils/GoogleGenerativeAI');

module.exports = {
  name: '歸因問題回答',
  description: '使用 Google Gemini Pro 來歸因回答你的問題',
  options: [
    {
      name: '請輸入問題',
      description: '請輸入你想要解決的問題',
      type: 'STRING',
      required: true,
    },
],

  run: async (client, interaction) => {

    const prompt = await interaction.options.getString('請輸入問題');
    const embed = new Discord.MessageEmbed()
      .setTitle('歸因問題回答')
      .setDescription(`問題解析中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    try {
      const embed = new Discord.MessageEmbed()
        .setTitle('歸因問題回答')
        .setDescription(`Google Gemini Pro 正在依照你的問題內容生成答案中...`)
        .setColor('YELLOW')
        .setTimestamp()
        .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
      await interaction.editReply({ embeds: [embed] });

      // 進行 Google Generative AI 的操作
      const result = await model_aqa.generateAnswer(prompt);
      const response = await result.response;
      const text = response.text();
      
      const embed_response = new Discord.MessageEmbed()
        .setTitle('歸因問題回答')
        //.setDescription("轉換完成，下方是最終的回覆結果。")
        .addFields(
          {name: "你:", value: `**${prompt}**`},
          {name: "Google Gemini:", value: `**${text}**`}
        )
        .setColor('GREEN')
        .setTimestamp()
        .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
      await interaction.editReply({ embeds: [embed_response]});
      
    } catch (error) {
      if (error.message.includes('model_aqa.generateAnswer is not a function')) {
        const errorEmbed = new Discord.MessageEmbed()
          .setTitle('錯誤')
          .setDescription('Google Gemini Pro 暫不支援歸因問題回答模型 (models/aqa) 。')
          .setColor('RED')
          .setTimestamp()
          .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [errorEmbed] });
      } else {
        console.debug(error);
        const error_embed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription(`回答問題時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
      }
    }
    
  }
}