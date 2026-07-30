const fs = require('fs');
const axios = require('axios');
const Discord = require('discord.js');
const uuid = require('uuid');
const path = require('path');
const { genAI, model_pro } = require('../../utils/GoogleGenerativeAI');
const { QuickDB } = require('quick.db');
const db = new QuickDB({ filePath: './data/Chatbot.db' });

module.exports = {
  name: '聊天',
  description: '使用 Google Gemini Pro 來進行 AI 聊天',
  options: [
    {
        name: '一問一答',
        description: '與 AI 進行一問一答',
        type: 'SUB_COMMAND',
        options: [
            {
                name: '你的內容',
                description: '請輸入你想給 AI 的內容',
                type: 'STRING',
                required: true
            }
        ],
    },
    {
      name: '頻道綁定',
      description: '綁定頻道與 AI 進行聊天',
      type: 'SUB_COMMAND',
      options: [
          {
              name: '頻道',
              description: '請選擇你想綁定的頻道',
              type: 'CHANNEL',
              required: true
          }
      ],
    }
],

  run: async (client, interaction) => {

    if (interaction.options.getSubcommand() == '頻道綁定') {
      const Channel = interaction.options.getChannel('頻道');
      const guildId = interaction.guild.id

      const embed = new Discord.MessageEmbed()
        .setTitle('聊天 - 頻道綁定')
        .setDescription(`${Channel} 綁定中，請稍後...`)
        .setColor('YELLOW')
        .setTimestamp()
        .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
      await interaction.reply({ embeds: [embed] });

      await db.set(`${guildId}`, `${Channel.id}`);

      const embed_done = new Discord.MessageEmbed()
        .setTitle('聊天 - 頻道綁定')
        .setDescription(`${Channel} 綁定成功!`)
        .setColor('GREEN')
        .setTimestamp()
        .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
      await interaction.editReply({ embeds: [embed_done] });
    }

    if (interaction.options.getSubcommand() == '一問一答') {
      const prompt = await interaction.options.getString('你的內容');

      const embed = new Discord.MessageEmbed()
        .setTitle('聊天 - 一問一答')
        .setDescription(`內容解析中，請稍後...`)
        .setColor('YELLOW')
        .setTimestamp()
        .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
      await interaction.reply({ embeds: [embed] });

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('聊天 - 一問一答')
          .setDescription(`Google Gemini Pro 正在依照你的內容生成文字中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });

        // 進行 Google Generative AI 的操作
        const result = await model_pro.generateContent(prompt);
        const response = await result.response;
        //console.log(response);
        const text = response.text();
        
        const embed_response = new Discord.MessageEmbed()
          .setTitle('聊天 - 一問一答')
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
        if (error.message.includes('Text not available. Response was blocked due to OTHER')) {
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('你的提示內容不可用。由於其他原因，回應已被 Google 阻止。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else if (error.message.includes('Text not available. Response was blocked due to SAFETY')) {
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('你的提示內容不可用。由於安全原因，回應已被 Google 阻止。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else if (error.message.includes('Candidate was blocked due to SAFETY')) {
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('你發送的圖片或提示內容未通過 Google 的安全性測試，請改用其他圖片或提示內容和 AI 溝通。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else {
          console.debug(error);
          // 其他錯誤類型的處理
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('出現了一些問題，請聯繫開發人員進行處理。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        }
      }
    }
  }
}