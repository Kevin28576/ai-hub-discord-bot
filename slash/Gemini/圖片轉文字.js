const fs = require('fs');
const axios = require('axios');
const Discord = require('discord.js');
const { createCanvas, loadImage } = require('canvas');
const uuid = require('uuid');
const path = require('path');
const { genAI, model_img, fileToGenerativePart } = require('../../utils/GoogleGenerativeAI');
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

const supportedImageFormats = ['png', 'jpg', 'jpeg', 'gif', 'webp']; // 可以支援的圖片格式

const checkImageFormat = async (attachment, interaction) => {
  const attachmentFileName = attachment.name.toLowerCase();
  const fileExtension = attachmentFileName.split('.').pop(); // 取得檔案的副檔名

  if (!supportedImageFormats.includes(fileExtension)) {
    const error_embed = new Discord.MessageEmbed()
      .setTitle('圖片轉文字')
      .setDescription(`${fileExtension} 為不支援的圖片格式，請上傳正確的圖片格式。`)
      .setColor('RED')
      .setTimestamp()
      .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
    await interaction.editReply({ embeds: [error_embed] });
    throw new Error('不支援的圖片格式');
  }
};

module.exports = {
  name: '圖片轉文字',
  description: '使用 Google Gemini Pro 來依照你的提示內容來把圖片轉文字',
  options: [
    {
      name: '圖片1',
      description: '請上傳第一張圖片檔案',
      type: 'ATTACHMENT',
      required: true
    },
    {
      name: '輸入提示內容',
      description: '請敘述你想要 Google Gemini Pro 描述的地方',
      type: 'STRING',
      required: true,
    },
    {
      name: '圖片2',
      description: '[可選] 請上傳第二張圖片檔案',
      type: 'ATTACHMENT',
      required: false
    },
],

  run: async (client, interaction) => {
    const embed = new Discord.MessageEmbed()
      .setTitle('圖片轉文字')
      .setDescription(`圖片上傳中，請稍後...`)
      .setColor('YELLOW')
      .setTimestamp()
      .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
    await interaction.reply({ embeds: [embed] });

    const image_1 = await interaction.options.getAttachment('圖片1');
    const image_2 = await interaction.options.getAttachment('圖片2');
    const prompt = await interaction.options.getString('輸入提示內容');

    try {
      if (image_2) {

        // 檢查圖片是否符合檔案格式
        await checkImageFormat(image_1, interaction);
        await checkImageFormat(image_2, interaction);
        // 將上傳的檔案匯入到本機
        const image1 = image_1.url;
        const image2 = image_2.url;

        // 下載檔案
        const response_1 = await axios.get(image1, { responseType: 'arraybuffer' });
        const response_2 = await axios.get(image2, { responseType: 'arraybuffer' });

        // 創建目錄（如果不存在）
        const directory = path.resolve(process.cwd(), 'cache', 'Uploads', interaction.user.id);
        if (!fs.existsSync(directory)) {
          fs.mkdirSync(directory, { recursive: true });
        }

        // 寫入圖片到本地檔案
        const image1Path = path.join(directory, `${generateRandomString(38)}.png`);
        const image2Path = path.join(directory, `${generateRandomString(38)}.png`);

        fs.writeFileSync(image1Path, Buffer.from(response_1.data, 'binary'));
        fs.writeFileSync(image2Path, Buffer.from(response_2.data, 'binary'));

        // 將下載的圖片轉為 Buffer 格式
        const image1Buffer = Buffer.from(response_1.data, 'binary');
        const image2Buffer = Buffer.from(response_2.data, 'binary');

        const canvas = createCanvas(1000, 500); // 調整 canvas 大小
        const ctx = canvas.getContext('2d');

        const [img1, img2] = await Promise.all([
          loadImage(image1Buffer),
          loadImage(image2Buffer)
        ]);

        // 繪製第一張圖片 (image_1) 在左邊
        ctx.drawImage(img1, 0, 0, 500, 500); // 調整位置和大小

        // 繪製第二張圖片 (image_2) 在右邊
        ctx.drawImage(img2, 500, 0, 500, 500); // 調整位置和大小

        const finalImagePath = path.join(directory, `${uuid.v4()}.png`);
        const out = fs.createWriteStream(finalImagePath);
        const stream = canvas.createPNGStream(); // 產生 PNG 圖片串流
        stream.pipe(out);

        out.on('finish', async () => {
          const imageParts = [
            fileToGenerativePart(image1Path, "image/png"),
            fileToGenerativePart(image2Path, "image/png"),
          ];

          try {
            const embed = new Discord.MessageEmbed()
              .setTitle('圖片轉文字')
              .setDescription(`Google Gemini Pro 正在依照你的提示內容輸出文字中...`)
              .setColor('YELLOW')
              .setTimestamp()
              .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
            await interaction.editReply({ embeds: [embed] });

            // 進行 Google Generative AI 的操作
            const result = await model_img.generateContent([prompt, ...imageParts]);
            const response = await result.response;
            const text = response.text();
            console.log(text);

            const attachment = new Discord.MessageAttachment(finalImagePath);
            const embed_response = new Discord.MessageEmbed()
              .setTitle('圖片轉文字')
              .setDescription("轉換完成，下方是最終的回覆結果。")
              .addFields(
                {name: "你:", value: `**${prompt}**`},
                {name: "Google Gemini:", value: `**${text}**`}
              )
              .setImage(`attachment://${path.basename(finalImagePath)}`)
              .setColor('GREEN')
              .setTimestamp()
              .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
            await interaction.editReply({ embeds: [embed_response], files: [attachment] });
            deleteCacheDirectory(directory);
          } catch (error) {
            if (error.message.includes('Request payload size exceeds the limit')) {
              // Google Generative AI 的錯誤：圖片大小超出限制
              // 返回相應的錯誤訊息給用戶，並刪除緩存資料夾
              const errorEmbed = new Discord.MessageEmbed()
                .setTitle('錯誤')
                .setDescription('圖片大小超出了限制，請嘗試使用更小的圖片或減少輸入的圖片數量。')
                .setColor('RED')
                .setTimestamp()
                .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
              await interaction.editReply({ embeds: [errorEmbed] });
              deleteCacheDirectory(directory);
            } else if (error.message.includes('Text not available. Response was blocked due to OTHER')) {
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
        });
      } else {
        
        // 檢查圖片是否符合檔案格式
        await checkImageFormat(image_1, interaction);
        // 將上傳的檔案匯入到本機
        const image1 = image_1.url;

        // 下載檔案
        const response_1 = await axios.get(image1, { responseType: 'arraybuffer' });

        // 創建目錄（如果不存在）
        const directory = path.resolve(process.cwd(), 'cache', 'Uploads', interaction.user.id);
        if (!fs.existsSync(directory)) {
          fs.mkdirSync(directory, { recursive: true });
        }

        // 寫入圖片到本地檔案
        const image1Path = path.join(directory, `${generateRandomString(38)}.png`);

        fs.writeFileSync(image1Path, Buffer.from(response_1.data, 'binary'));

        const imageParts = [
          fileToGenerativePart(image1Path, "image/png"),
        ];
      
        try {
          const embed = new Discord.MessageEmbed()
            .setTitle('圖片轉文字')
            .setDescription(`Google Gemini Pro 正在依照你的提示內容輸出文字中...`)
            .setColor('YELLOW')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [embed] });

          // 進行 Google Generative AI 的操作
          const result = await model_img.generateContent([prompt, ...imageParts]);
          const response = await result.response;
          const text = response.text();
          console.log(text);
      
          const embed_response = new Discord.MessageEmbed()
            .setTitle('圖片轉文字')
            .setDescription("轉換完成，下方是最終的回覆結果。\n")
            .addFields(
              {name: "你:", value: `**${prompt}**`},
              {name: "Google Gemini:", value: `**${text}**`}
            )
            .setImage(image_1.url)
            .setColor('GREEN')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
          await interaction.editReply({ embeds: [embed_response] });
          deleteCacheDirectory(directory);
        } catch (error) {      
          if (error.message.includes('Request payload size exceeds the limit')) {
            // Google Generative AI 的錯誤：圖片大小超出限制
            // 返回相應的錯誤訊息給用戶，並刪除緩存資料夾
            const errorEmbed = new Discord.MessageEmbed()
              .setTitle('錯誤')
              .setDescription('圖片大小超出了限制，請嘗試使用更小的圖片或減少輸入的圖片數量。')
              .setColor('RED')
              .setTimestamp()
              .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
            await interaction.editReply({ embeds: [errorEmbed] });
            deleteCacheDirectory(directory);
          } else if (error.message.includes('Text not available. Response was blocked due to OTHER')) {
            const errorEmbed = new Discord.MessageEmbed()
              .setTitle('錯誤')
              .setDescription('你的提示內容不可用。由於其他原因，回應已被 Google 阻止。')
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
              .setDescription('出現了一些問題，請聯繫開發人員進行處理。\n')
              .setColor('RED')
              .setTimestamp()
              .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
            await interaction.editReply({ embeds: [errorEmbed] });
            deleteCacheDirectory(directory);
          }
        }
      }
        

    } catch (error) {
        console.debug(error);
        const error_embed = new Discord.MessageEmbed()
            .setTitle('錯誤')
            .setDescription(`上傳圖片時出現問題，請聯絡開發人員。`)
            .setColor('RED')
            .setTimestamp()
            .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
        await interaction.editReply({ embeds: [error_embed] });
    }
    
  }
}