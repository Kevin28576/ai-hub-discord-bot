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
  name: '文字轉動畫',
  description: '使用 animate-diff 來依照你提供的提示內容動畫化',
  options: [
    {
      name: '輸入提示內容',
      description: '請敘述你的提示內容',
      type: 'STRING',
      required: true,
    },
    
    {
      name: '負面提示內容',
      description: '請敘述你的負面提示內容',
      type: 'STRING',
      required: false,
    },
    {
      name: 'motion_module',
      description: '請選擇你要的運動模型',
      type: 'STRING',
      required: false,
      choices: [
        { name: 'mm_sd_v14 (預設推薦)', value: 'mm_sd_v14' },
        { name: 'mm_sd_v15', value: 'mm_sd_v15' },
        { name: 'mm_sd_v15_v2', value: 'mm_sd_v15_v2' },
      ]
    },
    {
      name: 'path',
      description: '請選擇你要的繪圖模型',
      type: 'STRING',
      required: false,
      choices: [
        { name: 'toonyou_beta3.safetensors (預設推薦)', value: 'toonyou_beta3.safetensors' },
        { name: 'lyriel_v16.safetensors', value: 'lyriel_v16.safetensors' },
        { name: 'rcnzCartoon3d_v10.safetensors', value: 'rcnzCartoon3d_v10.safetensors' },
        { name: 'majicmixRealistic_v5Preview.safetensors', value: 'majicmixRealistic_v5Preview.safetensors' },
        { name: 'realisticVisionV40_v20Novae.safetensors', value: 'realisticVisionV40_v20Novae.safetensors' },
      ]
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('文字轉動畫')
      .setDescription(`文字轉換中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by lucataco/animate-diff", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    const prompt = await interaction.options.getString('輸入提示內容');
    const n_prompt = await interaction.options.getString('負面提示內容');
    const motion_module = await interaction.options.getString('motion_module');
    const path_module = await interaction.options.getString('path');

    try {
      // 創建目錄（如果不存在）
      const directory = path.resolve(process.cwd(), 'cache', 'animate-diff', interaction.user.id);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('文字轉動畫')
          .setDescription(`正在依照你提供的提示內容轉換成動畫中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by lucataco/animate-diff", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });
        // 記錄轉換開始時間
        const startTime = new Date();

        const output = await replicate.run(
          "lucataco/animate-diff:beecf59c4aee8d81bf04f0381033dfa10dc16e845b4ae00d281e2fa377e48a9f",
          {
            input: {
              path: `${path_module || 'toonyou_beta3.safetensors'}`,
              seed: 255224557,
              steps: 25,
              prompt: prompt,
              n_prompt: `${n_prompt || ''}`,
              motion_module: `${motion_module || 'mm_sd_v14'}`,
              guidance_scale: 7.5
            }
          }
        );
        console.log(output);
        // 計算操作耗時（秒）
        const endTime = new Date();
        const elapsedTimeInSeconds = (endTime - startTime) / 1000; // 轉換為秒
        const response = await fetch(output);
        const buffer = await response.buffer();
        const mp4Path = path.join(directory, `${generateRandomString(38)}.mp4`);

        fs.writeFileSync(mp4Path, buffer);

        const embed_response = new Discord.MessageEmbed()
          .setTitle('文字轉動畫')
          .setDescription('轉換完成，輸出檔案請等待機器人發送後查看。')
          .addFields(
            {name: "prompt:", value: `**${prompt}**`}
          )
          .setColor('GREEN')
          .setTimestamp()
          .setFooter({text: "Powered by lucataco/animate-diff", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed_response] });

        const channel = interaction.channel;
        await channel.send({
            content: `<@${interaction.user.id}>，生成完成! 共耗時 ${elapsedTimeInSeconds} 秒`,
            files: [{
                attachment: buffer,
                name: `${endTime}.mp4` // 您可以設置檔案名稱為您想要的名稱
            }]
            });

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
            .setFooter({text: "Powered by lucataco/animate-diff", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}