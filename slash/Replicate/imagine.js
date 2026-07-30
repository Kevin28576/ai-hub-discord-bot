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
  name: 'imagine',
  description: '使用眾多模型生成圖片',
  options: [
    {
        name: 'model_version',
        description: '請選擇你要的模型版本',
        type: 'STRING',
        required: true,
        choices: [
          { name: 'stability-ai/stable-diffusion (逼真樣式)', value: 'stability-ai/stable-diffusion' },
        ]
      },
    {
      name: '輸入提示內容',
      description: '請敘述你的提示內容',
      type: 'STRING',
      required: true,
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('圖片生成')
      .setDescription(`圖片生成中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    const model_version = await interaction.options.getString('model_version');
    const prompt = await interaction.options.getString('輸入提示內容');

    try {
      // 創建目錄（如果不存在）
      const directory = path.resolve(process.cwd(), 'cache', 'Images', interaction.user.id);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('圖片生成')
          .setDescription(`Stable Diffusion 正在依照你提供的提示內容生成圖片中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });
        // 記錄轉換開始時間
        const startTime = new Date();

        const output = await replicate.run(
            "stability-ai/stable-diffusion:ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4",
            {
              input: {
                width: 768,
                height: 768,
                prompt: prompt,
                scheduler: "K_EULER",
                num_outputs: 1,
                guidance_scale: 7.5,
                num_inference_steps: 50
              }
            }
          );
        console.log(output[0]);
        // 計算操作耗時（秒）
        const endTime = new Date();
        const elapsedTimeInSeconds = (endTime - startTime) / 1000; // 轉換為秒
        const response = await fetch(output[0]);
        const buffer = await response.buffer();
        const pngPath = path.join(directory, `${generateRandomString(38)}.png`);

        fs.writeFileSync(pngPath, buffer);

        const embed_response = new Discord.MessageEmbed()
          .setDescription('圖片生成')
          .addFields(
            {name: "model_version:", value: `**${model_version}**`},
            {name: "prompt:", value: `**${prompt}**`}
          )
          .setColor('GREEN')
          .setImage(output[0])
          .setTimestamp()
          .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        const channel = interaction.channel;
        await channel.send({ content: `<@${interaction.user.id}>，生成完成! 共耗時 ${elapsedTimeInSeconds} 秒`, embeds: [embed_response] });

        deleteCacheDirectory(directory);
      } catch (error) {
      }
        

    } catch (error) {
        console.debug(error);
        const error_embed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription(`生成圖片時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}