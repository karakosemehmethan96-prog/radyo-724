
import { Client, GatewayIntentBits, SlashCommandBuilder } from '@jubbio/core';
import {
  joinVoiceChannel,
  createAudioPlayer,
  createAudioResourceFromUrl,
  getVoiceConnection
} from '@jubbio/voice';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildVoiceStates
  ]
});

const player = new Map();

const commands = [
  new SlashCommandBuilder()
    .setName('radyo')
    .setDescription('Canlı radyo yayını başlat')
    .addStringOption(option =>
      option.setName('url')
        .setDescription('Radyo yayın adresi')
        .setRequired(true)
    ),
  new SlashCommandBuilder()
    .setName('durdur')
    .setDescription('Radyoyu durdur')
];

client.on('ready', async () => {
  console.log('📻 RADYO 7/24 aktif!');
  await client.application.commands.set(commands);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isCommand()) return;

  const guildId = interaction.guildId;

  if (interaction.commandName === 'radyo') {
    const channelId = interaction.member?.voice?.channelId;
    const url = interaction.options.getString('url', true);

    if (!channelId) {
      return interaction.reply('Önce ses kanalına gir!');
    }

    await interaction.deferReply();

    try {
      let connection = getVoiceConnection(guildId);

      if (!connection) {
        connection = joinVoiceChannel({
          channelId,
          guildId,
          adapterCreator: client.voice.adapters.get(guildId)
        });
      }

      let audio = player.get(guildId);

      if (!audio) {
        audio = createAudioPlayer();
        player.set(guildId, audio);
        connection.subscribe(audio);
      }

      audio.play(createAudioResourceFromUrl(url));

      await interaction.editReply('📻 Radyo yayını başladı!');
    } catch (error) {
      await interaction.editReply('Radyo açılamadı: ' + error.message);
    }
  }

  if (interaction.commandName === 'durdur') {
    const audio = player.get(guildId);

    if (audio) audio.stop();

    await interaction.reply('📻 Radyo durduruldu.');
  }
});

client.login(process.env.BOT_TOKEN);
