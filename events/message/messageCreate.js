const Discord = require("discord.js")
const { QuickDB } = require("quick.db");
const server_whitelist = new QuickDB({ filePath: "./data/whitelist.db" });
const Chatbot = new QuickDB({ filePath: './data/Chatbot.db' });
const { genAI, model_pro } = require('../../utils/GoogleGenerativeAI');

module.exports = async (client, message) => {

    if (message.channel.type != 'GUILD_TEXT') return;
    if (message.author.bot) return;
    if (message.guild === null) return;
    if (!message.guild) return;

    if (message.content.startsWith("!!whitelist add")) {
        if (message.author.id != '747071881169076264') return;
        const args = message.content.split(" ");
        if (args.length < 3) {
            // 如果指令參數不完整，回覆錯誤訊息
            return message.reply("請提供正確的群組ID。範例：!!whitelist add [群組ID]");
        }
        
        const groupId = args[2];
        
        // 將群組ID加入資料庫
        await server_whitelist.set(groupId, true);
        
        return message.reply(`群組 \`${groupId}\` 加入成功!`);
    }
    
    const guildId = message.guild.id;
    const channelId = await Chatbot.get(guildId); // 從資料庫獲取該伺服器的頻道ID
    if (channelId) {
      /*
        if (message.content.includes('@')) {
          let msg = await message.channel.send("為防止伺服器招到tag攻擊，請勿在與機器人聊天時含有@");
          message.delete()
          setTimeout(() => {
              msg.delete()
          }, 4000);
          return;
          
        }
        */
        try {
            const extractedChannelId = channelId.replace(/"/g, ''); // 移除 JSON 包覆的引號
            if (message.channel.id === extractedChannelId) {
                message.channel.sendTyping();
                // 如果資料庫中有此伺服器的頻道ID，並且訊息發送的頻道與資料庫中的頻道ID相符
                // 進行 Google Generative AI 的操作
                const result = await model_pro.generateContent(message.content);
                const response = await result.response;
                const text = response.text();
                /*
                if (text.includes('@')) return message.reply('由於 AI 回傳回來的訊息含有@，為防止遭到tag攻擊，已自動迴避該則消息!').setTimeout(() => {
                }, 4000);
                */
                message.reply(text)
                return;
            }
        } catch (error) {
            if (error.message.includes('Text not available. Response was blocked due to OTHER')) {
              const errorEmbed = new Discord.MessageEmbed()
                .setTitle('錯誤')
                .setDescription('你的訊息內容不可用。由於其他原因，回應已被 Google 阻止。')
                .setColor('RED')
                .setTimestamp()
                .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
              message.reply({ embeds: [errorEmbed] });
              return;
            } else if (error.message.includes('Text not available. Response was blocked due to SAFETY')) {
              const errorEmbed = new Discord.MessageEmbed()
                .setTitle('錯誤')
                .setDescription('你的訊息內容不可用。由於安全原因，回應已被 Google 阻止。')
                .setColor('RED')
                .setTimestamp()
                .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
              message.reply({ embeds: [errorEmbed] });
              return;
            } else if (error.message.includes('Candidate was blocked due to SAFETY')) {
              const errorEmbed = new Discord.MessageEmbed()
                .setTitle('錯誤')
                .setDescription('你的訊息內容未通過 Google 的安全性測試，請改用其他訊息內容和 AI 溝通。')
                .setColor('RED')
                .setTimestamp()
                .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
              message.reply({ embeds: [errorEmbed] });
              return;
            } else {
              console.debug(error);
              // 其他錯誤類型的處理
              const errorEmbed = new Discord.MessageEmbed()
                .setTitle('錯誤')
                .setDescription('出現了一些問題，請聯繫開發人員進行處理。')
                .setColor('RED')
                .setTimestamp()
                .setFooter({text: "Powered by Google Gemini Pro", iconURL: client.user.avatarURL()});
              message.reply({ embeds: [errorEmbed] });
              return;
            }
        }
    }
}