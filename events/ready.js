const chalk = require('chalk'); // Importing chalk from chalk
const { dependencies } = require('../package.json'); // Requiring dependencies from package.json
const ver = dependencies['discord.js']; // Getting the Version of Discord.js
const register = require('./slashreg');
const { QuickDB } = require("quick.db");
const server_whitelist = new QuickDB({ filePath: "./data/whitelist.db" });

module.exports = async (client, interaction) => {
    shardId = 'N/A'
    
    async function fetchMore(channel, limit) {
      if (!channel) {
        throw new Error(`Expected channel, got ${typeof channel}.`);
      }
      if (limit <= 100) {
        return channel.messages.fetch({
          limit
        });
      }
      let collection = [];
      let lastId = null;
      let options = {};
      let remaining = limit;
      while (remaining > 0) {
        options.limit = remaining > 100 ? 100 : remaining;
        remaining = remaining > 100 ? remaining - 100 : 0;
        if (lastId) {
          options.before = lastId;
        }
        let messages = await channel.messages.fetch(options);
        if (!messages.last()) {
          break;
        }
        collection = collection.concat(messages);
        lastId = messages.last().id;
      }
      collection.remaining = remaining;
      return collection;
    }
    //註冊指令
    await register(client, client.register_arr.map((command) => ({
        name: command.name,
        description: command.description,
        options: command.options,
        type: 'CHAT_INPUT'
      })), {
        debug: true
      }); 
    console.log(`[${shardId}/LOG/SLASH] 已載入所有斜線指令!`)
    
    console.log(`[${shardId}/LOG/SLASH] 已載入機器人狀態!`)
    /*
    //Mongo資料庫載入
    await mongo().then(async (mongoose) => {
        try {
            await console.log(`[${shardId}/LOG/MONGO] 已載入MongoDB資料庫!`)
        } finally {
            mongoose.connection.close()
        }
    })
    
    await mysql().then(async (err) => {
        if (err) {
          console.log(err)
        } else {
          await console.log(`[${shardId}/LOG/MYSQL] 已載入MySQL資料庫!`)
        }
    })
    */
    console.log("")
    console.log(chalk.red.bold("——————————[機器人資訊]————————"))
    console.log(
      chalk.white(`${client.guilds.cache.reduce((a, b) => a + b.memberCount, 0) > 1 ? "總用戶:" : "總用戶:"}`),
      chalk.red(`${client.guilds.cache.reduce((a, b) => a + b.memberCount, 0)}`),
      chalk.white("||"),
      chalk.white(`${client.guilds.cache.size > 1 ? "總群組:" : "總群組:"}`),
      chalk.red(`${client.guilds.cache.size}`),
    )
    console.log(
      chalk.white(`前輟:` + chalk.red(' /')),
    )
    console.log("")
    console.log(chalk.red.bold("——————————[統計數據]——————————"))
    console.log(
      chalk.white(`正在`),
      chalk.green(`${process.platform} ${process.arch}`),
      chalk.white('上運行 Node.js'),
      chalk.green(process.version)
    )
    console.log(
      chalk.white('記憶體:'),
      chalk.green(`${(process.memoryUsage().rss / 1024 / 1024).toFixed(2)}`),
      chalk.white('MB')
    )
    console.log(
      chalk.white('RSS:'),
      chalk.green(`${(process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2)}`),
      chalk.white('MB')
    )
    console.log(
      chalk.white('Discord.js 版本:'),
      chalk.green(ver)
    )
    console.log("")
    console.log("")
    console.log(chalk.hex('#00FFFF').bold('┏━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┓'))
    console.log(chalk.hex('#00FFFF').bold(`┃      ${client.user.tag} 機器人成功上線      ┃`))
    console.log(chalk.hex('#00FFFF').bold('┗━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━┛'))
    console.log("")
    console.log(chalk.red.bold("——————————[檢查]——————————————"))
    // 取得所有加入的群組
    const guilds = client.guilds.cache;

      guilds.forEach(async guild => {
          const guildId = guild.id;

          // 檢查群組ID是否在資料庫中
          const isInWhitelist = await server_whitelist.has(guildId, true); 

          // 如果群組ID不在白名單中，則讓機器人離開該群組
          if (isInWhitelist != true) {
              guild.leave();
              console.log(`機器人離開了群組 ${guild.name} (${guildId})，因為該群組不在白名單中。`);
          }
      }
    )
    console.log(chalk.green("群組檢查完成"))
}