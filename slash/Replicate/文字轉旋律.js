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
  name: '文字轉旋律',
  description: '使用 Meta 來依照你提供的提示內容轉換成旋律',
  options: [
    {
      name: '輸入提示內容',
      description: '請敘述你的提示內容',
      type: 'STRING',
      required: true,
    },
    {
        name: 'duration',
        description: '請選擇你要的成品秒數',
        type: 'STRING',
        required: false,
        choices: [
          { name: '15', value: '15' },
          { name: '30', value: '30' },
        ]
    },
    {
      name: 'model_version',
      description: '請選擇你要的模型版本',
      type: 'STRING',
      required: false,
      choices: [
        { name: 'stereo-large (預設推薦)', value: 'stereo-large' },
        { name: 'stereo-melody-large', value: 'stereo-melody-large' },
        { name: 'melody-large', value: 'melody-large' },
        { name: 'large', value: 'large' },
      ]
    },
    {
      name: 'multi_band_diffusion',
      description: 'true/false',
      type: 'BOOLEAN',
      required: false,
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('文字轉旋律')
      .setDescription(`文字轉檔中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by Meta", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    const prompt = await interaction.options.getString('輸入提示內容');
    const duration = await interaction.options.getString('duration');
    const model_version = await interaction.options.getString('model_version');
    const multi_band_diffusion = await interaction.options.getBoolean('multi_band_diffusion');

    try {
      // 創建目錄（如果不存在）
      const directory = path.resolve(process.cwd(), 'cache', 'Musicgen', interaction.user.id);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('文字轉旋律')
          .setDescription(`Meta 正在依照你提供的提示內容轉換成旋律中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by Meta", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });
        // 記錄轉換開始時間
        const startTime = new Date();

        const output = await replicate.run(
            "meta/musicgen:b05b1dff1d8c6dc63d14b0cdb42135378dcb87f6373b0d3d341ede46e59e2b38",
            {
              input: {
                top_k: 250,
                top_p: 0,
                prompt: prompt,
                duration: parseInt(duration, 10) || 30,
                temperature: 1,
                continuation: false,
                model_version: `${model_version || 'stereo-large'}`,
                output_format: "mp3",
                continuation_start: 0,
                multi_band_diffusion: multi_band_diffusion || false,
                normalization_strategy: "peak",
                classifier_free_guidance: 3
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
          .setTitle('文字轉旋律')
          .setDescription('轉換完成，輸出檔案請等待機器人發送後查看。')
          .addFields(
            {name: "prompt:", value: `**${prompt}**`}
          )
          .setColor('GREEN')
          .setTimestamp()
          .setFooter({text: "Powered by Meta", iconURL: client.user.avatarURL()});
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
            .setDescription(`上傳圖片時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Meta", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}