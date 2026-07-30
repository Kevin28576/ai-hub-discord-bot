const fs = require('fs');
const axios = require('axios');
const Discord = require('discord.js');
const { createCanvas, loadImage } = require('canvas');
const uuid = require('uuid');
const path = require('path');
const fetch = require('node-fetch');
const Replicate = require('replicate');
const { deleteCacheDirectory } = require('../../utils/System');

const generateRandomString = (length) => {
  let result = '';
  const characters = 'abcdefghijklmnopqrstuvwxyz0123456789';
  const charactersLength = characters.length;
  for (let i = 0; i < length; i++) {
    result += characters.charAt(Math.floor(Math.random() * charactersLength));
  }
  return result;
};

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
  });

module.exports = {
  name: '四小節鼓循環生成',
  description: '使用 seed 來依照你提供的提示內容轉換成旋律',
  options: [
    {
      name: 'seed',
      description: '-1為隨機',
      type: 'STRING',
      required: false,
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('四小節鼓循環生成')
      .setDescription(`轉檔中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by allenhung1025", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });
    
    const seed = await interaction.options.getString('seed');

    try {
      // 創建目錄（如果不存在）
      const directory = path.resolve(process.cwd(), 'cache', 'looptest', interaction.user.id);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('四小節鼓循環生成')
          .setDescription(`正在生成旋律中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by allenhung1025", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });
        // 記錄轉換開始時間
        const startTime = new Date();

        const output = await replicate.run(
            "allenhung1025/looptest:0de4a5f14b9120ce02c590eb9cf6c94841569fafbc4be7ab37436ce738bcf49f",
            {
              input: {
                seed: -1
              }
            }
          );
        console.log(output);
        // 計算操作耗時（秒）
        const endTime = new Date();
        const elapsedTimeInSeconds = (endTime - startTime) / 1000; // 轉換為秒
        const response = await fetch(output);
        const buffer = await response.buffer();
        const mp3Path = path.join(directory, `${generateRandomString(38)}.mp3`);

        fs.writeFileSync(mp3Path, buffer);

        const embed_response = new Discord.MessageEmbed()
          .setTitle('四小節鼓循環生成')
          .setDescription('轉換完成，輸出檔案請等待機器人發送後查看。')
          .setColor('GREEN')
          .setTimestamp()
          .setFooter({text: "Powered by allenhung1025", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed_response] });

        const channel = interaction.channel;
        await channel.send({
            content: `<@${interaction.user.id}>，生成完成! 共耗時 ${elapsedTimeInSeconds} 秒`,
            files: [{
                attachment: buffer,
                name: `${endTime}.mp3` // 您可以設置檔案名稱為您想要的名稱
            }]
            });

        deleteCacheDirectory(directory);
      } catch (error) {
      }
        

    } catch (error) {
        console.debug(error);
        const error_embed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription(`生成時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by allenhung1025", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}