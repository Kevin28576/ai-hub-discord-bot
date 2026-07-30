// aws-polly.js
const { joinVoiceChannel, createAudioPlayer, NoSubscriberBehavior, createAudioResource } = require('@discordjs/voice');
const { wait } = require('./System')
const Replicate = require('replicate');
const uuid = require('uuid');
const fs = require('fs');

const replicate = new Replicate({
  auth: process.env.REPLICATE_API_TOKEN,
});

const downloadAndPlayAudio = async (audioURL, VoiceFileUUID, Channel) => {
  const response = await fetch(audioURL);
  const audioData = await response.arrayBuffer();
  
  const filePath = process.cwd() + `/cache/voices/${VoiceFileUUID}.mp3`;

  fs.writeFileSync(filePath, Buffer.from(audioData));

  const connection = joinVoiceChannel({
    channelId: Channel.id,
    guildId: Channel.guild.id,
    adapterCreator: Channel.guild.voiceAdapterCreator
  });

  if (Channel.guild.members.me.voice.channelId === Channel.id) {
    await playTextToSpeech(filePath, connection);
    await wait(1);
    leaveVoiceChannel(Channel);
  } else {
    connection.on('ready', async () => {
      await playTextToSpeech(filePath, connection);
      await wait(1);
      leaveVoiceChannel(Channel);
    });
  }
};

const playTextToSpeech = async (filePath, connection) => {

  const player = createAudioPlayer({
      behaviors: {
          noSubscriber: NoSubscriberBehavior.Play
      }
  });

  connection.subscribe(player);

  const resource = createAudioResource(filePath);
  player.play(resource);

  return new Promise((resolve) => {
      player.on('idle', () => {
          resolve();
          fs.unlinkSync(filePath);
      });
  });
};

const convertTextToSpeechAndPlay = async (text, Channel) => {
  
  const output = await replicate.run(
    "suno-ai/bark:b76242b40d67c76ab6742e987628a2a9ac019e11d56ab96c4e91ce03b79b2787",
    {
      input: {
        prompt: text,
        text_temp: 0.7,
        output_full: false,
        waveform_temp: 0.7
      }
    }
  );
  console.log(output);

  const audioURL = output.audio_out;
  const VoiceFileUUID = uuid.v4();

  // Assuming Channel is the Discord channel object where you want to play the audio
  downloadAndPlayAudio(audioURL, VoiceFileUUID, Channel);

};

const leaveVoiceChannel = async (Channel) => {
  const connection = joinVoiceChannel({
      channelId: Channel.id,
      guildId: Channel.guild.id,
      adapterCreator: Channel.guild.voiceAdapterCreator
  });
  connection.destroy();
};

module.exports = {
  leaveVoiceChannel,
  convertTextToSpeechAndPlay
};