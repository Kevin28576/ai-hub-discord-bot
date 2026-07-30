const Discord = require('discord.js');
const chalk = require('chalk');
const util = require('util')

module.exports = async (client, commands, options = {
    debug: false,
    guildId: null
}) => {
	let shardId = 0
    const log = (message) => options.debug && console.log(message);

    const ready = client.readyAt ? Promise.resolve() : new Promise(resolve => client.once('ready', resolve));
    await ready;
    const currentCommands = await client.application.commands.fetch(options.guildId && { guildId: options.guildId });

    log(`[${shardId}/LOG/SLASH] 同步處理中...`)
    log(`[${shardId}/LOG/SLASH] 目前有 ${currentCommands.size} 個斜線指令載入到機器人中`)

    const newCommands = commands.filter((command) => !currentCommands.some((c) => c.name === command.name));
    for (let newCommand of newCommands) {
        await client.application.commands.create(newCommand, options.guildId);
    }

    log(`[${shardId}/LOG/SLASH] 已建立 ${newCommands.length} 個斜線指令!`)

    const deletedCommands = currentCommands.filter((command) => !commands.some((c) => c.name === command.name)).toJSON();
    for (let deletedCommand of deletedCommands) {
        await deletedCommand.delete();
    }

    log(`[${shardId}/LOG/SLASH] 已刪除 ${deletedCommands.length} 個斜線指令!`)

    const updatedCommands = commands.filter((command) => currentCommands.some((c) => c.name === command.name));
    let updatedCommandCount = 0;
    for (let updatedCommand of updatedCommands) {
        const newCommand = updatedCommand;
        const previousCommand = currentCommands.find((c) => c.name === updatedCommand.name);
        let modified = false;
        if (previousCommand.description !== newCommand.description) modified = true;
        if (!Discord.ApplicationCommand.optionsEqual(previousCommand.options ?? [], newCommand.options ?? [])) modified = true;
        if (modified) {
            await previousCommand.edit(newCommand);
            updatedCommandCount++;
        }
    }

    console.log(`[${shardId}/LOG/SLASH] 已更新 ${updatedCommandCount} 個斜線指令!`)

    console.log(`[${shardId}/LOG/SLASH] 斜線指令已同步!`)

    return {
        currentCommandCount: currentCommands.size,
        newCommandCount: newCommands.length,
        deletedCommandCount: deletedCommands.length,
        updatedCommandCount
    };

};