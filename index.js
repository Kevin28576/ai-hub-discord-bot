//前載入
require("dotenv").config();
const fs = require('fs')
const path = require('path');
const chalk = require('chalk')
const { Collection, Client } = require("discord.js"); 
const Discord = require('discord.js')
require('events').EventEmitter.prototype._maxListeners = 100;
const { QuickDB } = require("quick.db");
const server_whitelist = new QuickDB({ filePath: "./data/whitelist.db" });

//建立Client
const client = new Client({
    allowedMentions: {
        repliedUser: true,
        parse: ["users", "roles", "everyone"] 
    },
    intents: 1130495,
});

client.on('ready', () => {
    setInterval(() => {
        client.user.setPresence(
            { 
                activities: [
                    { 
                        name: "開發中...", 
                        type: 'WATCHING' 
                    }
                ], 
                status: "dnd" // online, idle, invisible, dnd
            }
        )
    }, 1000)
})


//機器人加入
client.on('guildCreate', async (guild) => {
    const guildId = guild.id;

    // 檢查群組ID是否在資料庫中
    const isInWhitelist = await server_whitelist.has(guildId, true);

    // 如果群組ID不在白名單中，則讓機器人離開該群組
    if (isInWhitelist != true) {
        guild.leave();
        console.log(`機器人離開了群組 ${guild.name} (${guildId})，因為該群組不在白名單中。`);
    }
});

// 活動事件
function loadEvents(directory, client) {
  const files = fs.readdirSync(directory);

  files.forEach(file => {
    const filePath = path.join(directory, file);
    const fileStat = fs.statSync(filePath);

    if (fileStat.isDirectory()) {
      // 如果是子目錄，遞迴調用 loadEvents() 函數
      loadEvents(filePath, client);
    } else if (file.endsWith('.js')) {
      // 如果是 JavaScript 檔案，加載事件
      const event = require(filePath);
      const [eventName, event2] = file.split('.');
      console.log(`已載入: ${eventName} - ${event2}`);
      client.on(eventName, event.bind(null, client));
      delete require.cache[require.resolve(filePath)];
    }
  });
}

// 呼叫 loadEvents() 函數，指定目錄
const directory_events = `${process.cwd()}/events/`;
loadEvents(directory_events, client);

//斜線指令
client.interactions = new Collection();
client.register_arr = []

function loadCommands(directory, client) {
  const files = fs.readdirSync(directory);

  files.forEach(file => {
    const filePath = path.join(directory, file);
    const fileStat = fs.statSync(filePath);

    if (fileStat.isDirectory()) {
      // 如果是子目錄，遞迴調用 loadCommands() 函數
      loadCommands(filePath, client);
    } else if (file.endsWith('.js')) {
      // 如果是 JavaScript 檔案，加載指令
      const props = require(`./${filePath.replace(/\\/g, '/')}`); // 將反斜線轉換為正斜線
      const commandName = file.split('.')[0];

      client.interactions.set(commandName, {
        name: commandName,
        ...props
      });
      client.register_arr.push(props);
    }
  });
}

// 呼叫 loadCommands() 函數，指定目錄
const directory = './slash/';
loadCommands(directory, client);

//錯誤回報
client.on('error', err => {
    console.log(
        chalk.yellow('——————————[ERROR]——————————\n') + err
    )
});

//錯誤回報
process.on("unhandledRejection", (reason, p) => {
    console.log(
        chalk.yellow('——————————[Unhandled Rejection/Catch]——————————\n'),
        reason, p
    )
});

//錯誤訊息回報
process.on("uncaughtException", (err, origin) => {
    console.log(
        chalk.yellow('——————————[Uncaught Exception/Catch]——————————\n'),
        err, origin
    )
});

//錯誤訊息回報
process.on("uncaughtExceptionMonitor", (err, origin) => {
    console.log(
        chalk.yellow('——————————[Uncaught Exception/Catch (MONITOR)]——————————\n'),
        err, origin
    )
});

//警告訊息回報
process.on("warning", (warn) => {
    console.log(
        chalk.yellow('——————————[Warning]——————————\n'),
        warn
    )
});

//登入機器人

client.login(process.env.TOKEN); 
