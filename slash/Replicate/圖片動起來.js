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

const supportedImageFormats = ['png', 'jpg', 'jpeg', 'webp']; // 可以支援的圖片格式

const checkImageFormat = async (attachment, interaction) => {
  const attachmentFileName = attachment.name.toLowerCase();
  const fileExtension = attachmentFileName.split('.').pop(); // 取得檔案的副檔名

  if (!supportedImageFormats.includes(fileExtension)) {
    const error_embed = new Discord.MessageEmbed()
      .setTitle('圖片動起來')
      .setDescription(`${fileExtension} 為不支援的圖片格式，請上傳正確的圖片格式。`)
      .setColor('RED')
      .setTimestamp()
      .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
    await interaction.editReply({ embeds: [error_embed] });
    throw new Error('不支援的圖片格式');
  }
};

const replicate = new Replicate({
    auth: process.env.REPLICATE_API_TOKEN,
  });

module.exports = {
  name: '圖片動起來',
  description: '使用 Stability Ai 來依照你提供的圖片繪製影片',
  options: [
    {
      name: '圖片',
      description: '請上傳第一想要他動起來的圖片檔案',
      type: 'ATTACHMENT',
      required: true
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('圖片動起來')
      .setDescription(`圖片上傳中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    const image_1 = await interaction.options.getAttachment('圖片');

    try {
      // 檢查圖片是否符合檔案格式
      await checkImageFormat(image_1, interaction);
      // 將上傳的檔案匯入到本機
      const image1 = image_1.url;

      // 下載檔案
      const response_1 = await axios.get(image1, { responseType: 'arraybuffer' });

      // 創建目錄（如果不存在）
      const directory = path.resolve(process.cwd(), 'cache', 'ImagesToMp4', interaction.user.id);
      if (!fs.existsSync(directory)) {
        fs.mkdirSync(directory, { recursive: true });
      }

      // 寫入圖片到本地檔案
      const image1Path = path.join(directory, `${generateRandomString(38)}.png`);

      fs.writeFileSync(image1Path, Buffer.from(response_1.data, 'binary'));

      try {
        const embed = new Discord.MessageEmbed()
          .setTitle('圖片動起來')
          .setDescription(`Stability Ai 正在依照你提供的圖片繪製影片中...`)
          .setColor('YELLOW')
          .setTimestamp()
          .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed] });
        // 記錄轉換開始時間
        const startTime = new Date();

        const output = await replicate.run(
            "stability-ai/stable-video-diffusion:3f0457e4619daac51203dedb472816fd4af51f3149fa7a9e0b5ffcf1b8172438",
            {
              input: {
                cond_aug: 0.02,
                decoding_t: 7,
                input_image: image_1.url,
                video_length: "14_frames_with_svd",
                sizing_strategy: "maintain_aspect_ratio",
                motion_bucket_id: 127,
                frames_per_second: 6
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
          .setTitle('圖片動起來')
          .setDescription('轉換完成，輸出檔案請等待機器人發送後查看。')
          .setImage(image_1.url)
          .setColor('GREEN')
          .setTimestamp()
          .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [embed_response] });

        const channel = interaction.channel;
        await channel.send({
            content: `<@${interaction.user.id}>，生成完成! 共耗時 ${elapsedTimeInSeconds} 秒`,
            files: [{
                attachment: buffer,
                name: `${generateRandomString(38)}.mp4` // 您可以設置檔案名稱為您想要的名稱
            }]
            });

        deleteCacheDirectory(directory);
      } catch (error) {      
        if (error.message.includes('image too small, should be larger than 256x256')) {
          // Google Generative AI 的錯誤：圖片大小超出限制
          // 返回相應的錯誤訊息給用戶，並刪除緩存資料夾
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('圖片太小了！最低的圖片大小為 256x256。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else if (error.message.includes('Text not available. Response was blocked due to OTHER')) {
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('你的提示內容不可用。由於其他原因，回應已被 Google 阻止。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else if (error.message.includes('Candidate was blocked due to SAFETY')) {
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('你發送的圖片或提示內容未通過 Google 的安全性測試，請改用其他圖片或提示內容和 AI 溝通。')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        } else {
          console.debug(error);
          // 其他錯誤類型的處理
          const errorEmbed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription('出現了一些問題，請聯繫開發人員進行處理。\n')
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [errorEmbed] });
          deleteCacheDirectory(directory);
        }
      }
        

    } catch (error) {
        console.debug(error);
        const error_embed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription(`上傳圖片時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Stability Ai", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}